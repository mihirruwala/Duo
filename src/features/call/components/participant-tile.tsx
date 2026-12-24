"use client";

import {
  isTrackReference,
  useConnectionQualityIndicator,
  useIsMuted,
  useIsSpeaking,
  VideoTrack,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { ConnectionQuality, Track, type Participant } from "livekit-client";
import { Maximize2, MicOff, Pin, PinOff, Signal, SignalLow, SignalMedium, WifiOff } from "lucide-react";
import { DuoAvatar } from "@/components/duo/avatar";
import { cn } from "@/lib/utils";
import { parseParticipantHue } from "@/shared/call";
import { sofaArt, type Sky, type SofaSide } from "@/shared/studio";

export type SofaSeat = { side: SofaSide; seated: boolean; sky: Sky };

/** A person's camera tile: video or avatar, name, mic state, speaking ring, connection quality. */
export function ParticipantTile({
  trackRef,
  variant = "stage",
  className,
  style,
  slot,
  pinned,
  onTogglePin,
  onActivate,
  sofa,
  asIs,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  variant?: "stage" | "thumb";
  className?: string;
  style?: React.CSSProperties;
  /** Where the tile sits in the call layout (for tests and styling). */
  slot?: string;
  /** This tile is pinned to the big spot. */
  pinned?: boolean;
  /** Pin/unpin this person (double-click the tile does the same). */
  onTogglePin?: () => void;
  /** Set on small tiles: clicking swaps this one into the big spot. */
  onActivate?: (e: React.MouseEvent) => void;
  /** Sitting together: which half of the sofa this tile is, and whether their video already shows them on it. */
  sofa?: SofaSeat | null;
  /** My own video is already the right way round (on the sofa both people see the same picture). */
  asIs?: boolean;
}) {
  const participant = trackRef.participant;
  const isLocal = participant.isLocal;
  const speaking = useIsSpeaking(participant);
  const camMuted = useIsMuted(trackRef);
  const micMuted = useIsMuted({
    participant,
    source: Track.Source.Microphone,
    publication: participant.getTrackPublication(Track.Source.Microphone),
  });
  const hasVideo = isTrackReference(trackRef) && !camMuted && !!trackRef.publication.track;
  const name = participant.name || "Someone";
  const micPub = participant.getTrackPublication(Track.Source.Microphone);

  const who = isLocal ? "yourself" : name;

  return (
    <div
      data-testid={isLocal ? "tile-local" : "tile-remote"}
      data-slot={slot}
      data-sofa={sofa ? (sofa.seated ? "seated" : "framed") : undefined}
      data-side={sofa?.side}
      data-pinned={pinned ? "" : undefined}
      style={style}
      // On small tiles a click already swaps; double-click toggles the pin on big ones.
      onDoubleClick={onActivate ? undefined : onTogglePin}
      data-speaking={speaking ? "" : undefined}
      data-has-video={hasVideo ? "" : undefined}
      data-audio-subscribed={!isLocal && micPub?.isSubscribed ? "" : undefined}
      className={cn(
        "group/tile relative isolate overflow-hidden bg-ink-0 transition-shadow duration-200",
        !sofa && (variant === "stage" ? "rounded-[1.75rem]" : "rounded-2xl"),
        !sofa && speaking && "ring-4 ring-butter",
        className,
      )}
    >
      {sofa && !(hasVideo && sofa.seated) && (
        // No cut-out: draw the room here, and hang their video on the wall (or sit their cushion on the sofa).
        // eslint-disable-next-line @next/next/no-img-element -- one small static file, shown at tile size
        <img src={sofaArt(sofa.side, sofa.sky)} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      {hasVideo ? (
        <VideoTrack
          trackRef={trackRef}
          className={cn(
            "object-cover",
            sofa && !sofa.seated
              ? "absolute top-[7%] left-1/2 h-[56%] w-[76%] -translate-x-1/2 rounded-lg border-[length:clamp(4px,1cqw,10px)] border-[#6b3a26] bg-ink-0"
              : "h-full w-full",
            isLocal && !asIs && "-scale-x-100",
          )}
        />
      ) : sofa ? (
        <span className={cn("absolute bottom-[13%]", sofa.side === "left" ? "right-[9%]" : "left-[9%]")}>
          <DuoAvatar
            name={name}
            hue={parseParticipantHue(participant.metadata)}
            size="xl"
            face
            className="size-32 max-sm:size-14"
          />
        </span>
      ) : (
        <div
          className="grid h-full w-full place-items-center"
          style={{
            // Camera off: a wall in their colour, and their cushion looking back at you.
            background: `oklch(0.46 0.095 ${parseParticipantHue(participant.metadata)})`,
          }}
        >
          <DuoAvatar
            name={name}
            hue={parseParticipantHue(participant.metadata)}
            size={variant === "stage" ? "xl" : "md"}
            face
            className={variant === "stage" ? "size-36 max-sm:size-28" : "size-14"}
          />
        </div>
      )}

      {onActivate && (
        <button
          type="button"
          onClick={onActivate}
          aria-label={`Make ${who} big`}
          data-testid="tile-activate"
          className="absolute inset-0 z-[1] grid place-items-center bg-black/0 text-white opacity-0 transition hover:bg-black/30 hover:opacity-100 focus-visible:bg-black/30 focus-visible:opacity-100"
        >
          <Maximize2 className="size-5" aria-hidden />
        </button>
      )}

      {onTogglePin && (
        <button
          type="button"
          onClick={onTogglePin}
          onDoubleClick={(e) => e.stopPropagation()}
          aria-label={pinned ? `Unpin ${who}` : `Pin ${who}`}
          aria-pressed={pinned}
          data-testid="tile-pin"
          title={pinned ? "Unpin (or double-click the video)" : "Pin to the big spot (or double-click the video)"}
          className={cn(
            // Phones: no pin buttons; tapping the small video swaps it into the big spot.
            "absolute top-2 right-2 z-[2] grid place-items-center rounded-full bg-night-2 text-paper transition hover:bg-night-3 focus-visible:opacity-100 max-sm:hidden",
            variant === "stage" ? "size-9" : "size-7",
            pinned
              ? "text-butter opacity-100"
              : "opacity-0 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 [@media(hover:none)]:opacity-100",
          )}
        >
          {pinned ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />}
        </button>
      )}

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex items-center gap-2",
          // Phones: the controls float over the bottom of a full-screen stage; keep the name above them.
          sofa ? "p-4 max-sm:p-2" : variant === "stage" ? "p-4 max-sm:pb-[calc(env(safe-area-inset-bottom)+6.25rem)]" : "p-2",
        )}
      >
        <span
          className={cn(
            "flex min-w-0 items-center gap-1.5 rounded-full bg-night-2 font-semibold text-paper",
            sofa && speaking && "ring-3 ring-butter",
            variant === "stage" ? "px-3.5 py-1.5 text-sm" : "px-2 py-0.5 text-xs",
          )}
        >
          {micMuted && <MicOff className="size-3.5 shrink-0 text-danger" aria-label="Microphone off" />}
          <span className="truncate">{isLocal ? `${name} (you)` : name}</span>
        </span>
        {!isLocal && <QualityBadge participant={participant} />}
      </div>
    </div>
  );
}

function QualityBadge({ participant }: { participant: Participant }) {
  const { quality } = useConnectionQualityIndicator({ participant });
  const map = {
    [ConnectionQuality.Excellent]: { Icon: Signal, label: "Excellent connection", tone: "text-mint" },
    [ConnectionQuality.Good]: { Icon: SignalMedium, label: "Good connection", tone: "text-mint" },
    [ConnectionQuality.Poor]: { Icon: SignalLow, label: "Poor connection", tone: "text-sun" },
    [ConnectionQuality.Lost]: { Icon: WifiOff, label: "Connection lost", tone: "text-danger" },
    [ConnectionQuality.Unknown]: null,
  } as const;
  const entry = map[quality];
  if (!entry) return null;
  const { Icon, label, tone } = entry;
  return (
    <span className={cn("ml-auto grid size-7 place-items-center rounded-full bg-night-2", tone)} title={label}>
      <Icon className="size-4" aria-label={label} />
    </span>
  );
}
