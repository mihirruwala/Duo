import type { Metadata } from "next";
import { TryRoom } from "@/features/landing/try-room";

export const metadata: Metadata = {
  title: { absolute: "Try DUO: a pretend room with Sam" },
  description:
    "Try DUO without an account: chat, react with a heart, draw on the call and watch together with Sam, in a pretend room.",
  alternates: { canonical: "/try" },
  robots: { index: true, follow: true },
};

export default function TryPage() {
  return <TryRoom />;
}
