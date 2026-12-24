import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { SetupRequired } from "@/components/duo/setup-required";
import { isConfigured } from "@/lib/env";

/** The room from the landing page, already waiting behind the form. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  if (!isConfigured()) return <SetupRequired />;
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 bg-night px-4 py-10 text-paper lg:items-end lg:px-[7vw]">
      <div
        aria-hidden
        className="fixed inset-0 -z-10 bg-[url(/story/room.webp)] bg-[length:210%] bg-bottom bg-no-repeat sm:bg-[length:150%] lg:bg-[length:66vw] lg:bg-[position:-1vw_60%]"
      />
      <div className="w-full max-w-md rounded-[1.75rem] bg-night-2 p-6 sm:p-8">
        <Link href="/" aria-label="DUO home" className="mb-7 inline-block">
          <Wordmark size="md" />
        </Link>
        {children}
      </div>
    </main>
  );
}
