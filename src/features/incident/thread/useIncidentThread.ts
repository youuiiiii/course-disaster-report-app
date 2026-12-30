import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useEffect, useMemo, useState } from "react";
import { Linking } from "react-native";

import { useAuth } from "../../../contexts/AuthContext";
import { useI18n } from "../../../i18n";
import { uploadImageAsync } from "../../../services/cloudinaryService";
import {
  createIncidentReply,
  submitIncidentAccuracyVote,
  subscribeToIncidentAccuracyVotes,
  subscribeToIncidentReplies,
  subscribeToIncidentVerifications,
} from "../../../services/incidentService";
import type {
  CommunityUpdateType,
  IncidentAccuracyVote,
  IncidentAccuracyVoteType,
  IncidentReply,
  IncidentReport,
  IncidentVerification,
} from "../../../types/incident";
import { NEAR_INCIDENT_METERS } from "../../../utils/communityRules";
import { showMessage } from "../../../utils/dialog";
import { getDistanceInMeters } from "../../../utils/geo";
import { requestCurrentPosition } from "../../../utils/location";
import { pickPhotos, takePhoto } from "../../../utils/photos";
import { useRequireVerifiedEmail } from "../hooks/useRequireVerifiedEmail";

export type NearbyCheckStatus =
  | "idle"
  | "checking"
  | "no_permission"
  | "location_off"
  | "too_far"
  | "failed"
  | "success";

const SUCCESS_MESSAGE_MS = 1200;

