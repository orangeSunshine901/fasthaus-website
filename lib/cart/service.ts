import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { getMediaProducts } from "@/lib/cms/products";
import { clearCartId, readCartId, setCartId } from "./cookie";
import { findAddOn, findVariant, MAX_CART_QUANTITY, toMinorUnits } from "./catalog";
import { effectiveUnitPrice } from "./pricing";
import { isEditableCartStatus } from "./rules";
import { CartError, emptyCart, type CartDto, type CartItemMutationDto } from "./types";

type CartRow = { id: string; status: string; expires_at: string; updated_at: string };
type ItemRow = {
  id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  add_ons: Array<{ id: string; quantity: number }>;
};

async function activeCart() {
  const id = await readCartId();
  if (!id) return null;
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from("carts")
    .select("id,status,expires_at,updated_at")
    .eq("id", id)
    .maybeSingle();
  const cart = data as CartRow | null;
  if (!cart || new Date(cart.expires_at) <= new Date()) {
    await clearCartId();
    return null;
  }
  if (cart.status !== "ACTIVE") return null;
  return cart;
}

async function editableCart({ readOnly = false } = {}) {
  const id = await readCartId();
  if (!id) return null;
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from("carts")
    .select("id,status,expires_at,updated_at")
    .eq("id", id)
    .maybeSingle();
  const cart = data as CartRow | null;
  if (!cart || !isEditableCartStatus(cart.status) || new Date(cart.expires_at) <= new Date()) {
    if (!readOnly) await clearCartId();
    return null;
  }
  return cart;
}

async function cartForEdit(cart: CartRow) {
  if (cart.status === "ACTIVE") return cart;
  const supabase = await createServiceClient();
  const { data: sourceItems, error: sourceError } = await supabase
    .from("cart_items")
    .select("product_id,variant_id,quantity,add_ons")
    .eq("cart_id", cart.id);
  if (sourceError) throw sourceError;

  const id = randomUUID();
  const { data, error } = await supabase
    .from("carts")
    .insert({ id })
    .select("id,status,expires_at,updated_at")
    .single();
  if (error) throw error;
  if (sourceItems.length) {
    const { error: copyError } = await supabase
      .from("cart_items")
      .insert(sourceItems.map((item) => ({ ...item, cart_id: id })));
    if (copyError) {
      await supabase.from("carts").delete().eq("id", id);
      throw copyError;
    }
  }
  await setCartId(id);
  return data as CartRow;
}

async function cartDto(cart: CartRow): Promise<CartDto> {
  const supabase = await createServiceClient();
  const { data, error } = await supabase
    .from("cart_items")
    .select("id,product_id,variant_id,quantity,add_ons")
    .eq("cart_id", cart.id)
    .order("created_at");
  if (error) throw error;
  const warnings: CartDto["warnings"] = [];
  const mediaVariants = (await getMediaProducts()).flatMap((product) => product.variants);
  const items = ((data ?? []) as ItemRow[]).map((row) => {
    const catalog = findVariant(row.variant_id);
    const available = !!catalog && catalog.variant.stock >= row.quantity;
    if (!catalog)
      warnings.push({
        code: "UNAVAILABLE",
        itemId: row.id,
        message: "This product is no longer available.",
      });
    else if (!available)
      warnings.push({
        code: "STOCK_CHANGED",
        itemId: row.id,
        message: `Only ${catalog.variant.stock} are currently available.`,
      });
    const unitPrice = catalog ? effectiveUnitPrice(toMinorUnits(catalog.variant.price)) : 0;
    const addOns = (row.add_ons ?? []).flatMap((saved) => {
      const addOn = findAddOn(saved.id);
      return addOn
        ? [
            {
              id: addOn.id,
              name: addOn.name,
              imageUrl: addOn.image,
              unitPrice: effectiveUnitPrice(toMinorUnits(addOn.price)),
              quantity: Math.min(saved.quantity, row.quantity),
            },
          ]
        : [];
    });
    const lineTotal =
      unitPrice * row.quantity +
      addOns.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return {
      itemId: row.id,
      productId: row.product_id,
      variantId: row.variant_id,
      slug: catalog?.product.slug ?? "",
      name: catalog?.product.name ?? "Unavailable product",
      variantName: catalog?.variant.color ?? "",
      imageUrl: mediaVariants.find((variant) => variant.id === row.variant_id)?.collectionImage ?? null,
      unitPrice,
      quantity: row.quantity,
      lineTotal,
      available,
      maxQuantity: catalog ? Math.min(catalog.variant.stock, MAX_CART_QUANTITY) : 0,
      addOns,
    };
  });
  return {
    id: cart.id,
    currency: "AED",
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
    warnings,
    updatedAt: cart.updated_at,
  };
}

