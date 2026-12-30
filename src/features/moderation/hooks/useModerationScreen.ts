import { useEffect, useMemo, useState } from "react";

import { useAuth } from "../../../contexts/AuthContext";
import { useIncidents } from "../../../contexts/IncidentsContext";
import { useI18n } from "../../../i18n";
import {
  dismissIncidentContentReport,
  hideIncidentReport,
  markIncidentContentReportReviewed,
  restoreIncidentReport,
  subscribeToFlaggedIncidents,
  subscribeToOpenContentReports,
} from "../../../services/incidentService";
import type {
  IncidentContentReport,
  IncidentReport,
} from "../../../types/incident";
import { confirm, showMessage } from "../../../utils/dialog";
import { getIncidentConfidence } from "../../../utils/incidentConfidence";

export function useModerationScreen() {
  const { user, loading: authLoading, roleLoading, isModerator } = useAuth();
  const { incidents } = useIncidents();
  const { t } = useI18n();

  const [contentReports, setContentReports] = useState<IncidentContentReport[]>(
    []
  );
  const [flaggedReports, setFlaggedReports] = useState<IncidentReport[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isModerator) {
      return;
    }

    const onError = (error: Error) => {
      console.error("Moderation error:", error);
      setFailed(true);
      setLoadingTickets(false);
    };
    const unsubscribeTickets = subscribeToOpenContentReports((items) => {
      setContentReports(items);
      setLoadingTickets(false);
    }, onError);
    const unsubscribeFlagged = subscribeToFlaggedIncidents(
      setFlaggedReports,
      onError
    );

    return () => {
      unsubscribeTickets();
      unsubscribeFlagged();
    };
  }, [isModerator]);

  const incidentById = useMemo(() => {
    return new Map(
      [...incidents, ...flaggedReports].map((item) => [item.id, item])
    );
  }, [incidents, flaggedReports]);

  const sortedContentReports = useMemo(() => {
    const getPriority = (ticket: IncidentContentReport) => {
      const incident = incidentById.get(ticket.reportId);
      return incident ? getIncidentConfidence(incident).reviewPriorityScore : 0;
    };

    // The query already puts the newest ticket first.
    return [...contentReports].sort((a, b) => getPriority(b) - getPriority(a));
  }, [contentReports, incidentById]);

  const reviewer = user?.displayName ?? user?.uid ?? "moderator";

  const run = async (id: string, action: () => Promise<void>) => {
    try {
      setBusyId(id);
      await action();
    } catch (error) {
      console.error("Moderation error:", error);
      showMessage(t("action.failed.title"), t("action.failed.message"));
    } finally {
      setBusyId(null);
    }
  };

  const dismissTicket = (ticket: IncidentContentReport) =>
    run(ticket.id, () =>
      dismissIncidentContentReport({
        contentReportId: ticket.id,
        reviewedBy: reviewer,
      })
    );

  const hideTicketReport = async (
    ticket: IncidentContentReport,
    reason: string
  ) => {
    const confirmed = await confirm({
      title: t("moderation.hide.title"),
      message: t("moderation.hide.message"),
      confirmLabel: t("moderation.hide"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });

    if (!confirmed) {
      return;
    }

    await run(ticket.id, async () => {
      await hideIncidentReport({
        reportId: ticket.reportId,
        reason: reason.trim() || ticket.reason,
        moderatedBy: reviewer,
      });
      await markIncidentContentReportReviewed({
        contentReportId: ticket.id,
        reviewedBy: reviewer,
      });
    });
  };

  const settleFlaggedReport = (
    incident: IncidentReport,
    decision: "restore" | "hide"
  ) =>
    run(incident.id, () =>
      decision === "restore"
        ? restoreIncidentReport({
            reportId: incident.id,
            moderatedBy: reviewer,
          })
        : hideIncidentReport({
            reportId: incident.id,
            reason: incident.moderationReason ?? "",
            moderatedBy: reviewer,
          })
    );

  return {
    isModerator,
    checkingAccess: authLoading || roleLoading,
    loadingTickets,
    failed,
    contentReports: sortedContentReports,
    flaggedReports,
    incidentById,
    busyId,
    dismissTicket,
    hideTicketReport,
    settleFlaggedReport,
  };
}
