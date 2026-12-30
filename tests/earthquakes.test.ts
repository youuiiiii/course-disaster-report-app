import { describe, expect, test } from "vitest";

import {
  findRecentNearbyEarthquake,
  getTsunamiStatus,
  mergeEarthquakes,
  parseBmkgCoordinate,
} from "../src/utils/earthquakes";

const JAKARTA = { latitude: -6.2, longitude: 106.8 };
const NOW = Date.parse("2026-01-10T10:00:00Z");

const quake = (DateTime: string, Lintang = "7.00 LS", Bujur = "107.00 BT") => ({
  DateTime,
  Lintang,
  Bujur,
  Magnitude: "5.3",
});

describe("a quake near me", () => {
  test("one from 20 minutes ago is found", () => {
    const result = findRecentNearbyEarthquake(
      [quake("2026-01-10T09:40:00+00:00")],
      JAKARTA,
      NOW
    );
    expect(result?.distanceKm).toBe(92);
  });

  test.each([
    ["two days old", quake("2026-01-08T09:40:00+00:00")],
    ["61 minutes old", quake("2026-01-10T08:59:00+00:00")],
    ["without a date", { ...quake(""), DateTime: undefined }],
    ["far away", quake("2026-01-10T09:40:00+00:00", "2.50 LU", "140.70 BT")],
    ["without a place", quake("2026-01-10T09:40:00+00:00", "", "")],
  ])("one %s is not", (_, item) => {
    expect(findRecentNearbyEarthquake([item], JAKARTA, NOW)).toBeNull();
  });
});

test("both feeds become one list, newest first, without doubles", () => {
  const old = quake("2026-01-08T09:40:00+00:00");
  const recent = quake("2026-01-10T09:40:00+00:00");
  const merged = mergeEarthquakes([
    [old, recent],
    [{ ...recent, Dirasakan: "III Bandung" }],
  ]);

  expect(merged.map((item) => item.DateTime)).toEqual([
    recent.DateTime,
    old.DateTime,
  ]);
  expect(merged[0].Dirasakan).toBe("III Bandung");
});

test.each([
  ["Tidak berpotensi tsunami", "none"],
  ["Berpotensi tsunami untuk diteruskan pada masyarakat", "possible"],
  ["Gempa ini dirasakan untuk diteruskan pada masyarakat", "unknown"],
  [undefined, "unknown"],
])("tsunami text %s means %s", (Potensi, expected) => {
  expect(getTsunamiStatus({ Potensi })).toBe(expected);
});

test("south and west are negative", () => {
  expect(parseBmkgCoordinate("8.42 LS")).toBe(-8.42);
  expect(parseBmkgCoordinate("3.10 LU")).toBe(3.1);
  expect(parseBmkgCoordinate("118.33 BT")).toBe(118.33);
  expect(parseBmkgCoordinate("-")).toBeNull();
});
