import type { StatusBadgeVariant } from "../components/ui/StatusBadge";
import type { TranslationKey } from "../i18n";
import { colors } from "../theme/colors";
import type { IncidentReport, IncidentSeverity } from "../types/incident";
import { isIncidentStale } from "./incidentFreshness";

export type IncidentState =
  | "hidden"
  | "resolved"
  | "disputed"
  | "stale"
  | "confirmed"
  | "unconfirmed";

/** Doubt comes before confirmation, so a disputed report never looks sure. */
export const getIncidentState = (incident: IncidentReport): IncidentState => {
  if (incident.moderationStatus === "hidden") {
    return "hidden";
  }

  if (incident.status === "resolved") {
    return "resolved";
  }

  if (
    incident.moderationStatus === "under_review" ||
    incident.verificationStatus === "disputed"
  ) {
    return "disputed";
  }

  if (isIncidentStale(incident)) {
    return "stale";
  }

  return incident.verificationStatus === "verified"
    ? "confirmed"
    : "unconfirmed";
};

export const INCIDENT_STATE_BADGES: Record<
  IncidentState,
  { label: TranslationKey; variant: StatusBadgeVariant }
> = {
  hidden: { label: "incident.state.hidden", variant: "neutral" },
  resolved: { label: "incident.state.resolved", variant: "success" },
  disputed: { label: "incident.state.disputed", variant: "warning" },
  stale: { label: "incident.state.stale", variant: "neutral" },
  confirmed: { label: "incident.state.confirmed", variant: "danger" },
  unconfirmed: { label: "incident.state.unconfirmed", variant: "info" },
};

export const getSeverity = (incident: IncidentReport): IncidentSeverity => {
  return incident.urgencyLevel ?? incident.severity;
};

export const SEVERITY_COLORS: Record<IncidentSeverity, string> = {
  low: colors.success,
  medium: "#B45309",
  high: colors.danger,
};

export const RESOLVED_COLOR = "#64748B";

export const getMarkerColor = (incident: IncidentReport) => {
  return incident.status === "resolved"
    ? RESOLVED_COLOR
    : SEVERITY_COLORS[getSeverity(incident)];
};
