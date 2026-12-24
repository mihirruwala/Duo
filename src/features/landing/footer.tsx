import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="bg-night pb-[env(safe-area-inset-bottom)] text-white">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-[var(--gutter)] py-8">
        <Wordmark size="sm" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7">
          {[["/privacy", "Privacy"], ["/try", "Practice room"], signedIn ? ["/home", "Your rooms"] : ["/sign-in", "Sign in"]].map(
            ([href, label]) => (
              <Link
                key={href}
                href={href!}
                className="inline-flex min-h-11 items-center hover:underline hover:underline-offset-4"
              >
                {label}
              </Link>
            ),
          )}
        </nav>
      </div>
    </footer>
  );
}
