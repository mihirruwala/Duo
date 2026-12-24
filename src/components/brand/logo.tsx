import { cn } from "@/lib/utils";

/**
 * DUO mark: the two cushions (you in tomato, them in winter blue), overlapping. Where they overlap is the
 * shared part. Inline SVG, in fixed colours, so it looks the same on wine and on paper.
 */
export function LogoMark({ className, title = "DUO" }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 32"
      className={cn("h-8 w-12", className)}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      <defs>
        <clipPath id="duo-left">
          <rect x="2" y="2" width="28" height="28" rx="10" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="10" fill="#ea5a3d" />
      <rect x="18" y="2" width="28" height="28" rx="10" fill="#9dc0e6" />
      <rect x="18" y="2" width="28" height="28" rx="10" fill="#ffc659" clipPath="url(#duo-left)" />
      <circle cx="11" cy="15" r="2.2" fill="#2e0d17" />
      <circle cx="37" cy="15" r="2.2" fill="#2e0d17" />
    </svg>
  );
}

export function Wordmark({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const text = { sm: "text-xl", md: "text-2xl", lg: "text-5xl" }[size];
  const mark = { sm: "h-6 w-9", md: "h-8 w-12", lg: "h-14 w-20" }[size];
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <LogoMark className={mark} title="" />
      <span className={cn("font-display font-extrabold tracking-tight lowercase", text)}>duo</span>
    </span>
  );
}
