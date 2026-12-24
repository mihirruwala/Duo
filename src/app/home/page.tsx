import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { PhoneLargeTitle, PhoneTabBar } from "@/components/duo/phone-tab-bar";
import { PageSlide } from "@/components/duo/page-slide";
import { PullToRefresh } from "@/components/duo/pull-to-refresh";
import { AppHeader } from "@/components/duo/app-header";
import { SetupRequired } from "@/components/duo/setup-required";
import { CreateRoomDialog } from "@/features/rooms/components/create-room-dialog";
import { JoinCodeForm } from "@/features/rooms/components/join-code-form";
import { AlertsControl, HomePresence, PresenceStill, RoomPresenceStatus } from "@/features/presence/components/home-presence";
import { DuoAvatar, EmptySeat } from "@/components/duo/avatar";
import { RoomStill } from "@/components/duo/room-still";
import { LocalDayTime } from "@/components/duo/local-time";
import { NewInviteButton } from "@/features/rooms/components/new-invite-button";
import { getMyProfile, listMyRooms, type RoomWithMembers } from "@/features/rooms/server/queries";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your rooms" };

export default async function HomePage() {
  if (!isConfigured()) return <SetupRequired />;
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/home");

  const [profile, rooms] = await Promise.all([getMyProfile(supabase, user.id), listMyRooms(supabase)]);
  const name = profile?.display_name ?? "You";

  // The room you share with someone comes first; a room still waiting for its second person doesn't take the big spot.
  const main = rooms.find((r) => r.members.length > 1) ?? rooms[0];
  const others = rooms.filter((r) => r !== main);

  return (
    <PageSlide>
      <div className="flex min-h-dvh flex-col bg-background max-sm:pb-28">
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
                  className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground active:scale-95"
                >
                  <Plus className="size-5" strokeWidth={2.6} />
                </button>
              }
            />
          }
        />
        <PullToRefresh>
          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-4 pb-16 max-sm:pt-0 max-sm:pb-4 sm:px-6">
            <div className="flex items-end justify-between gap-6 max-sm:hidden">
              <div>
                <h1 className="app-title">Hey {name}.</h1>
                <p className="mt-3 text-lg text-muted-foreground">
                  <LocalDayTime />
                </p>
              </div>
              <div className="flex items-center gap-2">
                <AlertsControl />
                <CreateRoomDialog />
              </div>
            </div>

            {!main ? (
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
                <ul className="grid gap-4 sm:mt-2 sm:grid-cols-2" aria-label="Your rooms">
                  <MainRoom room={main} myId={user.id} />
                  {others.map((room) => (
                    <RoomCard key={room.id} room={room} myId={user.id} />
                  ))}
                </ul>
              </HomePresence>
            )}

            <section className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div>
                <h2 className="text-2xl font-extrabold">Have an invite?</h2>
                <p className="text-muted-foreground">Paste the link or code your person sent you.</p>
              </div>
              <JoinCodeForm />
            </section>
          </main>
        </PullToRefresh>
        <PhoneTabBar />
      </div>
    </PageSlide>
  );
}

function describe(room: RoomWithMembers, myId: string) {
  const partner = room.members.find((m) => m.userId !== myId);
  const inviteLive = room.has_open_invite && room.invite_expires_at && new Date(room.invite_expires_at) > new Date();
  return {
    partner,
    canInvite: !partner && room.host_id === myId,
    status: partner ? (
      <RoomPresenceStatus roomId={room.id} slug={room.slug} partnerName={partner.displayName} />
    ) : (
      <p className="text-[0.95rem] text-muted-foreground">
        {inviteLive ? "Invite sent. Nobody has used it yet." : "The invite has expired."}
      </p>
    ),
  };
}

function RoomLink({ room }: { room: RoomWithMembers }) {
  return (
    <Link
      href={`/r/${room.slug}`}
      transitionTypes={["nav-forward"]}
      className="absolute inset-0 rounded-[1.75rem] focus-visible:outline-3 focus-visible:outline-offset-4"
    >
      <span className="sr-only">Enter {room.name}</span>
    </Link>
  );
}

/** The room you're most likely here for: the 3D room itself, showing where your person is, with its name on a card. */
function MainRoom({ room, myId }: { room: RoomWithMembers; myId: string }) {
  const { partner, status, canInvite } = describe(room, myId);
  return (
    <li className="group relative sm:col-span-2" data-testid="room-card">
      <PresenceStill
        roomId={room.id}
        joined={!!partner}
        sizes="(min-width: 72rem) 69rem, 100vw"
        className="mx-auto aspect-[1600/600] w-full object-contain object-bottom sm:max-h-[42dvh] max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:max-w-none"
        priority
      />
      <div className="paper relative mt-4 flex items-center gap-4 rounded-[1.75rem] bg-paper p-4 pl-5 sm:gap-5 sm:p-5 sm:pl-6">
        {partner ? (
          <DuoAvatar name={partner.displayName} hue={partner.avatarHue} size="lg" className="max-sm:size-12" />
        ) : (
          <EmptySeat className="size-14 max-sm:size-12" />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[clamp(1.6rem,3vw,2.4rem)] leading-none font-extrabold">{room.name}</h2>
          <div className="mt-1.5">{status}</div>
          {canInvite && (
            <span className="relative z-[1] mt-3 inline-block sm:hidden">
              <NewInviteButton roomId={room.id} />
            </span>
          )}
        </div>
        {canInvite && (
          <span className="relative z-[1] max-sm:hidden">
            <NewInviteButton roomId={room.id} size="lg" />
          </span>
        )}
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground transition-colors group-hover:bg-primary-hover sm:flex sm:w-auto sm:gap-2 sm:px-6"
          aria-hidden
        >
          <span className="max-sm:hidden">Open room</span> <ArrowRight className="size-5 sm:size-4" />
        </span>
      </div>
      <RoomLink room={room} />
    </li>
  );
}

/** Every other room: a smaller card with its own small picture. */
function RoomCard({ room, myId }: { room: RoomWithMembers; myId: string }) {
  const { partner, status, canInvite } = describe(room, myId);
  return (
    <li
      className="group paper relative flex items-stretch gap-4 rounded-[1.75rem] bg-paper p-2.5 transition-colors active:bg-paper-2"
      data-testid="room-card"
    >
      <span className="relative block w-32 shrink-0 overflow-hidden rounded-[1.25rem] bg-night sm:w-52">
        <PresenceStill
          roomId={room.id}
          joined={!!partner}
          sizes="24rem"
          className="absolute inset-0 size-full object-contain p-2.5"
        />
      </span>
      <div className="flex min-h-24 min-w-0 flex-1 flex-col justify-center py-1 pr-3">
        <h2 className="truncate text-2xl leading-none font-extrabold">{room.name}</h2>
        <div className="mt-1.5">{status}</div>
        {canInvite && (
          <span className="relative z-[1] mt-2 w-fit">
            <NewInviteButton roomId={room.id} />
          </span>
        )}
      </div>
      <RoomLink room={room} />
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col gap-6 sm:mt-4">
      <RoomStill
        state="waiting"
        priority
        sizes="(min-width: 72rem) 69rem, 100vw"
        className="aspect-[1600/600] w-full object-contain object-bottom sm:max-h-[42dvh]"
      />
      <div className="paper flex flex-col items-start gap-5 rounded-[1.75rem] bg-paper p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <h2 className="text-4xl leading-none font-extrabold">Your half is ready</h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Make a room, then send the invite link to your person. The other half is theirs.
          </p>
        </div>
        <CreateRoomDialog />
      </div>
    </div>
  );
}
