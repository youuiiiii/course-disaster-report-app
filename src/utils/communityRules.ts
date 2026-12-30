import type { CommunityUpdateType } from "../types/incident";

/**
 * Decisions the community can make without a moderator.
 * firestore.rules enforces the same limits on the server. Change both together.
 */
export const CLEARED_BY_LIMIT = 3;
export const REVIEW_VOTE_MINIMUM = 5;

/** Votes and condition updates need to come from this close. */
export const NEAR_INCIDENT_METERS = 500;

export const saysIncidentIsOver = (updateType: CommunityUpdateType) => {
  return updateType === "safe_now" || updateType === "not_found";
};

/**
 * People whose latest condition update says the incident is over.
 * Saying it is still going on takes your name off the list again.
 */
export const getNextClearedBy = (
  clearedBy: string[],
  actorKey: string,
  updateType: CommunityUpdateType
): string[] => {
  const others = clearedBy.filter((item) => item !== actorKey);

  return saysIncidentIsOver(updateType) ? [...others, actorKey] : others;
};

export const shouldAutoResolve = (clearedBy: string[]) => {
  return clearedBy.length >= CLEARED_BY_LIMIT;
};

export const shouldSendToReview = (
  accurateCount: number,
  inaccurateCount: number
) => {
  const total = accurateCount + inaccurateCount;

  return total >= REVIEW_VOTE_MINIMUM && inaccurateCount * 2 > total;
};
