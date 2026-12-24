import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { SetupRequired } from "@/components/duo/setup-required";
import { RedeemInvite } from "@/features/rooms/components/redeem-invite";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join a room" };

export default async function JoinPage() {
  if (!isConfigured()) return <SetupRequired />;
  const { user } = await getCurrentUser();
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 bg-night px-4 py-10 text-paper lg:items-end lg:px-[7vw]">
      <div
        aria-hidden
        className="fixed inset-0 -z-10 bg-[url(/story/room.webp)] bg-[length:210%] bg-bottom bg-no-repeat sm:bg-[length:150%] lg:bg-[length:66vw] lg:bg-[position:-1vw_60%]"
      />
      <div className="w-full max-w-md rounded-[1.75rem] bg-night-2 p-6 sm:p-8">
        <Link href="/" aria-label="DUO home" className="mb-7 inline-block">
          <Wordmark />
        </Link>
        <RedeemInvite signedIn={Boolean(user)} />
      </div>
    </main>
  );
}
