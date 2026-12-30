import {
  collection,
  doc,
  type DocumentData,
  limit,
  onSnapshot,
  orderBy,
  query,
  type QuerySnapshot,
  where,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  ACCURACY_VOTES_COLLECTION,
  MAX_LISTED_REPORTS,
  REPLIES_COLLECTION,
  REPORTS_COLLECTION,
  VERIFICATIONS_COLLECTION,
} from "./collections";
import {
  mapAccuracyVoteDocument,
  mapIncidentDocument,
  mapReplyDocument,
  mapVerificationDocument,
} from "./mappers";
import {
  IncidentAccuracyVote,
  IncidentReply,
  IncidentReport,
  IncidentVerification,
} from "../../types/incident";

type OnError = (error: Error) => void;

const mapReports = (snapshot: QuerySnapshot<DocumentData>) => {
  return snapshot.docs
    .map(mapIncidentDocument)
    .filter((report): report is IncidentReport => report !== null);
};

/**
 * The newest reports. Disputed ones are included, so the app can warn about
 * them instead of making them disappear.
 *
 * `offline` is true when the list comes from the phone and not from the
 * server. An empty list then means "unknown", not "nothing happened".
 */
export const subscribeToIncidents = (
  onSuccess: (reports: IncidentReport[], offline: boolean) => void,
  onError?: OnError
) => {
  const reportsQuery = query(
    collection(db, REPORTS_COLLECTION),
    where("moderationStatus", "in", ["visible", "under_review"]),
    orderBy("createdAt", "desc"),
    limit(MAX_LISTED_REPORTS)
  );

  return onSnapshot(
    reportsQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      onSuccess(mapReports(snapshot), snapshot.metadata.fromCache);
    },
    onError
  );
};

/** Everything one person reported, also what a moderator has hidden. */
export const subscribeToMyIncidents = (
  uid: string,
  onSuccess: (reports: IncidentReport[]) => void,
  onError?: OnError
) => {
  const mineQuery = query(
    collection(db, REPORTS_COLLECTION),
    where("reporterUid", "==", uid)
  );

  return onSnapshot(
    mineQuery,
    (snapshot) => {
      // A report that is still being saved has no date yet, so it comes first.
      const getTime = (report: IncidentReport) =>
        report.createdAt?.getTime() ?? Number.MAX_SAFE_INTEGER;

      onSuccess(mapReports(snapshot).sort((a, b) => getTime(b) - getTime(a)));
    },
    onError
  );
};

/** Reports the community voted down and no moderator has looked at yet. */
export const subscribeToFlaggedIncidents = (
  onSuccess: (reports: IncidentReport[]) => void,
  onError?: OnError
) => {
  const flaggedQuery = query(
    collection(db, REPORTS_COLLECTION),
    where("moderationStatus", "==", "under_review"),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(
    flaggedQuery,
    (snapshot) => onSuccess(mapReports(snapshot)),
    onError
  );
};

export const subscribeToIncident = (
  reportId: string,
  onSuccess: (report: IncidentReport | null, offline: boolean) => void,
  onError?: OnError
) => {
  return onSnapshot(
    doc(db, REPORTS_COLLECTION, reportId),
    { includeMetadataChanges: true },
    (snapshot) => {
      onSuccess(mapIncidentDocument(snapshot), snapshot.metadata.fromCache);
    },
    onError
  );
};

export const subscribeToIncidentVerifications = (
  reportId: string,
  onSuccess: (items: IncidentVerification[]) => void,
  onError?: OnError
) => {
  const verificationsQuery = query(
    collection(db, REPORTS_COLLECTION, reportId, VERIFICATIONS_COLLECTION),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(
    verificationsQuery,
    (snapshot) => {
      onSuccess(
        snapshot.docs.map((item) => mapVerificationDocument(item, reportId))
      );
    },
    onError
  );
};

export const subscribeToIncidentReplies = (
  reportId: string,
  onSuccess: (items: IncidentReply[]) => void,
  onError?: OnError
) => {
  const repliesQuery = query(
    collection(db, REPORTS_COLLECTION, reportId, REPLIES_COLLECTION),
    where("moderationStatus", "==", "visible"),
    orderBy("createdAt", "asc")
  );

  return onSnapshot(
    repliesQuery,
    (snapshot) => {
      onSuccess(snapshot.docs.map((item) => mapReplyDocument(item, reportId)));
    },
    onError
  );
};

export const subscribeToIncidentAccuracyVotes = (
  reportId: string,
  onSuccess: (items: IncidentAccuracyVote[]) => void,
  onError?: OnError
) => {
  const votesQuery = query(
    collection(db, REPORTS_COLLECTION, reportId, ACCURACY_VOTES_COLLECTION),
    orderBy("updatedAt", "desc")
  );

  return onSnapshot(
    votesQuery,
    (snapshot) => {
      onSuccess(
        snapshot.docs.map((item) => mapAccuracyVoteDocument(item, reportId))
      );
    },
    onError
  );
};
