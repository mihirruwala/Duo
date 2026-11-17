import Link from "next/link";
import { Lock, Cpu, Users } from "lucide-react";

const POINTS = [
  {
    icon: Users,
    title: "Two people. Never three.",
    body: "Every room has room for exactly two. An invite works once, and the database itself refuses a third person.",
  },
  {
    icon: Lock,
    title: "Encrypted on your devices",
    body: "Calls are end-to-end encrypted by default: the media server only passes along scrambled data it can't read.",
  },
  {
    icon: Cpu,
    title: "Effects run on your device",
    body: "Backgrounds and filters are computed in your browser. Your camera feed never goes anywhere to be processed.",
  },
];

export function Built() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6" aria-labelledby="built-title">
      <p className="font-mono text-xs tracking-[0.3em] text-cream/50 uppercase">How it&apos;s built</p>
      <h2
        id="built-title"
        className="mt-3 max-w-3xl font-display text-[clamp(2.25rem,5.5vw,4.75rem)] leading-[0.95] font-extrabold tracking-[-0.03em]"
      >
        Private isn&apos;t a setting. <span className="text-cream/45">It&apos;s the shape of the thing.</span>
      </h2>
      <ul className="mt-14 grid gap-px overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 md:grid-cols-3">
        {POINTS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-col gap-4 bg-ink-1 p-7 sm:p-8">
            <Icon className="size-6 text-coral" aria-hidden />
            <h3 className="font-display text-xl font-bold">{title}</h3>
            <p className="text-cream/65">{body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-cream/50">
        No recording. No public rooms. No ads.{" "}
        <Link href="/privacy" className="underline underline-offset-4 hover:text-cream">
          Read the privacy notes
        </Link>
      </p>
    </section>
  );
}
