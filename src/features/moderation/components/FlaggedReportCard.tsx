import { Text, View } from "react-native";

import IncidentCard from "../../../components/IncidentCard";
import AppButton from "../../../components/ui/AppButton";
import AppCard from "../../../components/ui/AppCard";
import { useI18n } from "../../../i18n";
import type { IncidentReport } from "../../../types/incident";
import { moderationStyles as styles } from "../moderationStyles";

export function FlaggedReportCard({
  incident,
  busy,
  onRestore,
  onHide,
}: {
  incident: IncidentReport;
  busy: boolean;
  onRestore: () => void;
  onHide: () => void;
}) {
  const { t } = useI18n();

  return (
    <AppCard style={styles.ticketCard}>
      <IncidentCard incident={incident} />
      <Text style={styles.noteText}>{incident.description}</Text>
      <Text style={styles.ticketMeta}>
        {t("moderation.votes", {
          yes: incident.accurateCount ?? 0,
          no: incident.inaccurateCount ?? 0,
        })}
      </Text>

      <View style={styles.actionRow}>
        <AppButton
          title={t("moderation.restore")}
          variant="secondary"
          disabled={busy}
          onPress={onRestore}
          style={styles.actionButton}
        />
        <AppButton
          title={t("moderation.hide")}
          variant="danger"
          loading={busy}
          onPress={onHide}
          style={styles.actionButton}
        />
      </View>
    </AppCard>
  );
}
