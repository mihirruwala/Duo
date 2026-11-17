import { cn } from "@/lib/utils";

/**
 * The two lights, quietly, behind the app: a coral glow (you) top-left and a violet one (them) bottom-right,
 * drifting slowly, with a little film grain. Pure CSS, fixed behind everything, never interactive.
 */
export function Ambient({ className, intensity = 1 }: { className?: string; intensity?: number }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[oklch(0.13_0.02_300)]", className)}
    >
      <div
        className="absolute -top-[20vmax] -left-[15vmax] size-[60vmax] rounded-full bg-coral blur-[120px] motion-safe:animate-[duo-float_18s_ease-in-out_infinite]"
        style={{ opacity: 0.16 * intensity }}
      />
      <div
        className="absolute -right-[15vmax] -bottom-[25vmax] size-[60vmax] rounded-full bg-violet blur-[120px] motion-safe:animate-[duo-float_22s_ease-in-out_infinite] motion-safe:[animation-delay:-7s]"
        style={{ opacity: 0.18 * intensity }}
      />
      <div className="absolute inset-0 opacity-[0.035] [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%22.9%22 numOctaves=%222%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')]" />
    </div>
  );
}

/** A small mono, uppercase label above headings, as on the landing page. */
export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[11px] tracking-[0.3em] text-cream/55 uppercase", className)}>{children}</p>;
}
