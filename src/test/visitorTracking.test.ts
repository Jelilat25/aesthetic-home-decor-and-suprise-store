import { describe, expect, it } from "vitest";
import { isTrackingReady } from "@/lib/visitorTracking";

describe("visitor tracking switch", () => {
  it("stays off while the Statcounter values still say to be added", () => {
    expect(
      isTrackingReady({ project: "to be added", security: "to be added", invisible: 1 }),
    ).toBe(false);
  });

  it("stays off when only one of the two values is filled in", () => {
    expect(
      isTrackingReady({ project: "12345678", security: "to be added", invisible: 1 }),
    ).toBe(false);
    expect(
      isTrackingReady({ project: "12345678", security: "", invisible: 1 }),
    ).toBe(false);
  });

  it("turns on once both values are filled in", () => {
    expect(
      isTrackingReady({ project: "12345678", security: "a1b2c3d4", invisible: 1 }),
    ).toBe(true);
  });
});
