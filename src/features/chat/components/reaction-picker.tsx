"use client";

import { MORE_REACTIONS, QUICK_REACTIONS } from "@/shared/chat";
import { cn } from "@/lib/utils";

/**
 * Stays open after a pick so you can add several reactions to one message.
 * Emojis you've already used are highlighted; tapping one again removes it.
 */
export function ReactionPicker({ onPick, selected = [] }: { onPick: (emoji: string) => void; selected?: string[] }) {
  const on = (e: string) => selected.includes(e);
  return (
    <div className="flex w-72 flex-col gap-2" role="group" aria-label="Pick reactions">
      <div className="flex justify-between">
        {QUICK_REACTIONS.map((e) => (
          <EmojiButton key={e} emoji={e} onPick={onPick} selected={on(e)} large />
        ))}
      </div>
      <div className="grid grid-cols-8 gap-0.5 border-t border-border pt-2">
        {MORE_REACTIONS.map((e) => (
          <EmojiButton key={e} emoji={e} onPick={onPick} selected={on(e)} />
        ))}
      </div>
      <p className="px-1 text-center text-xs text-muted-foreground">Pick as many as you like. Tap again to remove.</p>
    </div>
  );
}

function EmojiButton({
  emoji,
  onPick,
  selected,
  large,
}: {
  emoji: string;
  onPick: (e: string) => void;
  selected: boolean;
  large?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(emoji)}
      aria-label={`React ${emoji}`}
      aria-pressed={selected}
      className={cn(
        "grid place-items-center rounded-lg transition-transform hover:scale-125 hover:bg-ink-3",
        large ? "size-9 text-2xl" : "size-7 text-lg",
        selected && "bg-ink-3 ring-2 ring-coral",
      )}
    >
      {emoji}
    </button>
  );
}
