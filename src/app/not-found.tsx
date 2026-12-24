import Link from "next/link";
import { MessagePage } from "@/components/duo/message-page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <MessagePage
      still="waiting"
      title="Nothing here"
      titleTestId="not-found"
      actions={
        <Button asChild size="lg">
          <Link href="/">Go to DUO</Link>
        </Button>
      }
    >
      This page doesn&apos;t exist. If someone sent you an invite, paste it on the home page.
    </MessagePage>
  );
}
