import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";
import { Built } from "@/features/landing/built";
import { DayForTwo } from "@/features/landing/day-for-two";
import { Hero } from "@/features/landing/hero";
import { LobbyLights } from "@/features/landing/lobby-lights";
import { Moments } from "@/features/landing/moments";
import { Preloader } from "@/features/landing/preloader";

export const metadata: Metadata = {
  title: { absolute: "DUO: a private space for two" },
  description:
    "Video calls for exactly two people, end-to-end encrypted. Chat with voice notes and shared lists, watch YouTube together in sync, draw on the call, and hand over a browser tab when you need help.",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: { title: "DUO: a private space for two", url: "/" },
};

export default async function LandingPage() {
  const user = isConfigured() ? (await getCurrentUser().catch(() => ({ user: null }))).user : null;
  const startHref = user ? "/home" : "/sign-up?next=/home";

  return (
    <div className="relative bg-[oklch(0.13_0.02_300)]">
      <Preloader />
      <LobbyLights />
      <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-[oklch(0.13_0.02_300/85%)] to-transparent pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="DUO home">
            <Wordmark />
          </Link>
          <nav className="flex items-center gap-1 rounded-full border border-white/10 bg-black/25 p-1 backdrop-blur-xl">
            <Link href="/try" className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-cream/80 hover:text-cream">
              Try it
            </Link>
            <Link
              href={user ? "/home" : "/sign-in"}
              className="rounded-full bg-cream px-3.5 py-1.5 text-sm font-semibold text-ink-0 hover:bg-white"
            >
              {user ? "Your rooms" : "Sign in"}
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <Hero startHref={startHref} />
        <DayForTwo />
        <Moments />
        <Built />

        <section className="relative overflow-hidden px-4 py-32 text-center sm:py-44" aria-labelledby="cta-title">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute top-1/2 left-1/2 size-[42rem] -translate-x-[70%] -translate-y-1/2 rounded-full bg-coral/25 blur-[120px]" />
            <div className="absolute top-1/2 left-1/2 size-[42rem] -translate-x-[30%] -translate-y-1/2 rounded-full bg-violet/25 blur-[120px]" />
          </div>
          <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-8">
            <h2
              id="cta-title"
              className="font-display text-[clamp(2.75rem,8vw,7rem)] leading-[0.9] font-extrabold tracking-[-0.04em]"
            >
              Your person
              <br />
              is <span className="text-gradient">one link</span> away.
            </h2>
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <Button asChild size="lg" variant="brand">
                <Link href={startHref}>
                  Make your room <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-cream/25 bg-black/20">
                <Link href="/try">
                  <Play /> Try it first
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-4 border-t border-white/10 px-4 py-10 text-sm text-cream/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Wordmark size="sm" />
        <p>Made for two. Calls end-to-end encrypted by default.</p>
        <nav className="flex gap-5">
          <Link href="/privacy" className="hover:text-cream">
            Privacy
          </Link>
          <Link href="/sign-in" className="hover:text-cream">
            Sign in
          </Link>
        </nav>
      </footer>
    </div>
  );
}