export async function getCart(options?: { readOnly?: boolean }) {
  const cart = await editableCart(options);
  return cart ? cartDto(cart) : emptyCart();
}

async function getOrCreateCart() {
  const existing = await editableCart();
  if (existing) return cartForEdit(existing);
  const id = randomUUID();
  const supabase = await createServiceClient();
  const { data, error } = await supabase
    .from("carts")
    .insert({ id })
    .select("id,status,expires_at,updated_at")
    .single();
  if (error) throw error;
  await setCartId(id);
  return data as CartRow;
}

export async function addCartItem(input: {
  variantId: string;
  quantity: number;
  addOns?: Array<{ id: string; quantity: number }>;
}) {
  const catalog = findVariant(input.variantId);
  if (!catalog) throw new CartError("VARIANT_NOT_FOUND", "Product variant not found.", 404);
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > MAX_CART_QUANTITY)
    throw new CartError("INVALID_REQUEST", `Quantity must be between 1 and ${MAX_CART_QUANTITY}.`);
  if (catalog.variant.stock < input.quantity)
    throw new CartError("OUT_OF_STOCK", "The requested quantity is not available.", 409);
  const addOns = (input.addOns ?? [])
    .filter((item) => findAddOn(item.id))
    .map((item) => ({
      id: item.id,
      quantity: Math.min(input.quantity, Math.max(1, item.quantity)),
    }));
  const cart = await getOrCreateCart();
  const supabase = await createServiceClient();
  const { data, error } = await supabase
    .rpc("add_anonymous_cart_item", {
      p_cart_id: cart.id,
      p_product_id: catalog.product.id,
      p_variant_id: input.variantId,
      p_quantity: input.quantity,
      p_add_ons: addOns,
      p_max_quantity: Math.min(MAX_CART_QUANTITY, catalog.variant.stock),
    })
    .single();
  if (error) {
    if (error.message.includes("CART_QUANTITY_EXCEEDED"))
      throw new CartError("OUT_OF_STOCK", "The requested total quantity is not available.", 409);
    throw new CartError("CART_CONFLICT", "The cart could not be updated. Please try again.", 409);
  }
  await setCartId(cart.id);
  const saved = data as { item_id: string; quantity: number; updated_at: string };
  return {
    cartId: cart.id,
    itemId: saved.item_id,
    variantId: input.variantId,
    quantity: saved.quantity,
    updatedAt: saved.updated_at,
  } satisfies CartItemMutationDto;
}

