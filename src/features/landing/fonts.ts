import { Bricolage_Grotesque } from "next/font/google";

/** DUO's display face with its width axis, for the tall narrow headings of the landing story and the app. */
export const storyFont = Bricolage_Grotesque({
  variable: "--font-story",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  display: "swap",
});
