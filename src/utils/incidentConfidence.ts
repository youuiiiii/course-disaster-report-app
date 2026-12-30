import type { IncidentReport, ModerationStatus } from "../types/incident";
import { getInactiveHours, getStaleAfterHours } from "./incidentFreshness";

/**
 * A rough score that helps moderators decide what to look at first.
 * It sorts the queue. It never hides or closes a report by itself.
 */
export type IncidentConfidence = {
  score: number;
  reviewPriorityScore: number;
  components: {
    location: number;
    community: number;
    evidence: number;
    freshness: number;
  };
};

const NEUTRAL = 0.5;
const DEFAULT_GPS_ACCURACY_METERS = 50;
const COMMUNITY_PRIOR = 2;

const clampRatio = (value: number) => {
  return Number.isNaN(value) ? 0 : Math.min(1, Math.max(0, value));
};

const toPercent = (value: number) => Math.round(clampRatio(value) * 100);

const MODERATION_PENALTY: Record<ModerationStatus, number> = {
  visible: 0,
  under_review: 0.25,
  hidden: 0.7,
};

const CONDITION_SIGNALS: Partial<
  Record<
    NonNullable<IncidentReport["latestCommunityUpdateType"]>,
    { positive: number; negative: number }
  >
> = {
  still_happening: { positive: 0.8, negative: 0 },
  getting_worse: { positive: 0.8, negative: 0 },
  improving: { positive: 0.3, negative: 0 },
  safe_now: { positive: 0, negative: 0.4 },
  not_found: { positive: 0, negative: 1.2 },
};

const getUrgencyRatio = (incident: IncidentReport) => {
  if (typeof incident.urgencyScore === "number") {
    return clampRatio(incident.urgencyScore / 100);
  }

  const level = incident.urgencyLevel ?? incident.severity;

  return level === "high" ? 0.85 : level === "medium" ? 0.55 : 0.3;
};

/** How close the reporter was to the pin, given how exact the GPS was. */
const getLocationConfidence = (incident: IncidentReport) => {
  const distance = incident.reporterDistanceMeters;

  if (typeof distance !== "number") {
    return NEUTRAL;
  }

  const accuracy = Math.max(
    incident.locationAccuracyMeters ?? DEFAULT_GPS_ACCURACY_METERS,
    1
  );
  const tolerance = incident.locationSource === "manual_pin" ? 10 : 5;

  return clampRatio(Math.exp(-distance / (accuracy * tolerance)));
};

const getFreshnessConfidence = (incident: IncidentReport) => {
  if (incident.status === "resolved") {
    return 0.9;
  }

  const inactiveHours = getInactiveHours(incident);

  return inactiveHours === null
    ? NEUTRAL
    : clampRatio(Math.exp(-inactiveHours / (getStaleAfterHours(incident) * 2)));
};

export const getIncidentConfidence = (
  incident: IncidentReport
): IncidentConfidence => {
  const condition = CONDITION_SIGNALS[
    incident.latestCommunityUpdateType ?? "additional_info"
  ] ?? { positive: 0, negative: 0 };

  const positive =
    (incident.verificationCount ?? 0) * 1.2 +
    (incident.accurateCount ?? 0) * 0.9 +
    (incident.replyCount ?? 0) * 0.2 +
    (incident.conditionUpdateCount ?? 0) * 0.4 +
    condition.positive;
  const negative =
    (incident.disputeCount ?? 0) * 1.3 +
    (incident.inaccurateCount ?? 0) * 1.1 +
    condition.negative;

  const location = getLocationConfidence(incident);
  const community = clampRatio(
    (positive + COMMUNITY_PRIOR) / (positive + negative + COMMUNITY_PRIOR * 2)
  );
  const evidence = clampRatio(
    1 -
      Math.exp(
        -((incident.evidenceCount ?? 0) + (incident.imageUri ? 0.8 : 0)) / 2
      )
  );
  const freshness = getFreshnessConfidence(incident);
  const penalty = MODERATION_PENALTY[incident.moderationStatus ?? "visible"];

  const confidence = clampRatio(
    location * 0.25 +
      community * 0.35 +
      evidence * 0.2 +
      freshness * 0.2 -
      penalty
  );
  const contradiction = clampRatio(negative / Math.max(1, positive + negative));

  const reviewPriority =
    ((1 - location) * 0.25 +
      contradiction * 0.35 +
      (1 - confidence) * 0.25 +
      (1 - freshness) * 0.15) *
      (0.85 + getUrgencyRatio(incident) * 0.3) +
    penalty;

  return {
    score: toPercent(confidence),
    reviewPriorityScore: toPercent(reviewPriority),
    components: {
      location: toPercent(location),
      community: toPercent(community),
      evidence: toPercent(evidence),
      freshness: toPercent(freshness),
    },
  };
};
