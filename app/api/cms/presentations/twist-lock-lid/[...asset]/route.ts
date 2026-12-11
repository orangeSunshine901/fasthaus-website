import { isCmsEditor } from "@/lib/cms/auth";
import { servePresentationAsset } from "@/lib/presentations/serve";
import {
  PRESENTATION_REQUIRES_TEAM_LOGIN,
  PRIVATE_PRESENTATIONS_BUCKET,
} from "@/lib/presentations/twist-lock-lid";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ asset: string[] }> }) {
  const { asset } = await params;
  return servePresentationAsset(asset, {
    isEditor: async () => !PRESENTATION_REQUIRES_TEAM_LOGIN || (await isCmsEditor()),
    download: async (path) => {
      const client = await createServiceClient();
      const { data, error } = await client.storage
        .from(PRIVATE_PRESENTATIONS_BUCKET)
        .download(path);
      if (error || !data) throw new Error("Private presentation download failed");
      return data;
    },
  });
}
