import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ChevronRight, Hourglass, Plus } from "lucide-react";
import { PhoneLargeTitle, PhoneTabBar } from "@/components/duo/phone-tab-bar";
import { PageSlide } from "@/components/duo/page-slide";
import { PullToRefresh } from "@/components/duo/pull-to-refresh";
import { AppHeader } from "@/components/duo/app-header";
import { SetupRequired } from "@/components/duo/setup-required";
import { CreateRoomDialog } from "@/features/rooms/components/create-room-dialog";
import { JoinCodeForm } from "@/features/rooms/components/join-code-form";
import { AlertsControl, HomePresence, RoomLights, RoomPresenceStatus } from "@/features/presence/components/home-presence";
import { Ambient, Kicker } from "@/components/duo/ambient";
import { LocalDayTime } from "@/components/duo/local-time";
import { NewInviteButton } from "@/features/rooms/components/new-invite-button";
import { getMyProfile, listMyRooms, type RoomWithMembers } from "@/features/rooms/server/queries";
import { isConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your rooms" };

export default async function HomePage() {
  if (!isConfigured()) return <SetupRequired />;
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/home");

  const [profile, rooms] = await Promise.all([getMyProfile(supabase, user.id), listMyRooms(supabase)]);
  const name = profile?.display_name ?? "You";

  return (
    <PageSlide>
      <div className="relative isolate flex min-h-dvh flex-col max-sm:pb-28">
        <Ambient />
        <div className="max-sm:hidden">
          <AppHeader name={name} hue={profile?.avatar_hue ?? 20} />
        </div>
        <PhoneLargeTitle
          title="Rooms"
          action={
            <CreateRoomDialog
              trigger={
                <button
                  type="button"
                  aria-label="New room"
                  className="mb-1.5 grid size-10 place-items-center rounded-full bg-coral text-ink-0 active:scale-95"
                >
                  <Plus className="size-5" strokeWidth={2.6} />
                </button>
              }
            />
          }
        />
        <PullToRefresh>
          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pt-4 pb-16 max-sm:gap-8 max-sm:px-0 max-sm:pt-2 max-sm:pb-4 sm:px-6">
            {/* Phones: the invite box sits under the list; the greeting and buttons are desktop-only. */}
            <section className="flex flex-col justify-between gap-6 max-sm:order-last max-sm:px-4 md:flex-row md:items-end">
              <div className="max-sm:hidden">
                <Kicker>
                  <LocalDayTime />
                </Kicker>
                <h1 className="mt-4 font-display text-[clamp(3rem,6.5vw,5.75rem)] leading-[0.9] font-extrabold tracking-[-0.045em]">
                  Hey <span className="text-gradient">{name}.</span>
                </h1>
                <p className="mt-4 max-w-md text-lg text-cream/65">Pick up where you left off, or open a new space.</p>
                <div className="mt-4">
                  <AlertsControl />
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/10 sm:bg-black/25 sm:p-1.5 sm:pl-2 sm:backdrop-blur-xl">
                <p className="px-1 text-[13px] font-semibold text-muted-foreground uppercase sm:hidden">Have an invite?</p>
                <JoinCodeForm />
                <span className="max-sm:hidden">
                  <CreateRoomDialog />
                </span>
              </div>
            </section>

            {rooms.length === 0 ? (
              <EmptyState />
            ) : (
              <HomePresence
                myId={user.id}
                rooms={rooms.map((r) => ({
                  id: r.id,
                  slug: r.slug,
                  name: r.name,
                  partnerName: r.members.find((m) => m.userId !== user.id)?.displayName ?? null,
                }))}
              >
                <Kicker className="-mb-5 max-sm:hidden">Your rooms · {rooms.length}</Kicker>
                <ul
                  className="grid gap-5 max-sm:mx-4 max-sm:gap-0 max-sm:divide-y max-sm:divide-white/6 max-sm:overflow-hidden max-sm:rounded-2xl max-sm:bg-ink-2/80 max-sm:backdrop-blur sm:grid-cols-2 lg:grid-cols-3"
                  aria-label="Your rooms"
                >
                  {rooms.map((room) => (
                    <RoomCard key={room.id} room={room} myId={user.id} />
                  ))}
                </ul>
              </HomePresence>
            )}
          </main>
        </PullToRefresh>
        <PhoneTabBar />
      </div>
    </PageSlide>
  );
}

function RoomCard({ room, myId }: { room: RoomWithMembers; myId: string }) {
  const partner = room.members.find((m) => m.userId !== myId);
  const isHost = room.host_id === myId;
  const inviteLive = room.has_open_invite && room.invite_expires_at && new Date(room.invite_expires_at) > new Date();

  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-ink-1/55 backdrop-blur-xl transition-[transform,border-color,background-color] duration-300",
        "sm:hover:-translate-y-1 sm:hover:border-white/20 sm:hover:bg-ink-1/75",
        // Phones: a list row (who's in it, the room, live status, a chevron); the whole row opens it.
        "max-sm:flex-row max-sm:items-center max-sm:gap-3 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:px-4 max-sm:py-3 max-sm:backdrop-blur-none max-sm:active:bg-white/5",
      )}
      data-testid="room-card"
    >
      {/* The two lights: a stage on desktop, a small mark on phones. */}
      <div className="relative border-b border-white/5 bg-[radial-gradient(120%_100%_at_50%_0%,oklch(0.2_0.03_300/70%),transparent)] max-sm:hidden">
        <RoomLights roomId={room.id} members={room.members} myId={myId} />
      </div>
      <span className="shrink-0 sm:hidden">
        <RoomLights roomId={room.id} members={room.members} myId={myId} size="sm" />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-6 pt-5 max-sm:gap-0.5 max-sm:p-0">
        <h2 className="truncate font-display text-2xl font-extrabold tracking-[-0.02em] max-sm:text-[17px] max-sm:font-bold max-sm:tracking-normal">
          {room.name}
        </h2>
        {partner ? (
          <RoomPresenceStatus roomId={room.id} slug={room.slug} partnerName={partner.displayName} />
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Hourglass className="size-4 text-sun" aria-hidden />
            {inviteLive ? "Invite sent, waiting for your person" : "Invite expired, send a new one"}
          </p>
        )}
        {isHost && !partner && (
          <span className="relative z-[1] mt-3 max-sm:mt-1">
            <NewInviteButton roomId={room.id} />
          </span>
        )}
      </div>

      {/* The whole card opens the room; the arrow is its visible handle. */}
      <Link
        href={`/r/${room.slug}`}
        transitionTypes={["nav-forward"]}
        className="absolute inset-0 rounded-[inherit] focus-visible:ring-2 focus-visible:ring-coral focus-visible:outline-none"
      >
        <span className="sr-only">Enter {room.name}</span>
      </Link>
      <span
        className="pointer-events-none absolute right-5 bottom-5 grid size-11 place-items-center rounded-full bg-cream text-ink-0 shadow-lg transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-white max-sm:hidden"
        aria-hidden
      >
        <ArrowRight className="size-5" />
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground sm:hidden" aria-hidden />
    </li>
  );
}

function EmptyState() {
  return (
    <div className="surface flex flex-col items-center gap-4 rounded-[2rem] px-6 py-16 text-center max-sm:mx-4 max-sm:py-12">
      <div className="text-5xl" aria-hidden>
        🛋️
      </div>
      <h2 className="text-2xl font-bold">No rooms yet</h2>
      <p className="max-w-sm text-muted-foreground">
        Create a room and send the invite link to your person, or paste a link someone sent you.
      </p>
      <CreateRoomDialog />
    </div>
  );
}
