"use client";

import { memo, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Copy,
  CornerUpLeft,
  Download,
  Pencil,
  Reply,
  SmilePlus,
  Trash2,
} from "lucide-react";
import { haptic } from "@/lib/haptics";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { formatDuration, MAX_MESSAGE_LENGTH } from "@/shared/chat";
import type { AttachmentRow, ReactionRow } from "@/shared/database";
import { summarizeReactions, type ChatMessage } from "../chat-reducer";
import type { Person } from "../chat-provider";
import { prefetchPhoto, saveAttachmentPhoto, saveWithToast } from "../save-photo";
import { MessageContent } from "./message-content";
import { ReactionPicker } from "./reaction-picker";

export type MessageItemProps = {
  message: ChatMessage;
  replyTo: ChatMessage | undefined;
  attachment: AttachmentRow | undefined;
  reactions: ReactionRow[] | undefined;
  saved: boolean;
  sender: Person | undefined;
  myId: string;
  people: Record<string, Person>;
  /** First message in a run from the same sender (shows name + spacing). */
  startsGroup: boolean;
  /** "Sent" / "Delivered" / "Read" for my latest message, else null. */
  status: string | null;
  highlighted: boolean;
  onReply: (id: string) => void;
  onJump: (id: string) => void;
  onOpenImage: (id: string) => void;
  onReact: (id: string, emoji: string) => void;
  onEdit: (id: string, body: string) => Promise<string | null>;
  onDelete: (id: string) => Promise<string | null>;
  onToggleMoment: (id: string) => void;
  onRetry: (id: string) => void;
};

