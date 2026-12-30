import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";

import { CreateIncidentPayload } from "../../types/incident";
import { db } from "../firebase";
import { MAX_REPORT_IMAGES, REPORTS_COLLECTION } from "./collections";
import { normalizeNullableString } from "./normalizers";

export const createIncidentReport = async (
  payload: CreateIncidentPayload
): Promise<string> => {
  const imageUris = payload.imageUris.slice(0, MAX_REPORT_IMAGES);

  const docRef = await addDoc(collection(db, REPORTS_COLLECTION), {
    category: payload.category,
    subcategory: payload.subcategory,
    domain: payload.domain,
    kind: payload.kind,
    impactAnswers: payload.impactAnswers,
    urgencyScore: payload.urgencyScore,
    urgencyLevel: payload.urgencyLevel,
    severity: payload.severity,

    title: payload.title.trim(),
    description: payload.description.trim(),
    imageUri: imageUris[0] ?? "",
    imageUris,

    latitude: payload.latitude,
    longitude: payload.longitude,
    address: null,
    locationSource: payload.locationSource,
    locationAccuracyMeters: payload.locationAccuracyMeters,
    reporterDistanceMeters: payload.reporterDistanceMeters,

    reportedBy: normalizeNullableString(payload.reportedBy) ?? "Anonymous",
    reporterUid: payload.reporterUid,

    status: "active",
    verificationStatus: "pending",
    verificationCount: 0,
    disputeCount: 0,
    evidenceCount: 0,
    replyCount: 0,
    accurateCount: 0,
    inaccurateCount: 0,
    conditionUpdateCount: 0,
    verifiedBy: [],
    disputedBy: [],
    clearedBy: [],

    moderationStatus: "visible",
    moderationReason: null,
    moderatedBy: null,
    moderatedAt: null,

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    latestActivityAt: serverTimestamp(),
    latestCommunityUpdateType: null,
    latestCommunityUpdateAt: null,
    latestAccuracyVoteAt: null,

    resolvedImageUri: null,
    resolutionNote: null,
    resolvedBy: null,
    resolvedByActorKey: null,
    resolvedAt: null,
  });

  return docRef.id;
};

/**
 * Removes the report itself. Replies, votes and verifications stay in the
 * database, but the rules let nobody read them without the report.
 */
export const deleteIncidentReport = (reportId: string): Promise<void> => {
  return deleteDoc(doc(db, REPORTS_COLLECTION, reportId));
};

const MAX_BATCH_SIZE = 400;

/** Used when someone deletes their account. Fails when offline. */
export const deleteAllMyReports = async (uid: string): Promise<void> => {
  const snapshot = await getDocsFromServer(
    query(collection(db, REPORTS_COLLECTION), where("reporterUid", "==", uid))
  );

  for (let i = 0; i < snapshot.docs.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    snapshot.docs
      .slice(i, i + MAX_BATCH_SIZE)
      .forEach((report) => batch.delete(report.ref));
    await batch.commit();
  }
};
