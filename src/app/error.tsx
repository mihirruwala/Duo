"use client";

import Link from "next/link";
import { useEffect } from "react";
import { MessagePage } from "@/components/duo/message-page";
import { Button } from "@/components/ui/button";

/** Any route crash lands here: a friendly page with a retry, never a stack trace. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Digest only (no message): server error details never reach the browser in production.
    const digest = error && typeof error === "object" && "digest" in error ? String(error.digest) : undefined;
    console.error("DUO route error", digest ?? "");
  }, [error]);

  return (
    <MessagePage
      still="away"
      role="alert"
      title="Something went sideways"
      actions={
        <>
          <Button size="lg" onClick={() => retry()}>
            Try again
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/home">Back to your rooms</Link>
          </Button>
        </>
      }
    >
      That wasn&apos;t supposed to happen. Your rooms and messages are safe. Try again, or head home.
    </MessagePage>
  );
}
