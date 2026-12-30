import type { IncidentCategory, IncidentReport } from "../types/incident";

const HOUR_IN_MS = 1000 * 60 * 60;

/** After this many hours without news, a report may no longer be true. */
const STALE_AFTER_HOURS: Record<IncidentCategory, number> = {
  natural_disaster: 12,
  fire_emergency: 3,
  accident_infrastructure: 6,
  security_public_order: 3,
  medical_rescue: 2,
  missing_lost: 72,
  other: 6,
};

export const getLastActivityAt = (
  incident: IncidentReport
): Date | undefined => {
  return incident.latestActivityAt ?? incident.updatedAt ?? incident.createdAt;
};

export const getInactiveHours = (
  incident: IncidentReport,
  now: number = Date.now()
): number | null => {
  const lastActivityAt = getLastActivityAt(incident);

  return lastActivityAt
    ? Math.max(0, (now - lastActivityAt.getTime()) / HOUR_IN_MS)
    : null;
};

export const getStaleAfterHours = (incident: IncidentReport): number => {
  return STALE_AFTER_HOURS[incident.category];
};

export const isIncidentStale = (
  incident: IncidentReport,
  now: number = Date.now()
): boolean => {
  const inactiveHours = getInactiveHours(incident, now);

  return (
    incident.status === "active" &&
    inactiveHours !== null &&
    inactiveHours >= getStaleAfterHours(incident)
  );
};
