import type { Page } from "@playwright/test";
import { expect, hasBackend, test } from "./fixtures";
import { createJoinedRoom, expectVideoPlaying, newUserPage } from "./helpers";

test.skip(!hasBackend || !process.env.NEXT_PUBLIC_LIVEKIT_URL, "Supabase + LiveKit env required");

/** Average colour of the wall (a patch high up, near the outer edge of the visible half) in a decoded video. */
const wall = (p: Page, tile: string) =>
  p.evaluate((id) => {
    const t = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    const v = t.querySelector("video")!;
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    const x = c.getContext("2d")!;
    x.drawImage(v, 0, 0, 160, 90);
    const d = x.getImageData(t.dataset.side === "left" ? 90 : 60, 1, 10, 4).data;
    return d[0]! > d[2]! ? "tomato" : "blue";
  }, tile);

test("sit together: both videos join into one room, either person can stop it, no cut-out means a frame on the wall", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const hana = await newUserPage(browser, "Hana");
  const gabe = await newUserPage(browser, "Gabe");
  const { roomUrl } = await createJoinedRoom(hana, gabe, "Sofa test");
  await hana.goto(roomUrl);
  for (const p of [hana, gabe]) {
    await p.getByRole("button", { name: "Join call" }).click();
    await expect(p.getByTestId("meeting-room")).toBeVisible({ timeout: 20_000 });
  }
  for (const p of [hana, gabe]) await expectVideoPlaying(p, '[data-testid="tile-remote"]');

  await hana.getByRole("button", { name: "Sit together" }).click();
  for (const p of [hana, gabe]) {
    await expect(p.getByTestId("call-stage")).toHaveAttribute("data-layout", "sofa", { timeout: 10_000 });
    for (const t of ["tile-local", "tile-remote"])
      await expect(p.getByTestId(t)).toHaveAttribute("data-sofa", "seated", { timeout: 40_000 });
  }
  // Same picture on both screens: Hana sits on the same side in both, and the halves touch.
  const side = await hana.getByTestId("tile-local").getAttribute("data-side");
  await expect(gabe.getByTestId("tile-remote")).toHaveAttribute("data-side", side!);
  for (const p of [hana, gabe]) {
    const boxes = await Promise.all(["tile-local", "tile-remote"].map((t) => p.getByTestId(t).boundingBox()));
    const [l, r] = boxes.map((b) => b!).sort((a, b) => a.x - b.x);
    expect(Math.abs(l!.x + l!.width - r!.x)).toBeLessThan(1.5);
    expect((l!.width + r!.width) / l!.height).toBeCloseTo(16 / 9, 1);
    // The fake camera has nobody in it, so each half is all room: tomato on the left, blue on the right.
    for (const t of ["tile-local", "tile-remote"]) {
      const s = await p.getByTestId(t).getAttribute("data-side");
      await expect.poll(() => wall(p, t), { timeout: 15_000 }).toBe(s === "left" ? "tomato" : "blue");
    }
  }

  // Hang-out mode pauses cut-outs: that person's video hangs in a frame on the wall instead.
  await gabe.getByRole("button", { name: "Hang-out mode", exact: true }).click();
  await expect(hana.getByTestId("tile-remote")).toHaveAttribute("data-sofa", "framed", { timeout: 15_000 });
  await gabe.getByRole("button", { name: "Turn off hang-out mode" }).first().click();
  await expect(hana.getByTestId("tile-remote")).toHaveAttribute("data-sofa", "seated", { timeout: 40_000 });

  // The other person can end it, and both go back to normal tiles and the plain camera.
  await gabe.getByRole("button", { name: "Get up from the sofa" }).click();
  for (const p of [hana, gabe]) {
    await expect(p.getByTestId("call-stage")).toHaveAttribute("data-layout", "duo", { timeout: 10_000 });
    await expect(p.getByTestId("tile-local")).not.toHaveAttribute("data-sofa", /.*/);
  }
});
