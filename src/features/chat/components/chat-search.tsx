"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { useChat, type MessageSearchHit } from "../chat-provider";

/** Search the whole room's chat. Picking a result jumps to it in the conversation. */
export function ChatSearch({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const chat = useChat();
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ query: string; hits: MessageSearchHit[] | null; error: string | null } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchMessages = chat.searchMessages;
  const query = q.trim();
  const active = query.length >= 2;
  const busy = active && result?.query !== query;
  const hits = active && result?.query === query ? result.hits : null;
  const error = active && result?.query === query ? result.error : null;

  useEffect(() => inputRef.current?.focus(), []);

  useEffect(() => {
    if (!active) return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchMessages(query);
      if (!live) return;
      if ("error" in r) setResult({ query, hits: null, error: r.error });
      else setResult({ query, hits: r.results, error: null });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [active, query, searchMessages]);

  const name = (id: string) => (id === chat.me.id ? "You" : (chat.people[id]?.name ?? "Them"));

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="chat-search">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <label className="flex h-10 flex-1 items-center gap-2 rounded-xl bg-ink-1 px-3 focus-within:ring-2 focus-within:ring-coral/60">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            placeholder="Search messages"
            aria-label="Search messages"
            maxLength={100}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Searching" />}
        </label>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-ink-3 hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-live="polite">
        {error ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">{error}</p>
        ) : hits === null ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            Find anything you two have said: a link, a name, that restaurant.
          </p>
        ) : hits.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">Nothing matches “{q.trim()}”.</p>
        ) : (
          <ul aria-label="Search results">
            {hits.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => onPick(h.id)}
                  className="flex w-full flex-col gap-0.5 border-b border-border/50 px-4 py-2.5 text-left hover:bg-ink-3/60 active:bg-ink-3"
                  data-testid="search-hit"
                >
                  <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground/80">{name(h.sender_id)}</span>
                    <time dateTime={h.created_at}>{when(h.created_at)}</time>
                  </span>
                  <span className="line-clamp-2 text-sm">
                    <Highlighted text={h.body ?? ""} query={q.trim()} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {hits && hits.length === 50 && (
          <p className="px-6 py-3 text-center text-xs text-muted-foreground">
            Showing the 50 newest. Add a word to narrow it down.
          </p>
        )}
      </div>
    </div>
  );
}

function when(iso: string) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

/** The matched words in bold; a short window around the first match for long messages. */
export function Highlighted({ text, query }: { text: string; query: string }) {
  const lower = text.toLowerCase();
  const needle = query.toLowerCase();
  const first = needle ? lower.indexOf(needle) : -1;
  const start = first > 60 ? first - 40 : 0;
  const shown = (start > 0 ? "…" : "") + text.slice(start);
  if (!needle) return <>{shown}</>;
  const parts: React.ReactNode[] = [];
  const sl = shown.toLowerCase();
  let i = 0;
  let k = 0;
  while (i < shown.length) {
    const j = sl.indexOf(needle, i);
    if (j === -1) {
      parts.push(shown.slice(i));
      break;
    }
    if (j > i) parts.push(shown.slice(i, j));
    parts.push(
      <mark key={k++} className="rounded bg-coral/30 px-0.5 text-foreground">
        {shown.slice(j, j + needle.length)}
      </mark>,
    );
    i = j + needle.length;
  }
  return <>{parts}</>;
}
