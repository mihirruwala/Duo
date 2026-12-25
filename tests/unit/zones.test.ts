import { describe, expect, it } from "vitest";
import {
  awakeOverlap,
  clockFace,
  differenceMinutes,
  DISTANCE_KM,
  formatDuration,
  MUMBAI,
  offsetMinutes,
  phaseOf,
  shortDate,
  TORONTO,
  zonedParts,
  zonedToInstant,
  zoneAbbreviation,
  sharedWindows,
  minuteLabel,
  minutesUntil,
  momentNote,
} from "@/features/landing/time/zones";

const K = MUMBAI.tz;
const T = TORONTO.tz;
const at = (iso: string) => Date.parse(iso);

describe("offsets come from the tz database, not constants", () => {
  it("Mumbai is always UTC+5:30", () => {
    expect(offsetMinutes(at("2026-01-15T12:00:00Z"), K)).toBe(330);
    expect(offsetMinutes(at("2026-07-15T12:00:00Z"), K)).toBe(330);
  });

  it("Toronto switches EST ↔ EDT on the right instants (2026 and 2027)", () => {
    // 8 Mar 2026, 2:00 EST = 07:00Z
    expect(offsetMinutes(at("2026-03-08T06:59:00Z"), T)).toBe(-300);
    expect(offsetMinutes(at("2026-03-08T07:00:00Z"), T)).toBe(-240);
    // 1 Nov 2026, 2:00 EDT = 06:00Z
    expect(offsetMinutes(at("2026-11-01T05:59:00Z"), T)).toBe(-240);
    expect(offsetMinutes(at("2026-11-01T06:00:00Z"), T)).toBe(-300);
    // 14 Mar 2027
    expect(offsetMinutes(at("2027-03-14T06:59:00Z"), T)).toBe(-300);
    expect(offsetMinutes(at("2027-03-14T07:00:00Z"), T)).toBe(-240);
  });

  it("the gap between Mumbai and Toronto is 10 h 30 m in winter and 9 h 30 m in summer", () => {
    expect(differenceMinutes(at("2026-11-28T12:00:00Z"), K, T)).toBe(630);
    expect(differenceMinutes(at("2026-06-01T12:00:00Z"), K, T)).toBe(570);
    expect(formatDuration(630)).toBe("10 h 30 m");
    expect(formatDuration(570)).toBe("9 h 30 m");
    expect(formatDuration(600)).toBe("10 h");
    expect(formatDuration(45)).toBe("45 min");
  });
});

describe("wall clocks and dates", () => {
  it("reads both cities at one instant, across a date change", () => {
    const t = at("2026-11-28T02:00:00Z"); // 7:30 am Sat in Mumbai, 9:00 pm Fri in Toronto
    expect(zonedParts(t, K)).toMatchObject({ day: 28, hour: 7, minute: 30, weekday: 6 });
    expect(zonedParts(t, T)).toMatchObject({ day: 27, hour: 21, minute: 0, weekday: 5 });
    expect(clockFace(t, K)).toMatchObject({ time: "7:30", period: "am" });
    expect(clockFace(t, T)).toMatchObject({ time: "9:00", period: "pm" });
    expect(shortDate(t, K)).toBe("Sat 28 Nov");
    expect(shortDate(t, T)).toBe("Fri 27 Nov");
  });

  it("midnight reads as 12, not 0", () => {
    expect(clockFace(at("2026-11-28T05:00:00Z"), T)).toMatchObject({ time: "12:00", period: "am" });
  });

  it("names the zone in force", () => {
    expect(zoneAbbreviation(at("2026-11-28T12:00:00Z"), T)).toBe("EST");
    expect(zoneAbbreviation(at("2026-06-01T12:00:00Z"), T)).toBe("EDT");
    expect(zoneAbbreviation(at("2026-06-01T12:00:00Z"), K)).toBe("IST");
  });
});

describe("zonedToInstant", () => {
  it("round-trips ordinary times", () => {
    for (const tz of [K, T]) {
      for (const iso of ["2026-01-01T00:00:00Z", "2026-06-15T13:45:00Z", "2026-11-28T23:59:00Z"]) {
        const p = zonedParts(at(iso), tz);
        expect(zonedToInstant(p, tz)).toBe(at(iso));
      }
    }
  });

  it("a skipped spring-forward time lands just past the jump", () => {
    // 2:30 am on 8 Mar 2026 doesn't exist in Toronto; it reads as 3:30 EDT = 07:30Z.
    expect(zonedToInstant({ year: 2026, month: 3, day: 8, hour: 2, minute: 30 }, T)).toBe(at("2026-03-08T07:30:00Z"));
  });

  it("an ambiguous fall-back time takes the first occurrence", () => {
    // 1:30 am on 1 Nov 2026 happens twice; the first is EDT = 05:30Z.
    expect(zonedToInstant({ year: 2026, month: 11, day: 1, hour: 1, minute: 30 }, T)).toBe(at("2026-11-01T05:30:00Z"));
  });
});

