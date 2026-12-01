"use client";

import { EmojiPicker as Picker } from "frimousse";
import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Emoji data is served from DUO itself (public/emoji), never a third-party CDN. */
const EMOJI_DATA_URL = "/emoji";

/** Searchable emoji picker for the composer. Stays open so you can add a few in a row. */
export function EmojiPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const searchRef = useRef<HTMLInputElement>(null);
  // Type to search straight away with a keyboard; on phones focusing would raise the keyboard over the grid.
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) searchRef.current?.focus();
  }, []);
  return (
    <Picker.Root
      className="isolate flex h-[22rem] w-[19rem] flex-col"
      emojibaseUrl={EMOJI_DATA_URL}
      columns={8}
      onEmojiSelect={({ emoji }) => onPick(emoji)}
      data-testid="emoji-picker"
    >
      <div className="flex items-center gap-1.5 pb-2">
        <Picker.Search
          aria-label="Search emoji"
          placeholder="Search emoji"
          ref={searchRef}
          className="h-9 min-w-0 flex-1 rounded-xl border border-input bg-ink-1/70 px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <Picker.SkinToneSelector
          aria-label="Skin tone"
          className="grid size-9 shrink-0 place-items-center rounded-xl text-lg hover:bg-ink-3"
        />
      </div>
      <Picker.Viewport className="relative flex-1 outline-none">
        <Picker.Loading className="absolute inset-0 grid place-items-center">
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Loading emoji" />
        </Picker.Loading>
        <Picker.Empty className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">
          No emoji found.
        </Picker.Empty>
        <Picker.List
          className="pb-1 select-none"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div
                {...props}
                className="bg-popover px-1 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase"
              >
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div {...props} className="flex">
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                aria-label={emoji.label}
                className={cn("grid size-9 place-items-center rounded-lg text-[1.35rem]", emoji.isActive && "bg-ink-3")}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </Picker.Viewport>
    </Picker.Root>
  );
}
