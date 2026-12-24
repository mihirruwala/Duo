import { cn } from "@/lib/utils";

export function ComingSoon({ className }: { className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full bg-sun/15 px-2.5 py-0.5 text-xs font-semibold text-sun", className)}
    >
      Coming soon
    </span>
  );
}
