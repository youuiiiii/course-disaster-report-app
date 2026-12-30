import { describe, expect, test } from "vitest";

import { findDuplicate } from "../src/features/report/hooks/reportFormHelpers";
import type { IncidentReport } from "../src/types/incident";
import { isIncidentStale } from "../src/utils/incidentFreshness";
import { getIncidentState } from "../src/utils/incidentStatus";

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600 * 1000);

const incident = (change: Partial<IncidentReport> = {}): IncidentReport => ({
  id: "r1",
  category: "fire_emergency",
  subcategory: "building_fire",
  title: "Fire near the market",
  description: "Smoke from the second floor.",
  latitude: -6.2,
  longitude: 106.8,
  status: "active",
  severity: "high",
  moderationStatus: "visible",
  verificationStatus: "pending",
  createdAt: hoursAgo(1),
  ...change,
});

describe("what a report says about itself", () => {
  test.each([
    ["unconfirmed", {}],
    ["confirmed", { verificationStatus: "verified" }],
    ["stale", { createdAt: hoursAgo(4) }],
    ["disputed", { moderationStatus: "under_review", verificationStatus: "verified" }],
    ["disputed", { verificationStatus: "disputed" }],
    ["resolved", { status: "resolved", moderationStatus: "under_review" }],
    ["hidden", { moderationStatus: "hidden", status: "resolved" }],
  ] as [string, Partial<IncidentReport>][])("%s", (state, change) => {
    expect(getIncidentState(incident(change))).toBe(state);
  });

  test("news keeps a report fresh, and a missing person stays longer", () => {
    expect(
      isIncidentStale(incident({ createdAt: hoursAgo(9), latestActivityAt: hoursAgo(1) }))
    ).toBe(false);
    expect(
      isIncidentStale(incident({ category: "missing_lost", createdAt: hoursAgo(48) }))
    ).toBe(false);
  });
});

describe("finding a report of the same thing", () => {
  const mine = {
    latitude: -6.2,
    longitude: 106.8,
    category: "fire_emergency",
    subcategory: "building_fire",
  } as const;

  test("the closest one within 150 metres", () => {
    const near = incident({ id: "near", latitude: -6.2003 });
    const nearer = incident({ id: "nearer", latitude: -6.2001 });
    expect(findDuplicate([near, nearer], mine)?.incident.id).toBe("nearer");
  });

  test("not one that is far away, over, or something else", () => {
    expect(
      findDuplicate(
        [
          incident({ latitude: -6.21 }),
          incident({ status: "resolved" }),
          incident({ category: "natural_disaster", subcategory: "flood" }),
        ],
        mine
      )
    ).toBeNull();
  });
});