export async function updateCartItem(
  itemId: string,
  quantity: number,
  requestedAddOns?: Array<{ id: string; quantity: number }>,
  variantId?: string
) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY)
    throw new CartError("INVALID_REQUEST", `Quantity must be between 1 and ${MAX_CART_QUANTITY}.`);
  const sourceCart = await editableCart();
  if (!sourceCart) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
  const supabase = await createServiceClient();
  if (variantId && requestedAddOns && sourceCart.status === "ACTIVE") {
    const catalog = findVariant(variantId);
    if (!catalog || catalog.variant.stock < quantity)
      throw new CartError("OUT_OF_STOCK", "The requested quantity is not available.", 409);
    const addOns = requestedAddOns
      .filter((saved) => findAddOn(saved.id))
      .map((saved) => ({ id: saved.id, quantity: Math.min(quantity, Math.max(1, saved.quantity)) }));
    const { data, error } = await supabase
      .rpc("update_anonymous_cart_item_quantity", {
        p_cart_id: sourceCart.id,
        p_item_id: itemId,
        p_variant_id: variantId,
        p_quantity: quantity,
        p_add_ons: addOns,
        p_max_quantity: Math.min(MAX_CART_QUANTITY, catalog.variant.stock),
      })
      .single();
    if (error) {
      if (error.message.includes("CART_QUANTITY_EXCEEDED"))
        throw new CartError("OUT_OF_STOCK", "The requested quantity is not available.", 409);
      if (error.message.includes("CART_ITEM_NOT_FOUND"))
        throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
      throw new CartError("CART_CONFLICT", "The cart could not be updated. Please try again.", 409);
    }
    await setCartId(sourceCart.id);
    const saved = data as { item_id: string; quantity: number; updated_at: string };
    return {
      cartId: sourceCart.id,
      itemId: saved.item_id,
      variantId,
      quantity: saved.quantity,
      updatedAt: saved.updated_at,
    } satisfies CartItemMutationDto;
  }
  const { data } = await supabase
    .from("cart_items")
    .select("variant_id,add_ons")
    .eq("id", itemId)
    .eq("cart_id", sourceCart.id)
    .maybeSingle();
  const item = data as Pick<ItemRow, "variant_id" | "add_ons"> | null;
  if (!item) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
  const catalog = findVariant(item.variant_id);
  if (!catalog || catalog.variant.stock < quantity)
    throw new CartError("OUT_OF_STOCK", "The requested quantity is not available.", 409);
  const addOns = (requestedAddOns ?? item.add_ons)
    .filter((saved) => findAddOn(saved.id))
    .map((saved) => ({ id: saved.id, quantity: Math.min(quantity, Math.max(1, saved.quantity)) }));
  const cart = await cartForEdit(sourceCart);
  const { error } = await supabase
    .from("cart_items")
    .update({ quantity, add_ons: addOns, updated_at: new Date().toISOString() })
    .eq("variant_id", item.variant_id)
    .eq("cart_id", cart.id);
  if (error) throw error;
  await supabase
    .from("carts")
    .update({
      updated_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 2_592_000_000).toISOString(),
    })
    .eq("id", cart.id);
  await setCartId(cart.id);
  const updatedCart = await getCart();
  if (variantId) {
    const updatedItem = updatedCart.items.find((row) => row.variantId === variantId);
    if (!updatedCart.id || !updatedItem) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
    return {
      cartId: updatedCart.id,
      itemId: updatedItem.itemId,
      variantId,
      quantity: updatedItem.quantity,
      updatedAt: updatedCart.updatedAt,
    } satisfies CartItemMutationDto;
  }
  return updatedCart;
}

export async function removeCartItem(itemId: string) {
  const sourceCart = await editableCart();
  if (!sourceCart) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
  const supabase = await createServiceClient();
  const { data: item } = await supabase
    .from("cart_items")
    .select("variant_id")
    .eq("id", itemId)
    .eq("cart_id", sourceCart.id)
    .maybeSingle();
  if (!item) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
  const cart = await cartForEdit(sourceCart);
  const { data, error } = await supabase
    .from("cart_items")
    .delete()
    .eq("variant_id", item.variant_id)
    .eq("cart_id", cart.id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new CartError("ITEM_NOT_FOUND", "Cart item not found.", 404);
  await setCartId(cart.id);
}

export async function clearCart(expectedCartId?: string) {
  if (expectedCartId) {
    if ((await readCartId()) !== expectedCartId) return false;
    await clearCartId();
    return true;
  }
  const cart = await activeCart();
  if (cart) await (await createServiceClient()).from("carts").delete().eq("id", cart.id);
  await clearCartId();
  return true;
}

export async function validateCartForCheckout() {
  const checkoutCart = await editableCart();
  const cart = checkoutCart ? await cartDto(checkoutCart) : emptyCart();
  if (!cart.id || !cart.items.length) throw new CartError("CART_EMPTY", "Your cart is empty.", 409);
  if (cart.warnings.length || cart.items.some((item) => !item.available))
    throw new CartError("CART_CONFLICT", "Your cart has items that need attention.", 409);
  return cart;
}
