import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppHeader } from "@/components/duo/app-header";
import { Ambient } from "@/components/duo/ambient";
import { PhoneLargeTitle, PhoneTabBar } from "@/components/duo/phone-tab-bar";
import { SetupRequired } from "@/components/duo/setup-required";
import { AccountSection, AlertsSection, ProfileForm } from "@/features/settings/components/settings-forms";
import { getMyProfile } from "@/features/rooms/server/queries";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  if (!isConfigured()) return <SetupRequired />;
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/settings");
  const profile = await getMyProfile(supabase, user.id);
  const name = profile?.display_name ?? "You";
  const hue = profile?.avatar_hue ?? 20;

  return (
    <div className="relative isolate flex min-h-dvh flex-col max-sm:pb-28">
      <Ambient intensity={0.8} />
      <div className="max-sm:hidden">
        <AppHeader name={name} hue={hue} />
      </div>
      <PhoneLargeTitle title="Settings" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-2 pb-16 max-sm:gap-5 max-sm:pb-4 sm:px-6">
        <Link
          href="/home"
          className="inline-flex w-fit items-center gap-1.5 font-mono text-[11px] tracking-[0.3em] text-cream/55 uppercase hover:text-cream max-sm:hidden"
        >
          <ArrowLeft className="size-3.5" /> All rooms
        </Link>
        <h1 className="font-display text-5xl font-extrabold tracking-[-0.035em] max-sm:hidden">Settings</h1>
        <ProfileForm userId={user.id} initialName={name} initialHue={hue} />
        <AlertsSection />
        <AccountSection email={user.email ?? ""} />
      </main>
      <PhoneTabBar />
    </div>
  );
}
