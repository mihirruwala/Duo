import { cn } from "@/lib/utils";

const SIZES = { sm: "size-8 text-sm", md: "size-10 text-base", lg: "size-14 text-xl", xl: "size-24 text-4xl" } as const;

/**
 * A person as one of the two cushions from the sofa, in their own colour (the hue comes from the profile).
 * It carries their initial, or, with `face`, a pair of blinking eyes for places that already show the name.
 */
export function DuoAvatar({
  name,
  hue,
  size = "md",
  face = false,
  className,
}: {
  name: string;
  hue: number;
  size?: keyof typeof SIZES;
  face?: boolean;
  className?: string;
}) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-[32%] font-display font-extrabold text-ink-0",
        SIZES[size],
        className,
      )}
      style={{ background: `oklch(0.79 0.125 ${hue})` }}
    >
      {face ? (
        <span className="flex w-[38%] justify-between">
          <span className="duo-eye aspect-square w-[30%] rounded-full bg-ink-0" />
          <span className="duo-eye aspect-square w-[30%] rounded-full bg-ink-0 [animation-delay:-5.4s]" />
        </span>
      ) : (
        initial
      )}
    </span>
  );
}

/** The seat nobody has taken yet. */
export function EmptySeat({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-10 shrink-0 rounded-[32%] border-2 border-dashed border-ink-4", className)}
    />
  );
}
