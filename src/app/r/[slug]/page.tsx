import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { AppHeader } from "@/components/duo/app-header";
import { BackToRooms } from "@/components/duo/back-link";
import { MessagePage } from "@/components/duo/message-page";
import { PageSlide } from "@/components/duo/page-slide";
import { DuoAvatar, EmptySeat } from "@/components/duo/avatar";
import { SetupRequired } from "@/components/duo/setup-required";
import { Button } from "@/components/ui/button";
import { RoomExperience } from "@/features/call/components/room-experience";
import { E2eeSetting } from "@/features/rooms/components/e2ee-toggle";
import { NewInviteButton } from "@/features/rooms/components/new-invite-button";
import { RoomMembershipActions } from "@/features/rooms/components/room-membership-actions";
import { getMyProfile, getRoomBySlug, type RoomMember, type RoomWithMembers } from "@/features/rooms/server/queries";
import { isConfigured } from "@/lib/env";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Room", referrer: "no-referrer" };

export default async function RoomPage({ params }: PageProps<"/r/[slug]">) {
  if (!isConfigured()) return <SetupRequired />;
  const { slug } = await params;
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=/r/${encodeURIComponent(slug)}`);

  const [profile, room] = await Promise.all([getMyProfile(supabase, user.id), getRoomBySlug(supabase, slug)]);
  if (!room) return <RoomNotFound />;

  const me = room.members.find((m) => m.userId === user.id)!;
  const partner = room.members.find((m) => m.userId !== user.id) ?? null;

  return (
    <PageSlide>
      <div className="flex min-h-dvh flex-col bg-background xl:has-[[data-chat-panel]]:pr-[25rem]">
        {/* Phones get the room's own top bar instead (in the chat screen). */}
        <div className="max-sm:hidden">
          <AppHeader name={profile?.display_name ?? "You"} hue={profile?.avatar_hue ?? 20} />
        </div>
        <div className="mx-auto w-full max-w-6xl px-4 pb-2 max-sm:hidden sm:px-6">
          <BackToRooms />
        </div>
        <RoomExperience
          slug={room.slug}
          roomId={room.id}
          roomName={room.name}
          me={{ id: me.userId, name: me.displayName, hue: me.avatarHue }}
          partner={partner ? { id: partner.userId, name: partner.displayName, hue: partner.avatarHue } : null}
          gifsEnabled={Boolean(process.env.GIPHY_API_KEY)}
          aside={<RoomDetails room={room} me={me} partner={partner} />}
        />
      </div>
    </PageSlide>
  );
}

function RoomDetails({ room, me, partner }: { room: RoomWithMembers; me: RoomMember; partner: RoomMember | null }) {
  return (
    <div className="grid items-start gap-5 px-1 md:grid-cols-[1.4fr_1fr] md:gap-6">
      <div className="flex flex-col gap-4">
        <p className="inline-flex items-center gap-2 font-semibold">
          <Lock className="size-4 text-mint" aria-hidden /> {partner ? "Locked to the two of you" : "One seat is still open"}
        </p>
        <ul className="flex flex-col gap-3" aria-label="People in this room" data-testid="room-members">
          <Person member={me} label={me.role === "host" ? "You · host" : "You"} />
          {partner ? (
            <Person member={partner} label={partner.role === "host" ? "Host" : "Guest"} />
          ) : (
            <li className="flex items-center gap-3">
              <EmptySeat />
              <span className="text-sm text-muted-foreground">Waiting for your person</span>
            </li>
          )}
        </ul>
        {!partner && me.role === "host" && (
          <div className="flex flex-col gap-2 items-start rounded-2xl bg-ink-3 p-4">
            <p className="text-sm text-muted-foreground">Lost the link? Issue a new one. The old link stops working.</p>
            <NewInviteButton roomId={room.id} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <E2eeSetting roomId={room.id} enabled={room.e2ee_enabled} isHost={me.role === "host"} />
        <RoomMembershipActions roomId={room.id} slug={room.slug} role={me.role} />
      </div>
    </div>
  );
}

function Person({ member, label }: { member: RoomMember; label: string }) {
  return (
    <li className="flex items-center gap-3">
      <DuoAvatar name={member.displayName} hue={member.avatarHue} />
      <span className="flex flex-col">
        <span className="font-bold">{member.displayName}</span>
        <span className="text-sm text-muted-foreground">{label}</span>
      </span>
    </li>
  );
}

function RoomNotFound() {
  return (
    <MessagePage
      still="waiting"
      title="Room not found"
      titleTestId="room-not-found"
      actions={
        <Button asChild size="lg">
          <Link href="/home">Back to your rooms</Link>
        </Button>
      }
    >
      This room doesn&apos;t exist, or you don&apos;t have access to it.
    </MessagePage>
  );
}
