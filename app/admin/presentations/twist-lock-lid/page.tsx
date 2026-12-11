import type { Metadata } from "next";
import Link from "next/link";
import TeamLogin from "@/components/cms/TeamLogin";
import { isCmsEditor } from "@/lib/cms/auth";
import { PRESENTATION_REQUIRES_TEAM_LOGIN } from "@/lib/presentations/twist-lock-lid";

export const metadata: Metadata = {
  title: "Twist-lock lid presentation",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const presentationUrl = "/api/cms/presentations/twist-lock-lid/index.html";

export default async function TwistLockPresentationPage() {
  if (PRESENTATION_REQUIRES_TEAM_LOGIN && !(await isCmsEditor())) {
    return <TeamLogin configured={!!process.env.CMS_AUTH_EMAIL} />;
  }

  return (
    <main className="min-h-svh bg-[#e5e7e6]">
      <nav
        aria-label="Presentation tools"
        className="flex min-h-16 items-center justify-between gap-4 border-b border-black/10 bg-white px-5 text-sm md:px-8"
      >
        <Link href="/admin" prefetch={false} className="font-medium underline underline-offset-4">
          Back to admin
        </Link>
        <a
          href={presentationUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open presentation in a new tab"
          className="font-medium underline underline-offset-4"
        >
          Open full view
        </a>
      </nav>
      <iframe
        src={presentationUrl}
        title="Twist-lock lid, original and Design Version 03 comparison"
        allow="fullscreen"
        allowFullScreen
        referrerPolicy="same-origin"
        className="block h-[calc(100svh-4rem)] min-h-[36rem] w-full border-0"
      />
    </main>
  );
}
