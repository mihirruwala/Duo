/** Two dots meet in the middle, then the page shows. CSS only (no JS, no layout shift); skipped for reduced motion. */
export function Preloader() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[100] grid animate-[duo-pre-out_.35s_ease-in_.95s_forwards] place-items-center bg-[oklch(0.13_0.02_300)] motion-reduce:hidden"
      aria-hidden
      data-testid="preloader"
    >
      <div className="relative h-8 w-20">
        <span className="absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 size-5 animate-[duo-pre-you_.9s_cubic-bezier(0.6,0,0.2,1)_both] rounded-full bg-coral mix-blend-screen shadow-[0_0_30px_oklch(0.74_0.165_30)]" />
        <span className="absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 size-5 animate-[duo-pre-them_.9s_cubic-bezier(0.6,0,0.2,1)_both] rounded-full bg-violet mix-blend-screen shadow-[0_0_30px_oklch(0.72_0.15_292)]" />
      </div>
    </div>
  );
}
