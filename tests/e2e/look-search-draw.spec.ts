import type { Page } from "@playwright/test";
import { expect, hasBackend, test } from "./fixtures";
import { createJoinedRoom, newUserPage } from "./helpers";

test.skip(!hasBackend, "Supabase env required");

async function openChat(p: Page) {
  const launcher = p.getByTestId("chat-launcher");
  if (await launcher.isVisible()) await launcher.click();
  await expect(p.getByTestId("composer")).toBeVisible();
}

async function say(p: Page, text: string) {
  await p.getByTestId("composer").fill(text);
  await p.getByTestId("composer").press("Enter");
  await expect(p.getByTestId("chat-message").filter({ hasText: text })).toHaveAttribute("data-status", "sent", {
    timeout: 15_000,
  });
}

test("room look is shared live, and search finds and jumps to old messages", async ({ browser }) => {
  test.setTimeout(120_000);
  const hana = await newUserPage(browser, "Hana");
  const gabe = await newUserPage(browser, "Gabe");
  const { roomUrl } = await createJoinedRoom(hana, gabe, "Look and search");
  await hana.goto(roomUrl);
  await gabe.goto(roomUrl);
  await openChat(hana);
  await openChat(gabe);

  // Look: Hana picks Stars + Sky; Gabe's chat changes too, without a reload.
  await hana.getByTestId("room-look-button").click();
  // Two quick picks on a slow connection: the second must not be lost.
  await hana.route("**/rest/v1/room_looks*", async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  await hana.getByRole("radio", { name: "Stars" }).click();
  await hana.getByRole("radio", { name: "Sky" }).click();
  await hana.keyboard.press("Escape");
  const wallpaper = (p: Page) => p.getByTestId("chat-wallpaper").evaluate((el) => getComputedStyle(el).backgroundImage);
  const accent = (p: Page) =>
    p.getByTestId("chat-panel").evaluate((el) => getComputedStyle(el).getPropertyValue("--duo-coral").trim());
  await expect.poll(() => wallpaper(gabe), { timeout: 10_000 }).toContain("radial-gradient");
  await expect.poll(() => accent(gabe)).toBe("#8fb8e8");
  // ...and it's still there after a reload.
  await gabe.reload();
  await openChat(gabe);
  await expect.poll(() => accent(gabe), { timeout: 10_000 }).toBe("#8fb8e8");

  // Search: the hit is highlighted, LIKE wildcards are plain text, and picking a hit jumps to it.
  await say(hana, "the sushi place on 5th is open till 11");
  await say(gabe, "100% yes");
  for (let i = 0; i < 25; i++) await say(gabe, `filler #${i}.`);
  await gabe.getByTestId("chat-search-button").click();
  await gabe.getByLabel("Search messages").fill("sushi");
  const hit = gabe.getByTestId("search-hit");
  await expect(hit).toHaveCount(1);
  await expect(hit).toContainText("Hana");
  await expect(hit.locator("mark")).toHaveText("sushi");
  await gabe.getByLabel("Search messages").fill("100%");
  await expect(hit).toHaveCount(1);
  await gabe.getByLabel("Search messages").fill("zzz-nothing");
  await expect(gabe.getByText(/Nothing matches/)).toBeVisible();
  await gabe.getByLabel("Search messages").fill("sushi");
  await hit.click();
  const target = gabe.getByTestId("chat-message").filter({ hasText: "the sushi place" });
  await expect(target).toBeInViewport();
});

test("draw together: strokes appear on both screens; undo, clear and done are shared", async ({ browser }) => {
  test.skip(!process.env.NEXT_PUBLIC_LIVEKIT_URL && !process.env.E2E_BASE_URL, "LiveKit env required");
  test.setTimeout(150_000);
  const hana = await newUserPage(browser, "Hana");
  const gabe = await newUserPage(browser, "Gabe");
  const { roomUrl } = await createJoinedRoom(hana, gabe, "Draw test");
  await hana.goto(roomUrl);
  for (const p of [hana, gabe]) {
    await p.getByRole("button", { name: "Join call" }).click();
    await expect(p.getByTestId("meeting-room")).toBeVisible({ timeout: 20_000 });
  }
  await expect(hana.getByTestId("tile-remote")).toBeVisible({ timeout: 20_000 });

  await hana.getByRole("button", { name: "Draw together" }).click();
  await expect(gabe.getByTestId("draw-layer")).toBeVisible({ timeout: 5_000 });

  const inked = (p: Page) =>
    p
      .getByTestId("draw-layer")
      .locator("canvas")
      .evaluate((c: HTMLCanvasElement) => {
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i]! > 0) n++;
        return n;
      });
  const box = (await hana.getByTestId("draw-layer").locator("canvas").boundingBox())!;
  await hana.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
  await hana.mouse.down();
  for (let i = 1; i <= 20; i++)
    await hana.mouse.move(box.x + box.width * (0.3 + i * 0.02), box.y + box.height * 0.5, { steps: 2 });
  await hana.mouse.up();
  await expect.poll(() => inked(hana)).toBeGreaterThan(200);
  await expect.poll(() => inked(gabe), { timeout: 5_000 }).toBeGreaterThan(200);

  // Undo removes Hana's stroke for both.
  await hana.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => inked(gabe), { timeout: 5_000 }).toBe(0);

  // Gabe draws; Hana clears it for both.
  const gbox = (await gabe.getByTestId("draw-layer").locator("canvas").boundingBox())!;
  await gabe.mouse.move(gbox.x + gbox.width * 0.5, gbox.y + gbox.height * 0.3);
  await gabe.mouse.down();
  await gabe.mouse.move(gbox.x + gbox.width * 0.5, gbox.y + gbox.height * 0.7, { steps: 15 });
  await gabe.mouse.up();
  await expect.poll(() => inked(hana), { timeout: 5_000 }).toBeGreaterThan(100);

  // Hana rubs out the middle of Gabe's line, on both screens; undo brings it back.
  const whole = await inked(gabe);
  await hana.getByRole("button", { name: "Eraser" }).click();
  await hana.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await hana.mouse.down();
  await hana.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 15 });
  await hana.mouse.up();
  for (const p of [hana, gabe]) {
    await expect.poll(() => inked(p), { timeout: 5_000 }).toBeLessThan(whole * 0.97);
    expect(await inked(p)).toBeGreaterThan(whole * 0.5);
  }
  await hana.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => inked(gabe), { timeout: 5_000 }).toBe(whole);
  await hana.getByRole("button", { name: "Clear for both" }).click();
  await expect.poll(() => inked(gabe), { timeout: 5_000 }).toBe(0);

  // Done closes it for both.
  await gabe.getByRole("button", { name: "Done" }).click();
  await expect(hana.getByTestId("draw-layer")).toBeHidden({ timeout: 5_000 });
});
