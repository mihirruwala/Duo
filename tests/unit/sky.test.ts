import { describe, expect, it } from "vitest";
import { skyAt } from "@/features/landing/sky";

const light = (rgb: string) => rgb.match(/\d+/g)!.reduce((sum, n) => sum + Number(n), 0);

describe("skyAt", () => {
  it("is bright at noon and dark at midnight", () => {
    expect(light(skyAt(12).low)).toBeGreaterThan(light(skyAt(0).low) * 2);
  });
  it("wraps round midnight", () => {
    expect(skyAt(24)).toEqual(skyAt(0));
    expect(skyAt(-1)).toEqual(skyAt(23));
  });
  it("never jumps between neighbouring minutes", () => {
    for (let m = 0; m < 1440; m++) {
      for (const band of ["mid", "low"] as const) {
        expect(Math.abs(light(skyAt(m / 60)[band]) - light(skyAt((m + 1) / 60)[band]))).toBeLessThan(12);
      }
    }
  });
});
