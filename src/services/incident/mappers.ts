import {
  DocumentData,
  DocumentSnapshot,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import { getCategoryBySubcategory } from "../../constants/incident";
import {
  IncidentAccuracyVote,
  IncidentContentReport,
  IncidentReply,
  IncidentReport,
  IncidentVerification,
} from "../../types/incident";
import { getDistanceInMeters } from "../../utils/geo";
import {
  normalizeAccuracyVoteType,
  normalizeCategory,
  normalizeCommunityUpdateType,
  normalizeConditionStatus,
  normalizeCount,
  normalizeImpactAnswers,
  normalizeIncidentDomain,
  normalizeIncidentKind,
  normalizeLatitude,
  normalizeLongitude,
  normalizeModerationStatus,
  normalizeNullableNumber,
  normalizeNullableString,
  normalizeProximityStatus,
  normalizeReportLocationSource,
  normalizeSeverity,
  normalizeStatus,
  normalizeStringArray,
  normalizeSubcategory,
  normalizeUrgencyLevel,
  normalizeUrgencyScore,
  normalizeVerificationStatus,
  normalizeVerificationType,
  toDate,
} from "./normalizers";

/** "Anonymous" is what the database holds for no name. The app translates it. */
const normalizeName = (value: unknown): string | null => {
  const name = normalizeNullableString(value);

  return name === "Anonymous" ? null : name;
};

/** Old reports hold the reporter's coordinates. Only the distance leaves here. */
const getReporterDistance = (
  data: DocumentData,
  latitude: number,
  longitude: number
): number | null => {
  const reporterLatitude = normalizeLatitude(data.reportedFromLatitude);
  const reporterLongitude = normalizeLongitude(data.reportedFromLongitude);

  if (reporterLatitude === null || reporterLongitude === null) {
    return normalizeNullableNumber(data.reporterDistanceMeters);
  }

  return Math.round(
    getDistanceInMeters(
      { latitude, longitude },
      { latitude: reporterLatitude, longitude: reporterLongitude }
    )
  );
};

export const mapIncidentDocument = (
  snapshot: DocumentSnapshot<DocumentData> | QueryDocumentSnapshot<DocumentData>
): IncidentReport | null => {
  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  // Old reports kept the subcategory in "type".
  const rawSubcategory =
    normalizeSubcategory(data.subcategory) ?? normalizeSubcategory(data.type);
  const category = normalizeCategory(data.category, rawSubcategory);

  if (!category) {
    console.warn("Skipping invalid incident document:", snapshot.id, {
      category: data.category,
      subcategory: data.subcategory,
      type: data.type,
    });

    return null;
  }

  const latitude = normalizeLatitude(data.latitude);
  const longitude = normalizeLongitude(data.longitude);

  if (latitude === null || longitude === null) {
    console.warn("Skipping incident with invalid coordinate:", snapshot.id, {
      latitude: data.latitude,
      longitude: data.longitude,
    });

    return null;
  }

  const subcategory =
    rawSubcategory && getCategoryBySubcategory(rawSubcategory) === category
      ? rawSubcategory
      : null;

  const coverImageUri = normalizeNullableString(data.imageUri);
  const storedImageUris = normalizeStringArray(data.imageUris);
  const urgencyScore = normalizeUrgencyScore(data.urgencyScore);

  return {
    id: snapshot.id,

    category,
    subcategory,
    domain: normalizeIncidentDomain(data.domain),
    kind: normalizeIncidentKind(data.kind),
    impactAnswers: normalizeImpactAnswers(data.impactAnswers),
    urgencyScore,
    urgencyLevel: normalizeUrgencyLevel(data.urgencyLevel, urgencyScore),

    title: normalizeNullableString(data.title) ?? "Untitled report",
    description: normalizeNullableString(data.description) ?? "",
    latitude,
    longitude,
    status: normalizeStatus(data.status),
    severity: normalizeSeverity(data.severity),

    imageUri: coverImageUri,
    imageUris:
      storedImageUris.length > 0
        ? storedImageUris
        : coverImageUri
          ? [coverImageUri]
          : [],

    address: normalizeNullableString(data.address),
    reportedBy: normalizeName(data.reportedBy),
    reporterUid: normalizeNullableString(data.reporterUid),
    locationAccuracyMeters: normalizeNullableNumber(
      data.locationAccuracyMeters
    ),
    locationSource: normalizeReportLocationSource(data.locationSource),
    reporterDistanceMeters: getReporterDistance(data, latitude, longitude),

    verificationStatus: normalizeVerificationStatus(data.verificationStatus),
    verificationCount: normalizeCount(data.verificationCount),
    disputeCount: normalizeCount(data.disputeCount),
    evidenceCount: normalizeCount(data.evidenceCount),
    replyCount: normalizeCount(data.replyCount),
    accurateCount: normalizeCount(data.accurateCount),
    inaccurateCount: normalizeCount(data.inaccurateCount),
    verifiedBy: normalizeStringArray(data.verifiedBy),
    disputedBy: normalizeStringArray(data.disputedBy),

    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    latestActivityAt: toDate(data.latestActivityAt),
    latestCommunityUpdateType: normalizeCommunityUpdateType(
      data.latestCommunityUpdateType
    ),
    latestCommunityUpdateAt: toDate(data.latestCommunityUpdateAt),
    latestAccuracyVoteAt: toDate(data.latestAccuracyVoteAt),
    conditionUpdateCount: normalizeCount(data.conditionUpdateCount),
    clearedBy: normalizeStringArray(data.clearedBy),

    resolvedImageUri: normalizeNullableString(data.resolvedImageUri),
    resolutionNote: normalizeNullableString(data.resolutionNote),
    resolvedBy: normalizeName(data.resolvedBy),
    resolvedByActorKey: normalizeNullableString(data.resolvedByActorKey),
    resolvedAt: toDate(data.resolvedAt),

    moderationStatus: normalizeModerationStatus(data.moderationStatus),
    moderationReason: normalizeNullableString(data.moderationReason),
    moderatedBy: normalizeNullableString(data.moderatedBy),
    moderatedAt: toDate(data.moderatedAt),
  };
};

export const mapVerificationDocument = (
  snapshot: QueryDocumentSnapshot<DocumentData>,
  reportId: string
): IncidentVerification => {
  const data = snapshot.data();

  return {
    id: snapshot.id,
    reportId,
    verificationType: normalizeVerificationType(data.verificationType),
    conditionStatus: normalizeConditionStatus(data.conditionStatus),
    note: normalizeNullableString(data.note) ?? "",
    imageUri: normalizeNullableString(data.imageUri) ?? "",
    distanceFromIncidentMeters: normalizeNullableNumber(
      data.distanceFromIncidentMeters
    ),
    userName: normalizeName(data.userName),
    actorKey: normalizeNullableString(data.actorKey) ?? "",
    createdAt: toDate(data.createdAt),
  };
};

export const mapReplyDocument = (
  snapshot: QueryDocumentSnapshot<DocumentData>,
  reportId: string
): IncidentReply => {
  const data = snapshot.data();

  return {
    id: snapshot.id,
    reportId,
    message: normalizeNullableString(data.message) ?? "",
    imageUri: normalizeNullableString(data.imageUri),
    parentReplyId: normalizeNullableString(data.parentReplyId),
    replyToUserName: normalizeNullableString(data.replyToUserName),
    updateType: normalizeCommunityUpdateType(data.updateType),
    moderationStatus: normalizeModerationStatus(data.moderationStatus),
    userName: normalizeName(data.userName),
    actorKey: normalizeNullableString(data.actorKey) ?? "",
    createdAt: toDate(data.createdAt),
  };
};
export const mapIncidentContentReportDocument = (
  snapshot: QueryDocumentSnapshot<DocumentData>
): IncidentContentReport => {
  const data = snapshot.data();

  return {
    id: snapshot.id,
    targetType:
      data.targetType === "incident_reply"
        ? "incident_reply"
        : "incident_report",
    targetId: normalizeNullableString(data.targetId) ?? "",
    reportId: normalizeNullableString(data.reportId) ?? "",
    reason:
      data.reason === "false_information" ||
      data.reason === "harmful_content" ||
      data.reason === "spam" ||
      data.reason === "privacy_issue" ||
      data.reason === "inappropriate_image" ||
      data.reason === "other"
        ? data.reason
        : "other",
    note: normalizeNullableString(data.note),
    status:
      data.status === "reviewed" || data.status === "dismissed"
        ? data.status
        : "open",
    actorKey: normalizeNullableString(data.actorKey) ?? "",
    userName: normalizeName(data.userName),
    reviewedBy: normalizeNullableString(data.reviewedBy),
    reviewedAt: toDate(data.reviewedAt),
    createdAt: toDate(data.createdAt),
  };
};

export const mapAccuracyVoteDocument = (
  snapshot: QueryDocumentSnapshot<DocumentData>,
  reportId: string
): IncidentAccuracyVote => {
  const data = snapshot.data();

  return {
    id: snapshot.id,
    reportId,
    voteType: normalizeAccuracyVoteType(data.voteType),
    proximityStatus: normalizeProximityStatus(data.proximityStatus),
    distanceFromIncidentMeters:
      normalizeNullableNumber(data.distanceFromIncidentMeters) ?? 0,
    locationAccuracyMeters:
      normalizeNullableNumber(data.locationAccuracyMeters) ?? 0,
    actorKey: normalizeNullableString(data.actorKey) ?? "",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
};
