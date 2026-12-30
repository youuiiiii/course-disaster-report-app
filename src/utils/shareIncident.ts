import { Share } from "react-native";

import type { TFunction } from "../i18n";
import type { IncidentReport } from "../types/incident";
import { showMessage } from "./dialog";
import { getIncidentState, INCIDENT_STATE_BADGES } from "./incidentStatus";

export async function shareIncident(incident: IncidentReport, t: TFunction) {
  const message = [
    `SIGAP: ${incident.title}`,
    // People who get the link should know how sure it is.
    t(INCIDENT_STATE_BADGES[getIncidentState(incident)].label),
    "",
    incident.description,
    `https://maps.google.com/?q=${incident.latitude.toFixed(5)},${incident.longitude.toFixed(5)}`,
  ].join("\n");

  try {
    await Share.share({ message, title: incident.title });
  } catch {
    showMessage(t("action.failed.title"), t("action.failed.message"));
  }
}