describe("awakeOverlap (7 am to midnight in both cities)", () => {
  it("winter: 6 h 30 m, 5:30 pm to midnight in Mumbai", () => {
    const w = awakeOverlap(at("2026-11-28T06:00:00Z"), K, T)!;
    expect((w.end - w.start) / 60_000).toBe(390);
    expect(clockFace(w.start, K).time + clockFace(w.start, K).period).toBe("5:30pm");
    expect(clockFace(w.start, T).time + clockFace(w.start, T).period).toBe("7:00am");
    expect(clockFace(w.end, T).time + clockFace(w.end, T).period).toBe("1:30pm");
  });

  it("summer: an hour longer", () => {
    const w = awakeOverlap(at("2026-06-15T06:00:00Z"), K, T)!;
    expect((w.end - w.start) / 60_000).toBe(450);
    expect(clockFace(w.start, K).time + clockFace(w.start, K).period).toBe("4:30pm");
  });
});

describe("everything else", () => {
  it("distance is the real great-circle figure", () => {
    expect(DISTANCE_KM).toBe(12488);
  });

  it("phases", () => {
    expect(phaseOf(2)).toBe("night");
    expect(phaseOf(6)).toBe("dawn");
    expect(phaseOf(12)).toBe("day");
    expect(phaseOf(19)).toBe("dusk");
    expect(phaseOf(23)).toBe("night");
    expect(phaseOf(-1)).toBe("night");
  });
});

describe("momentNote", () => {
  it("counts to the next hour across a clock change", () => {
    // 11 pm on 13 March 2027 in Toronto; the clocks jump at 2 am, so 7 am is 7 hours away, not 8.
    expect(minutesUntil(at("2027-03-14T04:00:00Z"), T, 7)).toBe(420);
    expect(minutesUntil(at("2026-11-28T02:00:00Z"), T, 0)).toBe(180);
  });
  it("says something true and different through the day", () => {
    const day = Array.from({ length: 24 }, (_, h) => momentNote(at("2026-11-28T00:00:00Z") + h * 3600_000));
    expect(new Set(day.map((n) => n.detail)).size).toBe(24);
    expect(new Set(day.map((n) => n.title)).size).toBeGreaterThan(7);
    // 7:30 pm in Mumbai, 9 am in Toronto
    expect(momentNote(at("2026-11-28T14:00:00Z"))).toEqual({
      title: "Call now. Toronto is having coffee, Mumbai is home.",
      detail: "You have 4 h 30 m before it's midnight in Mumbai.",
    });
    expect(momentNote(at("2026-11-28T18:00:00Z")).title).toBe("Quick, Mumbai is nearly in bed.");
    expect(momentNote(at("2026-11-28T22:00:00Z")).detail).toBe(
      "Leave a voice note. It gets heard in about 3 h 30 m, when it's 8:30 pm in Toronto.",
    );
  });
});

describe("sharedWindows", () => {
  it("winter (10 h 30 m): Mumbai's morning with Toronto's night, Mumbai's evening with Toronto's morning", () => {
    expect(sharedWindows(630)).toEqual([
      [420, 630],
      [1050, 1440],
    ]);
    expect(minuteLabel(630)).toBe("10:30 am");
    expect(minuteLabel(1050)).toBe("5:30 pm");
    expect(minuteLabel(1440)).toBe("midnight");
    expect(minuteLabel(1050 - 630)).toBe("7:00 am");
  });

  it("summer (9 h 30 m) shifts the windows but the total stays 10 hours", () => {
    const w = sharedWindows(570);
    expect(w).toEqual([
      [420, 570],
      [990, 1440],
    ]);
    expect(w.reduce((s, [a, b]) => s + b - a, 0)).toBe(600);
  });

  it("same zone: the whole waking day; twelve hours apart: nothing", () => {
    expect(sharedWindows(0)).toEqual([[420, 1440]]);
    expect(sharedWindows(720, 8 * 60, 20 * 60)).toEqual([]);
  });
});
