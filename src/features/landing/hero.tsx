"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JoinCodeForm } from "@/features/rooms/components/join-code-form";
import { lightX, TwoLights } from "./two-lights";

/** 0..1 for a value between a and b, clamped. */
const span = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/**
 * The opening: two lights at opposite edges. Scrolling pulls them together; the words change from distance
 * to closeness, and the merged light becomes the headline. With reduced motion it starts merged and doesn't pin.
 */
export function Hero({ startHref }: { startHref: string }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const stage1 = useRef<HTMLDivElement>(null);
  const stage2 = useRef<HTMLDivElement>(null);
  const stage3 = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLDivElement>(null);
  const them = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      progress.current = 1;
      el.dataset.still = "";
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!still) {
        const r = el.getBoundingClientRect();
        progress.current = span(-r.top, 0, r.height - window.innerHeight);
      }
      const p = progress.current;
      const fade = (node: HTMLElement | null, a: number, b: number, c: number, d: number) => {
        if (!node) return;
        const o = Math.min(span(p, a, b), 1 - span(p, c, d));
        node.style.opacity = String(o);
        node.style.transform = `translateY(${(1 - o) * (p < (a + d) / 2 ? 24 : -24)}px)`;
        node.style.visibility = o < 0.01 ? "hidden" : "visible";
      };
      fade(stage1.current, -1, 0, 0.18, 0.3);
      fade(stage2.current, 0.28, 0.4, 0.55, 0.66);
      fade(stage3.current, 0.66, 0.85, 2, 3);
      // The headline and buttons stay in the page for screen readers and search engines; they just fade.
      if (stage3.current) {
        stage3.current.style.visibility = "visible";
        stage3.current.style.pointerEvents = p > 0.75 ? "auto" : "none";
      }
      if (hint.current) hint.current.style.opacity = String(1 - span(p, 0, 0.08));
      const { you: yx, them: tx } = lightX(p, window.innerWidth, window.innerHeight);
      const labels = 1 - span(p, 0.45, 0.6);
      for (const [node, x] of [
        [you.current, yx],
        [them.current, tx],
      ] as const) {
        if (!node) continue;
        // Keep the label on screen even when its light is half off the edge (phones).
        const half = node.offsetWidth / 2 / window.innerWidth;
        node.style.left = `${Math.min(1 - half - 0.03, Math.max(half + 0.03, x)) * 100}%`;
        node.style.opacity = String(labels);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={section}
      className="group relative h-[340vh] data-[still]:h-dvh"
      aria-labelledby="hero-title"
      data-testid="hero"
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        <TwoLights progress={progress} className="absolute inset-0" />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[oklch(0.13_0.02_300)]"
          aria-hidden
        />

        {/* Labels that ride along with each light while they're apart. */}
        <div
          ref={you}
          className="pointer-events-none absolute top-[calc(50%+min(7.5rem,15vw+2rem))] -translate-x-1/2 text-center"
          aria-hidden
        >
          <p className="font-display text-lg font-bold text-coral">You</p>
          <p className="font-mono text-[10px] tracking-widest whitespace-nowrap text-cream/60 uppercase sm:text-xs">
            Mumbai · 7:02 am
          </p>
        </div>
        <div
          ref={them}
          className="pointer-events-none absolute top-[calc(50%+min(7.5rem,15vw+2rem))] -translate-x-1/2 text-center"
          aria-hidden
        >
          <p className="font-display text-lg font-bold text-violet">Them</p>
          <p className="font-mono text-[10px] tracking-widest whitespace-nowrap text-cream/60 uppercase sm:text-xs">
            Toronto · 8:32 pm
          </p>
        </div>

        <div className="absolute inset-0 grid place-items-center px-4">
          <div ref={stage1} className="absolute top-[18%] text-center" aria-hidden>
            <p className="font-display text-[clamp(2.75rem,9vw,8.5rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-cream">
              12,000 km
              <br />
              <span className="text-cream/40">apart.</span>
            </p>
          </div>
          <div ref={stage2} className="invisible absolute top-[18%] text-center opacity-0" aria-hidden>
            <p className="font-display text-[clamp(2.75rem,9vw,8.5rem)] leading-[0.9] font-extrabold tracking-[-0.04em] text-cream">
              One room.
              <br />
              <span className="text-gradient">Just you two.</span>
            </p>
          </div>
          <div
            ref={stage3}
            className="flex max-w-4xl flex-col items-center gap-7 text-center opacity-0 group-data-[still]:opacity-100"
            onFocusCapture={() => {
              // Tabbing into the buttons before scrolling: jump to where they're revealed.
              const el = section.current;
              if (el && progress.current < 0.85)
                window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight, behavior: "instant" });
            }}
          >
            <h1
              id="hero-title"
              className="font-display text-[clamp(3rem,10vw,9.5rem)] leading-[0.86] font-extrabold tracking-[-0.045em] text-cream [text-shadow:0_8px_60px_oklch(0.16_0.02_300/60%)]"
            >
              A private space
              <br />
              for <span className="text-gradient">two.</span>
            </h1>
            <p className="max-w-xl text-lg text-cream/90 [text-shadow:0_1px_18px_oklch(0.13_0.02_300/90%)]">
              Video calls for exactly two people, end-to-end encrypted. Chat, watch together, draw on the call and hand over the
              mouse, in a room nobody else can find.
            </p>
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <Button asChild size="lg" variant="brand">
                <Link href={startHref}>
                  Start a call <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-cream/25 bg-black/20 backdrop-blur">
                <Link href="/try">
                  <Play /> Try it, no account
                </Link>
              </Button>
            </div>
            <JoinCodeForm />
          </div>
        </div>

        <div
          ref={hint}
          className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-xs tracking-[0.3em] text-cream/60 uppercase group-data-[still]:hidden"
          aria-hidden
        >
          Scroll to bring them together
          <span className="h-10 w-px animate-pulse bg-gradient-to-b from-cream/60 to-transparent" />
        </div>
      </div>
    </section>
  );
}
