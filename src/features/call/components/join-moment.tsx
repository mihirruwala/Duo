/**
 * Joining a call: two lights slide in from the sides, meet in the middle, and the call shows through.
 * CSS only and over in about a second; it never blocks a click. Skipped for reduced motion.
 */
export function JoinMoment() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] grid animate-[duo-pre-out_.5s_ease-in_.85s_forwards] place-items-center bg-[oklch(0.13_0.02_300/85%)] motion-reduce:hidden"
      aria-hidden
      data-testid="join-moment"
    >
      <div className="relative size-0">
        <span className="absolute -top-14 -left-14 size-28 animate-[duo-merge-left_.8s_cubic-bezier(.2,.9,.3,1)_both] rounded-full bg-coral mix-blend-screen blur-[2px] shadow-[0_0_80px_oklch(0.74_0.165_30)]" />
        <span className="absolute -top-14 -left-14 size-28 animate-[duo-merge-right_.8s_cubic-bezier(.2,.9,.3,1)_both] rounded-full bg-violet mix-blend-screen blur-[2px] shadow-[0_0_80px_oklch(0.72_0.15_292)]" />
      </div>
    </div>
  );
}