function time(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function replySnippet(m: ChatMessage | undefined): string {
  if (!m) return "Original message";
  if (m.deleted_at) return "Deleted message";
  switch (m.kind) {
    case "text":
      return m.body ?? "";
    case "image":
      return "📷 Photo";
    case "gif":
      return "GIF";
    case "sticker":
      return "Sticker";
    case "file":
      return `📎 ${(m.meta as { file_name?: string }).file_name ?? "File"}`;
    case "voice":
    case "video": {
      const ms = (m.meta as { duration_ms?: number }).duration_ms;
      return `${m.kind === "voice" ? "🎤 Voice message" : "📹 Video message"}${ms ? ` (${formatDuration(ms)})` : ""}`;
    }
  }
}

export const MessageItem = memo(function MessageItem(props: MessageItemProps) {
  const { message: m, myId, sender, startsGroup } = props;
  const mine = m.sender_id === myId;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(m.body ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // A message I just sent (still sending) rises in from the composer; history doesn't animate.
  const [fresh] = useState(() => m.sender_id === myId && m.status !== "sent");
  const [bursts, setBursts] = useState<number[]>([]);
  const burstId = useRef(0);
  const deleted = !!m.deleted_at;
  const media = m.kind === "gif" || m.kind === "sticker" || m.kind === "image";
  const bare = m.kind === "sticker" || m.kind === "video" || ((m.kind === "gif" || m.kind === "image") && !m.body);
  const reactions = summarizeReactions(props.reactions, myId);
  /** Adding a 💗 (not removing one) sends a little burst of hearts up from the message. */
  const react = (emoji: string) => {
    if (emoji === "💗" && !reactions.some((r) => r.emoji === "💗" && r.mine)) {
      const n = ++burstId.current;
      setBursts((b) => [...b.slice(-2), n]);
      setTimeout(() => setBursts((b) => b.filter((x) => x !== n)), 1300);
    }
    props.onReact(m.id, emoji);
  };
  const confirmed = m.status === "sent";
  // Touch screens: actions come up on a long-press (like Messages), not on a tap.
  const [held, setHeld] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemRef = useRef<HTMLLIElement>(null);
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };
  // Touch gestures on the bubble: hold for actions, or swipe right to reply (like Messages).
  const SWIPE_REPLY = 56;
  const gesture = useRef<{ x: number; y: number; mode: "none" | "swipe" | "scroll"; armed: boolean } | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const onPressStart = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch" || deleted || editing || !confirmed) return;
    cancelPress();
    gesture.current = { x: e.clientX, y: e.clientY, mode: "none", armed: false };
    pressTimer.current = setTimeout(() => {
      setHeld(true);
      haptic("medium");
    }, 450);
  };
  const onPressMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (e.pointerType !== "touch" || !g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (g.mode === "none") {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5 && dx > 0) g.mode = "swipe";
      else if (Math.abs(dy) > 8 || Math.abs(dx) > 8) g.mode = "scroll";
      if (g.mode !== "none") cancelPress();
    }
    if (g.mode !== "swipe") return;
    const x = Math.min(80, Math.max(0, dx * 0.7));
    setSwipeX(x);
    if (x >= SWIPE_REPLY && !g.armed) {
      g.armed = true;
      haptic("light");
    } else if (x < SWIPE_REPLY) g.armed = false;
  };
  const onPressEnd = () => {
    cancelPress();
    const g = gesture.current;
    gesture.current = null;
    if (g?.mode === "swipe" && g.armed) props.onReply(m.id);
    setSwipeX(0);
  };
  // Trackpad: a two-finger swipe to the right replies too. Wheel events have no "end", so the gesture
  // is over once they stop for a moment; it replies once per swipe, as soon as it passes the threshold.
  const wheel = useRef<{ x: number; fired: boolean; idle: ReturnType<typeof setTimeout> | null }>({
    x: 0,
    fired: false,
    idle: null,
  });
  const onWheel = (e: React.WheelEvent) => {
    if (deleted || editing || !confirmed || e.ctrlKey) return;
    const w = wheel.current;
    if (w.x === 0 && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // a vertical scroll, not a swipe
    if (w.idle) clearTimeout(w.idle);
    w.idle = setTimeout(() => {
      wheel.current = { x: 0, fired: false, idle: null };
      setSwipeX(0);
    }, 140);
    if (w.fired) return; // let the swipe's momentum run out without replying again
    w.x = Math.min(80, Math.max(0, w.x - e.deltaX * 0.5));
    setSwipeX(w.x);
    if (w.x >= SWIPE_REPLY) {
      w.fired = true;
      props.onReply(m.id);
      setSwipeX(0);
    }
  };
  useEffect(() => () => clearTimeout(wheel.current.idle ?? undefined), []);

  const photo = m.kind === "image" ? props.attachment : undefined;
  // A long-press shows Save; fetch the photo now so the share sheet can open on the tap (see save-photo.ts).
  useEffect(() => {
    if (held && photo) prefetchPhoto(photo.storage_path, photo.file_name, photo.mime_type).catch(() => {});
  }, [held, photo]);

  useEffect(() => {
    if (!held) return;
    const close = (e: PointerEvent) => {
      if (!itemRef.current?.querySelector('[role="toolbar"]')?.contains(e.target as Node)) setHeld(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [held]);
  useEffect(() => cancelPress, []);

  async function saveEdit() {
    if (draft.trim() === (m.body ?? "").trim()) return setEditing(false);
    const err = await props.onEdit(m.id, draft);
    if (err) toast.error(err);
    else setEditing(false);
  }

  return (
    <li
      ref={itemRef}
      id={`msg-${m.id}`}
      data-testid="chat-message"
      data-mine={mine ? "" : undefined}
      data-status={m.status}
      data-held={held ? "" : undefined}
      className={cn(
        "group/msg relative flex flex-col px-3 transition-colors duration-700",
        mine ? "items-end" : "items-start",
        startsGroup ? "mt-3" : "mt-0.5",
        props.highlighted && "bg-coral/10",
        fresh && "motion-safe:animate-[duo-bubble-in_.42s_cubic-bezier(.2,.9,.3,1.2)_both]",
      )}
    >
      {bursts.map((b) => (
        <span
          key={b}
          className="pointer-events-none absolute bottom-2 z-20 motion-reduce:hidden"
          style={{ [mine ? "right" : "left"]: "2.5rem" }}
          aria-hidden
        >
          {Array.from({ length: 8 }, (_, i) => (
            <span
              key={i}
              className="absolute animate-[duo-heart_1.2s_ease-out_forwards] text-lg"
              style={
                {
                  "--dx": `${Math.cos((i / 8) * Math.PI * 2) * 46}px`,
                  "--dy": `${Math.sin((i / 8) * Math.PI * 2) * 34 - 30}px`,
                  animationDelay: `${i * 25}ms`,
                } as React.CSSProperties
              }
            >
              💗
            </span>
          ))}
        </span>
      ))}
      {startsGroup && !mine && (
        <span className="mb-1 ml-1 text-xs font-semibold text-muted-foreground">{sender?.name ?? "Someone"}</span>
      )}

      {swipeX > 0 && (
        <span
          aria-hidden
          className="absolute top-1/2 left-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-ink-3 text-coral"
          style={{
            opacity: Math.min(1, swipeX / SWIPE_REPLY),
            transform: `translateY(-50%) scale(${0.6 + 0.4 * Math.min(1, swipeX / SWIPE_REPLY)})`,
          }}
        >
          <Reply className="size-4" />
        </span>
      )}
      <div
        className={cn(
          "relative flex max-w-[85%] items-end gap-1",
          mine && "flex-row-reverse",
          swipeX === 0 && "transition-transform duration-200",
        )}
        style={swipeX ? { transform: `translateX(${swipeX}px)` } : undefined}
      >
        <div
          tabIndex={0}
          aria-label={`${mine ? "You" : (sender?.name ?? "Someone")}: ${replySnippet(m)}`}
          onPointerDown={onPressStart}
          onPointerUp={onPressEnd}
          onPointerCancel={onPressEnd}
          onPointerMove={onPressMove}
          onWheel={onWheel}
          onContextMenu={(e) => {
            // The long-press is ours on touch screens; no system menu on top of it.
            if (window.matchMedia("(hover: none)").matches) e.preventDefault();
          }}
          className={cn(
            "relative min-w-0 rounded-3xl outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring",
            // pan-y: vertical scrolling stays the browser's, a sideways drag is ours (swipe to reply).
            "[@media(hover:none)]:touch-pan-y [@media(hover:none)]:[-webkit-touch-callout:none] [@media(hover:none)]:select-none",
            held && "scale-[1.03]",
            !bare && "px-3.5 py-2",
            !bare && !deleted && "bubble",
            !bare && (mine ? "rounded-br-lg bg-coral" : "rounded-bl-lg bg-them"),
            deleted && "bg-transparent px-1 py-0",
            m.status === "failed" && "ring-1 ring-destructive/60",
          )}
        >
          {m.reply_to && !deleted && (
            <button
              type="button"
              onClick={() => props.onJump(m.reply_to!)}
              className={cn(
                "mb-1.5 flex w-full max-w-64 flex-col rounded-xl border-l-3 border-violet bg-foreground/10 px-2.5 py-1 text-left text-xs",
                bare && "mb-1",
              )}
              data-testid="reply-quote"
            >
              <span className="font-semibold text-violet">
                {props.replyTo ? (props.people[props.replyTo.sender_id]?.name ?? "Someone") : "Reply"}
              </span>
              <span className="truncate text-muted-foreground">{replySnippet(props.replyTo)}</span>
            </button>
          )}

          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void saveEdit();
              }}
              className="flex w-72 max-w-full flex-col gap-1.5"
            >
              <textarea
                autoFocus
                value={draft}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void saveEdit();
                  }
                }}
                aria-label="Edit message"
                rows={Math.min(6, draft.split("\n").length + 1)}
                className="w-full resize-none rounded-xl bg-ink-1/80 px-2.5 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <span className="flex justify-end gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-ink-3"
                >
                  Cancel <kbd className="opacity-60">esc</kbd>
                </button>
                <button type="submit" className="rounded-lg bg-primary px-2 py-1 font-semibold text-primary-foreground">
                  Save <kbd className="opacity-60">↵</kbd>
                </button>
              </span>
            </form>
          ) : (
            <MessageContent message={m} attachment={props.attachment} onOpenImage={props.onOpenImage} />
          )}

          {m.body && m.kind !== "text" && !deleted && <p className="mt-1.5 px-1 text-sm whitespace-pre-wrap">{m.body}</p>}
        </div>

        {/* Hover / focus actions */}
        {!deleted && !editing && confirmed && (
          <div
            className={cn(
              "absolute -top-7 z-10 flex items-center gap-0.5 paper rounded-full bg-paper p-1 opacity-0 shadow-lg shadow-ink-0/40 transition-opacity group-focus-within/msg:opacity-100 group-hover/msg:opacity-100",
              // Touch: only after a long-press, a little higher so the finger doesn't cover it.
              "[@media(hover:none)]:-top-12 [@media(hover:none)]:rounded-full",
              mine ? "right-2" : "left-2",
              (pickerOpen || confirmDelete) && "opacity-100",
              held || pickerOpen || confirmDelete
                ? "[@media(hover:none)]:!opacity-100"
                : "[@media(hover:none)]:pointer-events-none [@media(hover:none)]:!opacity-0",
            )}
            role="toolbar"
            aria-label="Message actions"
          >
            <Action
              label="Reply"
              onClick={() => {
                setHeld(false);
                props.onReply(m.id);
              }}
            >
              <CornerUpLeft />
            </Action>
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger
                    className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-ink-3 hover:text-foreground"
                    aria-label="React"
                  >
                    <SmilePlus className="size-4" />
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>React</TooltipContent>
              </Tooltip>
              <PopoverContent className="w-auto rounded-2xl p-2" side="top">
                <ReactionPicker selected={reactions.filter((r) => r.mine).map((r) => r.emoji)} onPick={react} />
              </PopoverContent>
            </Popover>
            {m.kind === "text" && (
              <Action
                label="Copy"
                onClick={() =>
                  void navigator.clipboard.writeText(m.body ?? "").then(
                    () => toast.success("Copied"),
                    () => toast.error("Couldn't copy"),
                  )
                }
              >
                <Copy />
              </Action>
            )}
            {media && (
              <Action label={props.saved ? "Remove from Moments" : "Save to Moments"} onClick={() => props.onToggleMoment(m.id)}>
                {props.saved ? <BookmarkCheck className="text-sun" /> : <Bookmark />}
              </Action>
            )}
            {photo && (
              <Action
                label="Save photo"
                onClick={() => {
                  setHeld(false);
                  void saveWithToast(() => saveAttachmentPhoto(photo.storage_path, photo.file_name, photo.mime_type));
                }}
              >
                <Download />
              </Action>
            )}
            {mine && m.kind === "text" && (
              <Action
                label="Edit"
                onClick={() => {
                  setDraft(m.body ?? "");
                  setEditing(true);
                }}
              >
                <Pencil />
              </Action>
            )}
            {mine &&
              (confirmDelete ? (
                <button
                  type="button"
                  onClick={async () => {
                    const err = await props.onDelete(m.id);
                    if (err) toast.error(err);
                    setConfirmDelete(false);
                  }}
                  onBlur={() => setConfirmDelete(false)}
                  autoFocus
                  className="rounded-lg bg-danger px-2 py-1 text-xs font-bold text-danger-foreground"
                >
                  Delete?
                </button>
              ) : (
                <Action label="Delete" onClick={() => setConfirmDelete(true)}>
                  <Trash2 />
                </Action>
              ))}
          </div>
        )}
      </div>

      {reactions.length > 0 && !deleted && (
        <ul className={cn("mt-1 flex flex-wrap gap-1", mine ? "justify-end" : "justify-start")} aria-label="Reactions">
          {reactions.map((r) => (
            <li key={r.emoji}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => react(r.emoji)}
                    aria-pressed={r.mine}
                    aria-label={`${r.emoji} ${r.count}, ${r.mine ? "remove your reaction" : "add yours"}`}
                    data-testid="reaction-chip"
                    className={cn(
                      "flex items-center gap-1 rounded-full border px-2 py-0.5 text-sm transition-colors",
                      r.mine ? "border-butter bg-butter/20" : "border-transparent bg-ink-3 hover:bg-ink-4",
                    )}
                  >
                    <span key={r.count} className="motion-safe:animate-[duo-chip-pop_.35s_ease-out]">
                      {r.emoji}
                    </span>
                    <span className="text-xs font-semibold tabular-nums">{r.count}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {r.userIds.map((id) => (id === myId ? "You" : (props.people[id]?.name ?? "Someone"))).join(", ")}
                </TooltipContent>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}

      <span
        className={cn(
          "mt-0.5 flex items-center gap-1.5 px-1 text-xs text-muted-foreground",
          !(props.status || m.status !== "sent") && "sr-only group-hover/msg:not-sr-only",
        )}
      >
        {m.status === "failed" ? (
          <button
            type="button"
            onClick={() => props.onRetry(m.id)}
            className="flex items-center gap-1 font-semibold text-destructive"
            data-testid="retry"
          >
            <AlertCircle className="size-3.5" /> {m.error ?? "Not sent"} · Retry
          </button>
        ) : (
          <>
            <time dateTime={m.created_at}>{time(m.created_at)}</time>
            {m.edited_at && !deleted && <span data-testid="edited">· edited</span>}
            {m.status === "sending" && <span>· Sending…</span>}
            {props.status && (
              <span data-testid="receipt" className={props.status === "Read" ? "font-semibold text-foreground" : undefined}>
                · {props.status}
              </span>
            )}
          </>
        )}
      </span>
    </li>
  );
});

function Action({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-ink-3 hover:text-foreground [&_svg]:size-4 [@media(hover:none)]:size-10 [@media(hover:none)]:[&_svg]:size-5"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
