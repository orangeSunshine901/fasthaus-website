import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, PackageOpen, ShieldCheck, Truck } from "lucide-react";
import NujajVideoHero from "./NujajVideoHero";

const looks = [
  {
    name: "NASAQ",
    colour: "Cobalt Blue",
    alt: "A softly lit tiered shade on a blue base against timber panelling",
    image:
      "/gallery-mobile/gallery-portraits--stack-lamp--stack-lamp-blue-lifestyle-a412000029.webp",
    href: "/product/nasaq-lamp?variant=3-cobalt-blue",
  },
  {
    name: "HAMRAH",
    colour: "Cherry Red",
    alt: "A glowing white dome with a cherry red base on a woven mat",
    image:
      "/gallery-mobile/gallery-portraits--pearl-lamp--pearl-lamp-red-lifestyle-600f18eebc.webp",
    href: "/product/hamrah-lamp?variant=4-cherry-red",
  },
  {
    name: "KASANE",
    colour: "Black",
    alt: "Warm light through a pleated shade on a black base",
    image:
      "/gallery-mobile/gallery-portraits--mushroom-lamp--kasane-lamp-black-lifestyle-shot-b1a3ac4b3f.webp",
    href: "/product/kasane-lamp?variant=2-black",
  },
];

const policies = [
  {
    icon: Truck,
    title: "Free UAE delivery",
    path: "/legal/shipping",
    copy: "Allow 3–5 business days. We’ll email you a tracking link when your lamp ships.",
  },
  {
    icon: PackageOpen,
    title: "Returns",
    path: "/legal/refunds",
    copy: "You can return eligible lamps in their original condition within 14 days of delivery.",
  },
  {
    icon: ShieldCheck,
    title: "Warranty",
    path: "/legal/warranty",
    copy: "Electrical components are covered for 12 months and workmanship on printed parts for 30 days.",
  },
];

export default function CollectionFeatures() {
  return (
    <>
      <NujajVideoHero />
      <section aria-labelledby="collection-looks" className="container-page py-10 md:py-16">
        <h2 id="collection-looks" className="type-display-lg mb-5 md:mb-7">
          In the room
        </h2>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:gap-6">
          {looks.map(({ name, colour, alt, image, href }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="group w-[78%] shrink-0 snap-start md:w-auto"
            >
              <div className="media-rounded relative aspect-[4/5]">
                <Image
                  fill
                  src={image}
                  alt={alt}
                  sizes="(max-width:767px) 76vw, (max-width:1280px) 31vw, 390px"
                  className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-[1.025]"
                />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="type-title-sm">{name}</span>
                <span className="type-body-sm text-text-secondary">{colour}</span>
                <ArrowUpRight size={18} aria-hidden="true" className="ml-auto" />
              </div>
            </Link>
          ))}
        </div>
        <nav
          aria-label="Delivery, returns and warranty"
          className="mt-8 grid gap-6 border-t border-border pt-7 md:mt-14 md:grid-cols-3 md:gap-10 md:pt-9"
        >
          {policies.map(({ icon: Icon, title, path, copy }) => (
            <div key={path}>
              <Link
                className="type-title-sm inline-flex items-center gap-2 hover:underline"
                href={path}
              >
                <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
                {title}
                <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
              <p className="type-body-sm mt-1 max-w-[38ch] text-text-secondary">{copy}</p>
            </div>
          ))}
        </nav>
      </section>
    </>
  );
}
