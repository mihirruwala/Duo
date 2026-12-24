import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { RoomStill, type RoomState } from "./room-still";

/** A whole screen with one thing to say (not found, something broke), over the room it happened in. */
export function MessagePage({
  still,
  title,
  titleTestId,
  children,
  actions,
  role,
}: {
  still: RoomState;
  title: string;
  titleTestId?: string;
  children: React.ReactNode;
  actions: React.ReactNode;
  role?: "alert";
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 pt-6 pb-10 sm:px-8" role={role}>
      <Link href="/" aria-label="DUO home" className="w-fit">
        <Wordmark size="sm" />
      </Link>
      <div className="flex flex-1 flex-col justify-center gap-8">
        <RoomStill state={still} sizes="(min-width: 64rem) 60rem, 100vw" className="h-auto w-full" priority />
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="app-title" data-testid={titleTestId}>
              {title}
            </h1>
            <p className="mt-4 max-w-md text-lg text-muted-foreground">{children}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
        </div>
      </div>
    </main>
  );
}
