"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/shared/errors";
import { ACCENTS, DEFAULT_LOOK, WALLPAPERS, wallpaperFor, type RoomLook } from "@/shared/room-look";
import { cn } from "@/lib/utils";
import { useChat } from "./chat-provider";

/** The room's look, loaded once, kept live from the room channel, and saved for both people. */
export function useRoomLook(roomId: string) {
  const { onRoomChange, connected } = useChat();
  const [look, setLookState] = useState<RoomLook>(DEFAULT_LOOK);
  const current = useRef(look);
  useEffect(() => {
    current.current = look;
  }, [look]);

  useEffect(() => {
    if (!connected) return;
    let live = true;
    void getBrowserClient()
      .from("room_looks")
      .select("wallpaper, accent")
      .eq("room_id", roomId)
      .maybeSingle()
      .then(({ data }) => {
        if (live && data) setLookState({ wallpaper: data.wallpaper, accent: data.accent });
      });
    return () => {
      live = false;
    };
  }, [connected, roomId]);

  useEffect(
    () =>
      onRoomChange((table, _op, record) => {
        if (table === "room_looks" && record) {
          setLookState({ wallpaper: String(record.wallpaper), accent: String(record.accent) });
        }
      }),
    [onRoomChange],
  );

  const setLook = useCallback(
    async (next: RoomLook) => {
      const before = current.current;
      setLookState(next);
      const { error } = await getBrowserClient()
        .from("room_looks")
        .upsert({ room_id: roomId, wallpaper: next.wallpaper, accent: next.accent }, { onConflict: "room_id" });
      if (error) {
        setLookState(before);
        return friendlyError(error);
      }
      return null;
    },
    [roomId],
  );

  return { look, setLook };
}

/** Pick a wallpaper and an accent. Both people see the change straight away. */
export function RoomLookPicker({ look, onChange }: { look: RoomLook; onChange: (next: RoomLook) => void }) {
  return (
    <div className="flex flex-col gap-4" data-testid="room-look-picker">
      <div>
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Wallpaper</p>
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Wallpaper">
          {WALLPAPERS.map((w) => {
            const on = wallpaperFor(look.wallpaper).id === w.id;
            return (
              <button
                key={w.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ ...look, wallpaper: w.id })}
                className="flex flex-col items-center gap-1 text-xs"
              >
                <span
                  className={cn(
                    "relative h-14 w-full rounded-xl border-2 bg-ink-1",
                    on ? "border-coral" : "border-border hover:border-ink-4",
                  )}
                  style={{ backgroundImage: w.image, backgroundSize: w.size ?? "cover" }}
                >
                  {on && <Check className="absolute right-1 bottom-1 size-3.5 text-coral" aria-hidden />}
                </span>
                <span className={on ? "font-semibold text-foreground" : "text-muted-foreground"}>{w.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Accent</p>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Accent colour">
          {ACCENTS.map((a) => {
            const on = (look.accent || "coral") === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={a.label}
                title={a.label}
                onClick={() => onChange({ ...look, accent: a.id })}
                className={cn(
                  "grid size-9 place-items-center rounded-full ring-offset-2 ring-offset-popover transition-transform hover:scale-110",
                  on && "ring-2 ring-foreground",
                )}
                style={{ background: a.main }}
              >
                {on && <Check className="size-4 text-ink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">You both see the same look in this room.</p>
    </div>
  );
}
