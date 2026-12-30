import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import AppScreen from "../../../components/ui/AppScreen";
import BackButton, { useGoBack } from "../../../components/ui/BackButton";
import LoadingState from "../../../components/ui/LoadingState";
import Notice from "../../../components/ui/Notice";
import StatusBadge from "../../../components/ui/StatusBadge";
import { getIncidentMeta } from "../../../constants/incident";
import { useAuth } from "../../../contexts/AuthContext";
import { getIncidentLabel, useI18n } from "../../../i18n";
import {
  deleteIncidentReport,
  reopenIncidentReport,
  subscribeToIncident,
} from "../../../services/incidentService";
import { colors } from "../../../theme/colors";
import { radius, spacing } from "../../../theme/layout";
import type { IncidentReport } from "../../../types/incident";
import { confirm, showMessage } from "../../../utils/dialog";
import { getLastActivityAt } from "../../../utils/incidentFreshness";
import {
  getIncidentState,
  getSeverity,
  INCIDENT_STATE_BADGES,
} from "../../../utils/incidentStatus";
import { shareIncident } from "../../../utils/shareIncident";
import { formatDateTime, formatRelativeTime } from "../../../utils/time";
import IncidentImageGallery from "../components/IncidentImageGallery";
import ResolveIncidentModal from "../components/ResolveIncidentModal";
import VerifyIncidentModal from "../components/VerifyIncidentModal";
import IncidentAccuracyPanel from "../thread/IncidentAccuracyPanel";
import IncidentDiscussionList from "../thread/IncidentDiscussionList";
import IncidentReplyComposer from "../thread/IncidentReplyComposer";
import IncidentTimeline from "../thread/IncidentTimeline";
import NearbyCheckModal from "../thread/NearbyCheckModal";
import ReportContentModal from "../thread/ReportContentModal";
import { useIncidentThread } from "../thread/useIncidentThread";

type OpenModal = "verify" | "resolve" | "report" | null;

