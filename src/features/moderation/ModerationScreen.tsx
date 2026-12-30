import { type Href, useRouter } from "expo-router";
import { View } from "react-native";

import AppButton from "../../components/ui/AppButton";
import AppScreen from "../../components/ui/AppScreen";
import BackButton from "../../components/ui/BackButton";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import Notice from "../../components/ui/Notice";
import SectionHeader from "../../components/ui/SectionHeader";
import { useI18n } from "../../i18n";
import { FlaggedReportCard } from "./components/FlaggedReportCard";
import { ModerationTicketCard } from "./components/ModerationTicketCard";
import { useModerationScreen } from "./hooks/useModerationScreen";
import { moderationStyles as styles } from "./moderationStyles";

const HOME_ROUTE = "/(tabs)" as Href;

export default function ModerationScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const {
    isModerator,
    checkingAccess,
    loadingTickets,
    failed,
    contentReports,
    flaggedReports,
    incidentById,
    busyId,
    dismissTicket,
    hideTicketReport,
    settleFlaggedReport,
  } = useModerationScreen();

  if (checkingAccess) {
    return (
      <AppScreen scroll={false} contentContainerStyle={styles.centerContent}>
        <LoadingState message={t("moderation.checking")} />
      </AppScreen>
    );
  }

  if (!isModerator) {
    return (
      <AppScreen contentContainerStyle={styles.content}>
        <EmptyState
          iconName="lock-closed"
          title={t("moderation.locked.title")}
          message={t("moderation.locked.message")}
        />
        <AppButton
          title={t("tabs.home")}
          variant="secondary"
          onPress={() => router.replace(HOME_ROUTE)}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen contentContainerStyle={styles.content}>
      <BackButton />

      <SectionHeader
        title={t("moderation.title")}
        subtitle={t("moderation.subtitle")}
      />

      {failed ? (
        <Notice
          iconName="warning"
          tone="danger"
          message={t("moderation.loadFailed")}
        />
      ) : null}

      {flaggedReports.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title={t("moderation.flagged.title")}
            subtitle={t("moderation.flagged.subtitle")}
          />

          {flaggedReports.map((incident) => (
            <FlaggedReportCard
              key={incident.id}
              incident={incident}
              busy={busyId === incident.id}
              onRestore={() => settleFlaggedReport(incident, "restore")}
              onHide={() => settleFlaggedReport(incident, "hide")}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader
          title={t("moderation.tickets.title")}
          subtitle={t("moderation.tickets.subtitle", {
            count: contentReports.length,
          })}
        />

        {loadingTickets ? (
          <LoadingState message={t("moderation.loading")} />
        ) : null}

        {!loadingTickets && contentReports.length === 0 && !failed ? (
          <EmptyState
            iconName="shield-checkmark-outline"
            title={t("moderation.empty.title")}
          />
        ) : null}

        {contentReports.map((ticket) => (
          <ModerationTicketCard
            key={ticket.id}
            ticket={ticket}
            incident={incidentById.get(ticket.reportId)}
            busy={busyId === ticket.id}
            onDismiss={() => dismissTicket(ticket)}
            onHide={(reason) => hideTicketReport(ticket, reason)}
          />
        ))}
      </View>
    </AppScreen>
  );
}
