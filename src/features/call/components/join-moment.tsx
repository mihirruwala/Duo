/**
 * Joining a call: a thin line of light sweeps across the dark, then the call shows through.
 * CSS only and over in about a second; it never blocks a click. Skipped for reduced motion.
 */
export function JoinMoment() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] grid animate-[duo-pre-out_.5s_ease-in_.75s_forwards] place-items-center bg-[oklch(0.13_0.02_300/88%)] motion-reduce:hidden"
      aria-hidden
      data-testid="join-moment"
    >
      <span className="h-px w-[min(70vw,48rem)] origin-center animate-[duo-line-in_.75s_cubic-bezier(.2,.9,.3,1)_both] bg-duo-gradient shadow-[0_0_24px_2px_oklch(0.74_0.15_350/60%)]" />
    </div>
  );
}
