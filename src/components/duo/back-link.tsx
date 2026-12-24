import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** The way back to the list, at the top of a room and of Settings (phones have their own bar). */
export function BackToRooms({ className }: { className?: string }) {
  return (
    <Link
      href="/home"
      transitionTypes={["nav-back"]}
      className={cn(
        "inline-flex w-fit items-center gap-2 py-1 font-semibold text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ArrowLeft className="size-4" aria-hidden /> All rooms
    </Link>
  );
}
