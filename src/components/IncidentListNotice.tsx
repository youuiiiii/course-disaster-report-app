import { useIncidents } from "../contexts/IncidentsContext";
import { useI18n } from "../i18n";
import Notice from "./ui/Notice";

/** Says so when the list of reports is old, incomplete or missing. */
export default function IncidentListNotice() {
  const { t } = useI18n();
  const { loading, offline, failed } = useIncidents();

  if (failed) {
    return (
      <Notice
        iconName="warning"
        tone="danger"
        message={t("incidents.loadFailed")}
      />
    );
  }

  if (offline && !loading) {
    return (
      <Notice
        iconName="cloud-offline"
        title={t("offline.title")}
        message={t("offline.message")}
      />
    );
  }

  return null;
}
