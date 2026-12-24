"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { href: "#together", label: "The room" },
  { href: "#hours", label: "Time zones" },
  { href: "#keys", label: "Security" },
  { href: "#join", label: "Use an invite" },
];

/** The bar takes the colour of whatever the story is showing. On phones the links move into a full-screen menu. */
export function LandingNav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const account = signedIn ? { href: "/home", label: "Your rooms" } : { href: "/sign-in", label: "Sign in" };

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] text-[var(--story-ink)] bg-[var(--story-bg)]">
      <div className="mx-auto flex h-[4.5rem] max-w-[1500px] items-center justify-between gap-6 px-[var(--gutter)]">
        <Link href="/" aria-label="DUO home" className="-ml-1 rounded-sm p-1">
          <Wordmark size="sm" />
        </Link>

        <nav aria-label="On this page" className="hidden items-center gap-8 lg:flex">
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              {s.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-5">
          <Link
            href={account.href}
            className="inline-flex h-11 items-center rounded-full bg-[var(--story-ink)] px-5 font-semibold text-[var(--story-bg)] transition-opacity hover:opacity-85"
          >
            {account.label}
          </Link>
          <button
            ref={toggle}
            type="button"
            className="relative grid size-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="landing-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span
              className={cn(
                "absolute h-0.5 w-6 bg-current transition-transform duration-300",
                open ? "rotate-45" : "-translate-y-[5px]",
              )}
            />
            <span
              className={cn(
                "absolute h-0.5 w-6 bg-current transition-transform duration-300",
                open ? "-rotate-45" : "translate-y-[5px]",
              )}
            />
          </button>
        </div>
      </div>

      {open && (
        <div
          id="landing-menu"
          className="fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top))] bottom-0 flex flex-col justify-between bg-[var(--story-bg)] px-[var(--gutter)] pt-8 pb-[calc(2rem+env(safe-area-inset-bottom))] lg:hidden"
        >
          <nav aria-label="On this page" className="flex flex-col">
            {SECTIONS.map((s) => (
              <a key={s.href} href={s.href} onClick={() => setOpen(false)} className="py-3 font-display text-4xl font-semibold">
                {s.label}
              </a>
            ))}
          </nav>
          <Link
            href="/try"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-11 items-center text-lg underline underline-offset-4"
          >
            Try a practice room
          </Link>
        </div>
      )}
    </header>
  );
}
