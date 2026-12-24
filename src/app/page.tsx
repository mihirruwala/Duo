import type { Metadata } from "next";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { storyFont } from "@/features/landing/fonts";
import { LandingFooter } from "@/features/landing/footer";
import { LandingNav } from "@/features/landing/nav";
import { LobbyLights } from "@/features/landing/lobby-lights";
import { Story } from "@/features/landing/story/story";

export const metadata: Metadata = {
  title: { absolute: "DUO: a private space for two" },
  description:
    "Video calls for exactly two people, end-to-end encrypted by default. Chat with voice notes and shared lists, watch YouTube together in sync, draw on the call, and hand over a browser tab when you need help.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: { title: "DUO: a private space for two", url: "/" },
};

export default async function LandingPage() {
  const user = isConfigured() ? (await getCurrentUser().catch(() => ({ user: null }))).user : null;
  const startHref = user ? "/home" : "/sign-up?next=/home";

  return (
    <div className={`landing relative ${storyFont.variable}`}>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-white px-4 py-2 text-night focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <LobbyLights />
      <LandingNav signedIn={!!user} />
      <main id="main">
        <Story startHref={startHref} />
      </main>
      <LandingFooter signedIn={!!user} />
    </div>
  );
}
