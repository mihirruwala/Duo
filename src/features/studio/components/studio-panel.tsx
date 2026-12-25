"use client";

/* eslint-disable @next/next/no-img-element -- local static thumbnails */
import { useEffect, useRef, useState } from "react";
import type { LocalVideoTrack } from "livekit-client";
import { Ban, ImagePlus, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { BACKGROUNDS, DEFAULT_STUDIO, EFFECTS, FACE_FILTERS, type FaceFilterId, type StudioConfig } from "@/shared/studio";
import { DuoAvatar } from "@/components/duo/avatar";
import { SPRITE_SVGS } from "../sprites";
import type { StudioStats } from "../studio-processor";
import {
  getCustomBackground,
  setCustomBackground,
  setStudioConfig,
  studioSupported,
  useCustomBackgroundRevision,
  useStudioConfig,
} from "../studio-store";

type Tab = "duo" | "animals" | "funny" | "cartoon" | "backgrounds" | "effects";
const TABS: { id: Tab; label: string }[] = [
  { id: "duo", label: "From our room" },
  { id: "animals", label: "Animals" },
  { id: "funny", label: "Funny" },
  { id: "cartoon", label: "Cartoon" },
  { id: "backgrounds", label: "Backgrounds" },
  { id: "effects", label: "Live effects" },
];

const FACE_EMOJI: Partial<Record<FaceFilterId, string>> = {
  dog: "🐶",
  cat: "🐱",
  elephant: "🐘",
  sunglasses: "🕶️",
  "big-glasses": "👀",
  crown: "👑",
  hearts: "💕",
  confetti: "🎉",
};
const EFFECT_SWATCH: Record<string, string> = {
  bw: "linear-gradient(135deg,#eee,#333)",
  vintage: "linear-gradient(135deg,#e9c99a,#7a5230)",
  vhs: "repeating-linear-gradient(0deg,#3b2a6b 0 3px,#6b3b8b 3px 6px)",
  retro: "linear-gradient(135deg,#7fe0c0,#2f5d50)",
  pixelate: "conic-gradient(#ea5a3d 0 25%,#9dc0e6 0 50%,#6a9a5c 0 75%,#ffc659 0)",
  night: "radial-gradient(circle,#4cff6a,#0b3a12)",
  invert: "linear-gradient(135deg,#1aa3c8,#ff9ec7)",
  tomato: "radial-gradient(circle at 50% 50%,#ea5a3d 34%,#fff6ea 38%) 0 0/9px 9px",
  blue: "radial-gradient(circle at 50% 50%,#5f8fc7 34%,#fff6ea 38%) 0 0/9px 9px",
  snow: "radial-gradient(circle at 25% 30%,#fff 2px,transparent 3px) 0 0/19px 17px,radial-gradient(circle at 70% 75%,#fff 3px,transparent 4px) 0 0/29px 31px,#7f9fc4",
  monsoon: "repeating-linear-gradient(100deg,#c9dcf0 0 1.5px,transparent 1.5px 9px),#4d6a7d",
};

export function StudioPanel({
  open,
  onOpenChange,
  track,
  stats,
  seated = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** The (processed) local camera, for the live preview. */
  track: LocalVideoTrack | null | undefined;
  stats: StudioStats | null;
  /** On the shared sofa the picture is already the way both of you see it. */
  seated?: boolean;
}) {
  const config = useStudioConfig();
  const [tab, setTab] = useState<Tab>("duo");
  const [lastFace, setLastFace] = useState<FaceFilterId>("sunglasses");
  const fileRef = useRef<HTMLInputElement>(null);
  const supported = studioSupported();
  const set = (patch: Partial<StudioConfig>) => setStudioConfig({ ...config, ...patch });
  const faceOn = config.face !== "none";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[66] flex max-h-[92dvh] flex-col gap-4 overflow-hidden sm:max-w-2xl" data-testid="studio-panel">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-6 text-sun" /> DUO Studio
          </DialogTitle>
          <DialogDescription>
            Your person sees exactly this, live. Effects run on your device; nothing is uploaded.
          </DialogDescription>
        </DialogHeader>

        {!supported ? (
          <p className="rounded-2xl bg-sun/12 p-4 text-sm text-sun">
            Effects need a recent desktop Chrome or Edge (they use your GPU through insertable media streams). Your call still
            works normally.
          </p>
        ) : (
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">
            <StudioPreview track={track} stats={stats} seated={seated} />
            {seated && (
              <p className="text-sm text-muted-foreground">
                You&rsquo;re on the sofa. Your own background comes back when you get up.
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <ToggleRow
                label="Background blur"
                checked={config.background.kind === "blur"}
                onChange={(on) => set({ background: on ? { kind: "blur", strength: 0.6 } : { kind: "none" } })}
              />
              <ToggleRow label="VHS" checked={config.effect === "vhs"} onChange={(on) => set({ effect: on ? "vhs" : "none" })} />
              <ToggleRow
                label="Face tracking"
                checked={faceOn}
                onChange={(on) => {
                  if (!on && faceOn) setLastFace(config.face as FaceFilterId);
                  set({ face: on ? lastFace : "none" });
                }}
              />
            </div>
            {config.background.kind === "blur" && (
              <label className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 text-muted-foreground">Blur strength</span>
                <Slider
                  min={20}
                  max={100}
                  step={5}
                  value={[Math.round(config.background.strength * 100)]}
                  onValueChange={([v]) => set({ background: { kind: "blur", strength: (v ?? 60) / 100 } })}
                  aria-label="Blur strength"
                />
              </label>
            )}

            <div role="tablist" aria-label="Studio categories" className="flex flex-wrap gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors",
                    tab === t.id ? "bg-ink-3 text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="tabpanel">
              {(tab === "duo" || tab === "animals" || tab === "funny" || tab === "cartoon") && (
                <>
                  <Option label="None" selected={config.face === "none"} onClick={() => set({ face: "none" })}>
                    <Ban className="size-6 text-muted-foreground" />
                  </Option>
                  {FACE_FILTERS.filter((f) => f.category === tab).map((f) => (
                    <Option key={f.id} label={f.label} selected={config.face === f.id} onClick={() => set({ face: f.id })}>
                      {FACE_EMOJI[f.id] ? <span className="text-3xl">{FACE_EMOJI[f.id]}</span> : <PropArt id={f.id} />}
                    </Option>
                  ))}
                </>
              )}
              {tab === "backgrounds" && (
                <>
                  <Option
                    label="None"
                    selected={config.background.kind === "none"}
                    onClick={() => set({ background: { kind: "none" } })}
                  >
                    <Ban className="size-6 text-muted-foreground" />
                  </Option>
                  <Option
                    label="Blur"
                    selected={config.background.kind === "blur"}
                    onClick={() => set({ background: { kind: "blur", strength: 0.6 } })}
                  >
                    <span className="size-full rounded-lg bg-[radial-gradient(circle,#eac6c4,#6b2436)] blur-[2px]" />
                  </Option>
                  {BACKGROUNDS.map((b) => (
                    <Option
                      key={b.id}
                      label={b.label}
                      selected={config.background.kind === "image" && config.background.id === b.id}
                      onClick={() => set({ background: { kind: "image", id: b.id } })}
                    >
                      <img src={`/backgrounds/${b.id}.svg`} alt="" className="size-full rounded-lg object-cover" />
                    </Option>
                  ))}
                  <CustomBackgroundOption
                    selected={config.background.kind === "image" && config.background.id === "custom"}
                    onPick={() => fileRef.current?.click()}
                  />
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    data-testid="custom-background-input"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      const err = await setCustomBackground(file);
                      if (err) toast.error(err);
                    }}
                  />
                </>
              )}
              {tab === "effects" && (
                <>
                  <Option label="None" selected={config.effect === "none"} onClick={() => set({ effect: "none" })}>
                    <Ban className="size-6 text-muted-foreground" />
                  </Option>
                  {EFFECTS.map((fx) => (
                    <Option
                      key={fx.id}
                      label={fx.label}
                      selected={config.effect === fx.id}
                      onClick={() => set({ effect: fx.id })}
                    >
                      <span className="size-full rounded-lg" style={{ background: EFFECT_SWATCH[fx.id] }} />
                    </Option>
                  ))}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStudioConfig(DEFAULT_STUDIO)}
              className="flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-ink-3 hover:text-foreground"
            >
              <RotateCcw className="size-4" /> Turn everything off
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The prop itself, so you can see what you're picking. */
function PropArt({ id }: { id: FaceFilterId }) {
  if (id === "cushion") return <DuoAvatar name="" hue={35} size="md" face className="size-14" />;
  return (
    <img
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(SPRITE_SVGS[id] ?? "")}`}
      alt=""
      className="h-14 w-auto max-w-full object-contain"
    />
  );
}

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-2xl bg-ink-1 px-3 py-2.5 text-sm font-semibold">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </label>
  );
}

function Option({
  label,
  selected,
  onClick,
  children,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      data-testid={`studio-option-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-xs font-semibold transition-colors",
        selected
          ? "border-inkwell bg-primary/30 text-foreground"
          : "border-transparent bg-ink-1 text-muted-foreground hover:bg-ink-3 hover:text-foreground",
      )}
    >
      <span className="grid aspect-video w-full place-items-center overflow-hidden rounded-lg bg-ink-2">{children}</span>
      {label}
    </button>
  );
}

function CustomBackgroundOption({ selected, onPick }: { selected: boolean; onPick: () => void }) {
  const revision = useCustomBackgroundRevision();
  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => {
    const bmp = getCustomBackground().bitmap;
    if (!bmp) return;
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    c.getContext("2d")!.drawImage(bmp, 0, 0, 160, 90);
    const url = c.toDataURL("image/jpeg", 0.7);
    const t = setTimeout(() => setThumb(url), 0);
    return () => clearTimeout(t);
  }, [revision]);
  return (
    <Option label="Your image" selected={selected} onClick={onPick}>
      {thumb ? (
        <img src={thumb} alt="" className="size-full object-cover" />
      ) : (
        <ImagePlus className="size-6 text-muted-foreground" />
      )}
    </Option>
  );
}

function StudioPreview({
  track,
  stats,
  seated,
}: {
  track: LocalVideoTrack | null | undefined;
  stats: StudioStats | null;
  seated: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !track) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-ink-0">
      {track ? (
        <video
          ref={ref}
          muted
          playsInline
          autoPlay
          className={cn("h-full w-full object-cover", !seated && "-scale-x-100")}
          data-testid="studio-preview"
        />
      ) : (
        <p className="grid h-full place-items-center text-sm text-muted-foreground">Turn your camera on to preview effects.</p>
      )}
      <PerfBadge stats={stats} />
    </div>
  );
}

/** Performance read-out: always in development, or with ?debug=1. */
export function PerfBadge({ stats, className }: { stats: StudioStats | null; className?: string }) {
  const [show] = useState(
    () =>
      process.env.NODE_ENV === "development" ||
      (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug")),
  );
  if (!show || !stats) return null;
  return (
    <span
      className={cn("absolute top-2 left-2 rounded-lg bg-night-2 px-2 py-1 font-mono text-xs text-paper", className)}
      data-testid="studio-perf"
      data-fps={stats.fps}
      data-ms={stats.ms}
    >
      {stats.fps} fps · {stats.ms} ms · seg {stats.segMs} ({stats.delegate.segmenter}) · face {stats.faceMs} (
      {stats.delegate.face}) · L{stats.level}
    </span>
  );
}
