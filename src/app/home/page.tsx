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
import { AlertsControl, HomePresence, RoomPresenceStatus } from "@/features/presence/components/home-presence";
import { Ambient, Kicker } from "@/components/duo/ambient";
import { DuoAvatar } from "@/components/duo/avatar";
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
                <div className="-mb-6 grid grid-cols-[3.5rem_minmax(0,1fr)_13rem_15rem_3.25rem] items-end gap-6 px-2 pb-3 max-lg:grid-cols-[3rem_minmax(0,1fr)_13rem_3.25rem] max-sm:hidden">
                  <Kicker>No.</Kicker>
                  <Kicker>Your rooms · {rooms.length}</Kicker>
                  <Kicker>With</Kicker>
                  <Kicker className="max-lg:hidden">Right now</Kicker>
                  <span />
                </div>
                <ul
                  className="max-sm:mx-4 max-sm:divide-y max-sm:divide-white/6 max-sm:overflow-hidden max-sm:rounded-2xl max-sm:bg-ink-2/80 max-sm:backdrop-blur sm:border-b sm:border-white/10"
                  aria-label="Your rooms"
                >
                  {rooms.map((room, i) => (
                    <RoomCard key={room.id} room={room} myId={user.id} index={i + 1} />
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

function RoomCard({ room, myId, index }: { room: RoomWithMembers; myId: string; index: number }) {
  const partner = room.members.find((m) => m.userId !== myId);
  const isHost = room.host_id === myId;
  const inviteLive = room.has_open_invite && room.invite_expires_at && new Date(room.invite_expires_at) > new Date();
  // Shown under the name on phones and mid-size screens; the wide layout has its own column (below).
  const status = partner ? (
    <RoomPresenceStatus roomId={room.id} slug={room.slug} partnerName={partner.displayName} duplicate />
  ) : (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Hourglass className="size-4 text-sun" aria-hidden />
      {inviteLive ? "Invite sent, waiting" : "Invite expired"}
    </p>
  );

  return (
    <li
      className={cn(
        // Desktop: an editorial index row. Hover washes it with the brand gradient and nudges the name.
        "group relative isolate grid grid-cols-[3.5rem_minmax(0,1fr)_13rem_15rem_3.25rem] items-center gap-6 border-t border-white/10 px-2 py-7 max-lg:grid-cols-[3rem_minmax(0,1fr)_13rem_3.25rem]",
        "before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-[linear-gradient(90deg,oklch(0.74_0.165_30/14%),oklch(0.72_0.15_292/8%)_60%,transparent)] before:transition-transform before:duration-500 before:ease-[cubic-bezier(.2,.9,.3,1)] hover:before:scale-x-100 focus-within:before:scale-x-100",
        // Phones: a list row (who's in it, the room, live status, a chevron); the whole row opens it.
        "max-sm:flex max-sm:gap-3 max-sm:border-t-0 max-sm:px-4 max-sm:py-3 max-sm:before:hidden max-sm:active:bg-white/5",
      )}
      data-testid="room-card"
    >
      <span
        className="font-mono text-sm text-cream/45 tabular-nums transition-colors group-hover:text-coral max-sm:hidden"
        aria-hidden
      >
        {String(index).padStart(2, "0")}
      </span>

      {/* Phones lead with your person's avatar. */}
      <span className="shrink-0 sm:hidden" aria-hidden>
        {partner ? (
          <DuoAvatar name={partner.displayName} hue={partner.avatarHue} size="md" />
        ) : (
          <span className="grid size-10 place-items-center rounded-full border-2 border-dashed border-ink-4 text-muted-foreground">
            ?
          </span>
        )}
      </span>

      <div className="min-w-0 max-sm:flex-1">
        <h2 className="truncate font-display text-[clamp(1.75rem,3.1vw,2.75rem)] leading-[1.05] font-extrabold tracking-[-0.035em] transition-transform duration-500 ease-[cubic-bezier(.2,.9,.3,1)] group-hover:translate-x-2 max-sm:text-[17px] max-sm:leading-snug max-sm:font-bold max-sm:tracking-normal max-sm:group-hover:translate-x-0">
          {room.name}
        </h2>
        {/* Phones and mid-size screens: status sits under the name. */}
        <div className="mt-1 lg:hidden">{status}</div>
        {isHost && !partner && (
          <span className="relative z-[1] mt-2 inline-block">
            <NewInviteButton roomId={room.id} />
          </span>
        )}
      </div>

      <span className="flex min-w-0 items-center gap-2.5 max-sm:hidden">
        {partner ? (
          <>
            <DuoAvatar name={partner.displayName} hue={partner.avatarHue} size="sm" />
            <span className="truncate text-[15px] text-cream/80">{partner.displayName}</span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">Nobody yet</span>
        )}
      </span>

      <div className="min-w-0 max-lg:hidden">
        {partner ? <RoomPresenceStatus roomId={room.id} slug={room.slug} partnerName={partner.displayName} short /> : status}
      </div>

      <Link
        href={`/r/${room.slug}`}
        transitionTypes={["nav-forward"]}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-coral max-sm:rounded-none"
      >
        <span className="sr-only">Enter {room.name}</span>
      </Link>
      <span
        className="pointer-events-none grid size-11 place-items-center justify-self-end rounded-full border border-white/15 text-cream transition-[background-color,color,transform,border-color] duration-300 group-hover:-rotate-45 group-hover:border-cream group-hover:bg-cream group-hover:text-ink-0 max-sm:hidden"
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