export default function IncidentDetailScreen() {
  const goBack = useGoBack();
  const { id: reportId } = useLocalSearchParams<{ id: string }>();
  const { isModerator } = useAuth();
  const { t, language } = useI18n();

  const [incident, setIncident] = useState<IncidentReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);

    return subscribeToIncident(
      reportId,
      (item, fromPhone) => {
        setIncident(item);
        setOffline(fromPhone);
        setLoading(false);
      },
      () => {
        // Deleted and hidden reports can no longer be read.
        setIncident(null);
        setLoading(false);
      }
    );
  }, [reportId]);

  const thread = useIncidentThread(incident);
  const closeModal = () => setOpenModal(null);

  const runAction = async (action: () => Promise<void>) => {
    try {
      setBusy(true);
      await action();
    } catch (error) {
      console.error("Report action error:", error);
      showMessage(t("action.failed.title"), t("action.failed.message"));
    } finally {
      setBusy(false);
    }
  };

  const deleteReport = async () => {
    const confirmed = await confirm({
      title: t("incident.delete.title"),
      message: t("incident.delete.message"),
      confirmLabel: t("incident.delete.confirm"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });

    if (confirmed) {
      await runAction(async () => {
        await deleteIncidentReport(reportId);
        goBack();
      });
    }
  };

  if (loading) {
    return (
      <AppScreen scroll={false} contentContainerStyle={styles.loadingContainer}>
        <LoadingState message={t("incident.loading")} />
      </AppScreen>
    );
  }

  if (!incident) {
    return (
      <AppScreen withPadding={false} contentContainerStyle={styles.emptyContent}>
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyHero}
        >
          <BackButton color={colors.textInverse} />
          <Text style={styles.emptyTitle}>
            {t(offline ? "offline.title" : "incident.unavailable.title")}
          </Text>
        </LinearGradient>

        <View style={styles.emptyBody}>
          <Text style={styles.emptyMessage}>
            {t(offline ? "incident.unavailable.offline" : "incident.unavailable.desc")}
          </Text>
        </View>
      </AppScreen>
    );
  }

  const meta = getIncidentMeta(incident);
  const state = getIncidentState(incident);
  const badge = INCIDENT_STATE_BADGES[state];
  const isActive = incident.status === "active";
  const confirmations =
    (incident.accurateCount ?? 0) + (incident.verificationCount ?? 0);
  const disputes = (incident.inaccurateCount ?? 0) + (incident.disputeCount ?? 0);
  const address =
    incident.address ||
    `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`;

  return (
    <>
      <AppScreen
        withPadding={false}
        keyboardAvoiding
        contentContainerStyle={styles.content}
      >
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTopRow}>
            <BackButton color={colors.textInverse} />
            <Pressable
              onPress={() => shareIncident(incident, t)}
              accessibilityRole="button"
              accessibilityLabel={t("incident.share")}
              style={({ pressed }) => [
                styles.heroIconButton,
                pressed && styles.actionPressed,
              ]}
            >
              <Ionicons
                name="share-social-outline"
                size={22}
                color={colors.textInverse}
              />
            </Pressable>
          </View>

          <View style={styles.heroTitleRow}>
            <View style={[styles.heroIcon, { backgroundColor: meta.lightColor }]}>
              <Ionicons name={meta.iconName} size={31} color={meta.color} />
            </View>

            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle} accessibilityRole="header">
                {incident.title}
              </Text>

              <View style={styles.heroLocationRow}>
                <Ionicons name="location" size={14} color={colors.textInverse} />
                <Text style={styles.heroLocationText} numberOfLines={1}>
                  {address}
                </Text>
              </View>

              <StatusBadge
                label={t(badge.label)}
                variant={badge.variant}
                style={styles.badge}
              />
            </View>
          </View>
        </LinearGradient>

        {offline ? (
          <View style={styles.offline}>
            <Notice
              iconName="cloud-offline"
              title={t("offline.title")}
              message={t("offline.message")}
            />
          </View>
        ) : null}

        <IncidentImageGallery
          imageUri={incident.imageUri}
          imageUris={incident.imageUris}
        />

        <View style={styles.body}>
          {state === "disputed" ? (
            <Notice
              iconName="alert-circle"
              title={t("incident.disputed.title")}
              message={t("incident.disputed.message", { count: disputes })}
            />
          ) : null}

          {state === "stale" ? (
            <Notice
              iconName="time"
              tone="neutral"
              title={t("incident.stale.title")}
              message={t("incident.stale.message", {
                time: formatRelativeTime(getLastActivityAt(incident), t),
              })}
            />
          ) : null}

          <View style={styles.metricsRow}>
            <MetricItem icon="pricetag-outline" value={getIncidentLabel(t, incident)} />
            <MetricItem
              icon="warning-outline"
              value={t("incident.meta.severity", {
                severity: t(`incident.severity.${getSeverity(incident)}.label`),
              })}
            />
            <MetricItem
              icon="checkmark-circle-outline"
              value={t("incident.meta.confirmations", { count: confirmations })}
            />
            <MetricItem
              icon="close-circle-outline"
              value={t("incident.meta.disputes", { count: disputes })}
            />
          </View>

          <Text style={styles.description}>{incident.description}</Text>

          <Text style={styles.timeText}>
            {t("incident.meta.reportedBy", {
              name: incident.reportedBy || t("common.anonymous"),
              date: formatDateTime(incident.createdAt, t, language),
            })}
          </Text>

          {isActive && !thread.isOwnIncident ? (
            <AppButton
              title={t("incident.action.verify")}
              size="lg"
              fullWidth
              onPress={() => setOpenModal("verify")}
              leftIcon={
                <Ionicons name="camera" size={20} color={colors.textInverse} />
              }
            />
          ) : null}

          {isModerator ? (
            <AppButton
              title={t(
                isActive ? "incident.action.resolve" : "incident.action.reopen"
              )}
              variant="secondary"
              fullWidth
              loading={busy}
              onPress={() =>
                isActive
                  ? setOpenModal("resolve")
                  : runAction(() => reopenIncidentReport(incident.id))
              }
            />
          ) : null}

          <IncidentAccuracyPanel
            accurateCount={incident.accurateCount ?? 0}
            inaccurateCount={incident.inaccurateCount ?? 0}
            currentUserVote={thread.currentUserVote}
            isOwnIncident={thread.isOwnIncident}
            submitting={thread.voteSubmitting}
            onVote={thread.submitVote}
          />

          <IncidentTimeline
            incident={incident}
            verifications={thread.verifications}
            replies={thread.replies}
          />

          <View style={styles.threadBlock}>
            <IncidentDiscussionList
              replies={thread.replies}
              loading={thread.loadingThread}
              onReplyTo={thread.setReplyingTo}
            />

            <IncidentReplyComposer
              canUpdateCondition={isActive}
              updateType={thread.updateType}
              clearedCount={incident.clearedBy?.length ?? 0}
              replyText={thread.replyText}
              replyImageUri={thread.replyImageUri}
              replyingTo={thread.replyingTo}
              replySubmitting={thread.replySubmitting}
              replyIsValid={thread.replyIsValid}
              onChangeUpdateType={thread.setUpdateType}
              onChangeReplyText={thread.setReplyText}
              onTakePhoto={thread.takeReplyPhoto}
              onPickImage={thread.pickReplyPhoto}
              onRemoveImage={() => thread.setReplyImageUri(null)}
              onCancelReplyTo={() => thread.setReplyingTo(null)}
              onSubmitReply={thread.submitReply}
            />
          </View>

          {thread.isOwnIncident ? (
            <AppButton
              title={t("incident.action.delete")}
              variant="ghost"
              disabled={busy}
              onPress={deleteReport}
              textStyle={styles.dangerText}
            />
          ) : (
            <AppButton
              title={t("incident.action.reportFalse")}
              variant="ghost"
              onPress={() => setOpenModal("report")}
              textStyle={styles.dangerText}
            />
          )}
        </View>
      </AppScreen>

      <VerifyIncidentModal
        visible={openModal === "verify"}
        incident={incident}
        onClose={closeModal}
      />

      <ResolveIncidentModal
        visible={openModal === "resolve"}
        incident={incident}
        onClose={closeModal}
      />

      <ReportContentModal
        visible={openModal === "report"}
        reportId={incident.id}
        onClose={closeModal}
      />

      <NearbyCheckModal
        status={thread.nearbyCheck}
        onClose={thread.closeNearbyCheck}
        onOpenSettings={thread.openSettings}
      />
    </>
  );
}

function MetricItem({
  icon,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
}) {
  return (
    <View style={styles.metricItem}>
      <Ionicons name={icon} size={14} color={colors.textSoft} />
      <Text style={styles.metricItemValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: "center",
  },
  content: {
    paddingBottom: spacing["3xl"],
    backgroundColor: colors.surface,
  },
  hero: {
    minHeight: 164,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroIconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
  },
  heroTitle: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: "900",
    color: colors.textInverse,
  },
  heroLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  heroLocationText: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255,255,255,0.9)",
  },
  badge: {
    marginTop: spacing.sm,
  },
  offline: {
    padding: spacing.md,
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  description: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: "500",
    color: colors.text,
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  metricItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricItemValue: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
  },
  timeText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSoft,
  },
  actionPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  dangerText: {
    color: colors.dangerDark,
  },
  threadBlock: {
    marginTop: spacing.sm,
    gap: spacing.md,
  },
  emptyContent: {
    backgroundColor: colors.background,
  },
  emptyHero: {
    minHeight: 150,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    justifyContent: "space-between",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.textInverse,
  },
  emptyBody: {
    padding: spacing.xl,
  },
  emptyMessage: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: "600",
    color: colors.textMuted,
  },
});