export function useIncidentThread(incident: IncidentReport | null) {
  const { user } = useAuth();
  const { t } = useI18n();
  const requireVerifiedEmail = useRequireVerifiedEmail();
  const reportId = incident?.id ?? null;

  const [verifications, setVerifications] = useState<IncidentVerification[]>([]);
  const [replies, setReplies] = useState<IncidentReply[]>([]);
  const [accuracyVotes, setAccuracyVotes] = useState<IncidentAccuracyVote[]>([]);
  const [loadingThread, setLoadingThread] = useState(true);

  const [replyText, setReplyText] = useState("");
  const [replyImageUri, setReplyImageUri] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<IncidentReply | null>(null);
  const [updateType, setUpdateType] =
    useState<CommunityUpdateType>("additional_info");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [voteSubmitting, setVoteSubmitting] = useState(false);
  const [nearbyCheck, setNearbyCheck] = useState<NearbyCheckStatus>("idle");

  // Depends on the id only: the report itself changes with every vote.
  useEffect(() => {
    if (!reportId) {
      return;
    }

    setLoadingThread(true);

    const logError = (error: Error) => console.error("Thread error:", error);
    const unsubscribers = [
      subscribeToIncidentVerifications(reportId, setVerifications, logError),
      subscribeToIncidentAccuracyVotes(reportId, setAccuracyVotes, logError),
      subscribeToIncidentReplies(
        reportId,
        (items) => {
          setReplies(items);
          setLoadingThread(false);
        },
        (error) => {
          logError(error);
          setLoadingThread(false);
        }
      ),
    ];

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [reportId]);

  const isOwnIncident = Boolean(user && incident?.reporterUid === user.uid);

  const currentUserVote = useMemo(() => {
    return (
      accuracyVotes.find((item) => item.actorKey === user?.uid)?.voteType ?? null
    );
  }, [accuracyVotes, user?.uid]);

  // "Safe now" already says something, so it can be sent without a text.
  const isConditionUpdate = !replyingTo && updateType !== "additional_info";
  const replyIsValid =
    replyText.trim().length >= 3 || Boolean(replyImageUri) || isConditionUpdate;

  /** Returns the distance, or null after telling the user what is wrong. */
  const checkNearby = async (
    target: IncidentReport
  ): Promise<{ distance: number; accuracy: number } | null> => {
    setNearbyCheck("checking");

    if (!(await Location.hasServicesEnabledAsync())) {
      setNearbyCheck("location_off");
      return null;
    }

    const position = await requestCurrentPosition();

    if (!position) {
      setNearbyCheck("no_permission");
      return null;
    }

    const distance = Math.round(getDistanceInMeters(position, target));

    if (distance > NEAR_INCIDENT_METERS) {
      setNearbyCheck("too_far");
      return null;
    }

    return { distance, accuracy: Math.round(position.accuracyMeters ?? 0) };
  };

  const showSuccess = () => {
    setNearbyCheck("success");
    setTimeout(() => {
      setNearbyCheck((current) => (current === "success" ? "idle" : current));
    }, SUCCESS_MESSAGE_MS);
    Haptics.selectionAsync().catch(() => {});
  };

  const submitVote = async (voteType: IncidentAccuracyVoteType) => {
    if (
      !incident ||
      !user ||
      isOwnIncident ||
      voteSubmitting ||
      currentUserVote === voteType
    ) {
      return;
    }

    try {
      setVoteSubmitting(true);

      if (!(await requireVerifiedEmail())) {
        return;
      }

      const nearby = await checkNearby(incident);

      if (!nearby) {
        return;
      }

      await submitIncidentAccuracyVote({
        reportId: incident.id,
        voteType,
        proximityStatus: "near_incident",
        distanceFromIncidentMeters: nearby.distance,
        locationAccuracyMeters: nearby.accuracy,
        actorKey: user.uid,
      });

      showSuccess();
    } catch (error) {
      console.error("Vote error:", error);
      setNearbyCheck("failed");
    } finally {
      setVoteSubmitting(false);
    }
  };

  const submitReply = async () => {
    if (!incident || !user || !replyIsValid || replySubmitting) {
      return;
    }

    try {
      setReplySubmitting(true);

      if (isConditionUpdate) {
        if (
          !(await requireVerifiedEmail()) ||
          !(await checkNearby(incident))
        ) {
          return;
        }
      }

      const text = replyText.trim();
      const fallbackText = isConditionUpdate
        ? t(`thread.update.${updateType}.label`)
        : t("incident.replyComposer.photoOnly");

      await createIncidentReply({
        reportId: incident.id,
        message: text.length >= 3 ? text : fallbackText,
        imageUri: replyImageUri
          ? await uploadImageAsync(replyImageUri, "incident-images")
          : null,
        // Replies are one level deep, so answering a reply answers its parent.
        parentReplyId: replyingTo?.parentReplyId ?? replyingTo?.id ?? null,
        replyToUserName: replyingTo?.userName ?? null,
        updateType: isConditionUpdate ? updateType : "additional_info",
        userName: user.displayName,
        actorKey: user.uid,
      });

      setReplyText("");
      setReplyImageUri(null);
      setReplyingTo(null);
      setUpdateType("additional_info");

      if (isConditionUpdate) {
        showSuccess();
      }
    } catch (error) {
      console.error("Reply error:", error);
      setNearbyCheck("idle");
      showMessage(
        t("incident.replyComposer.failed.title"),
        t("incident.replyComposer.failed.message")
      );
    } finally {
      setReplySubmitting(false);
    }
  };

  return {
    verifications,
    replies,
    loadingThread,
    isOwnIncident,

    currentUserVote,
    voteSubmitting,
    submitVote,

    replyText,
    setReplyText,
    replyImageUri,
    setReplyImageUri,
    replyingTo,
    setReplyingTo,
    updateType,
    setUpdateType,
    replyIsValid,
    replySubmitting,
    submitReply,
    takeReplyPhoto: async () => {
      setReplyImageUri((await takePhoto(t)) ?? replyImageUri);
    },
    pickReplyPhoto: async () => {
      setReplyImageUri((await pickPhotos(t))[0] ?? replyImageUri);
    },

    nearbyCheck,
    closeNearbyCheck: () => setNearbyCheck("idle"),
    openSettings: () => {
      Linking.openSettings().catch(() => {});
    },
  };
}
