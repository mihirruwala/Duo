/**
 * Joining a call: the two cushions slide in from their own sides and meet, then the call shows through.
 * CSS only and over in about a second; it never blocks a click. Skipped for reduced motion.
 */
export function JoinMoment() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] grid animate-[duo-pre-out_.4s_ease-in_.8s_forwards] place-items-center bg-night motion-reduce:hidden"
      aria-hidden
      data-testid="join-moment"
    >
      <span className="flex">
        <Cushion className="-mr-3 animate-[duo-meet-left_.7s_cubic-bezier(.2,.9,.3,1)_both] bg-tomato" />
        <Cushion className="animate-[duo-meet-right_.7s_cubic-bezier(.2,.9,.3,1)_both] bg-toronto" />
      </span>
    </div>
  );
}

function Cushion({ className }: { className: string }) {
  return (
    <span className={`flex size-28 items-center justify-center gap-5 rounded-[32%] ${className}`}>
      <span className="size-3 rounded-full bg-inkwell" />
      <span className="size-3 rounded-full bg-inkwell" />
    </span>
  );
}
