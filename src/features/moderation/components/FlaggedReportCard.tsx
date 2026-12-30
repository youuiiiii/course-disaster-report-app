import { Text, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import AppCard from "../../../components/ui/AppCard";
import StatusBadge from "../../../components/ui/StatusBadge";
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
  return (
    <AppCard style={styles.ticketCard}>
      <View style={styles.previewBox}>
        <Text style={styles.previewLabel}>Voted down by the community</Text>

        <Text style={styles.previewTitle} numberOfLines={2}>
          {incident.title}
        </Text>

        <Text style={styles.previewDescription} numberOfLines={3}>
          {incident.description || "No description provided."}
        </Text>

        <View style={styles.previewMetaRow}>
          <StatusBadge
            label={`${incident.accurateCount ?? 0} accurate`}
            variant="success"
            size="sm"
          />
          <StatusBadge
            label={`${incident.inaccurateCount ?? 0} inaccurate`}
            variant="danger"
            size="sm"
          />
        </View>
      </View>

      <View style={styles.actionRow}>
        <AppButton
          title="Restore"
          variant="secondary"
          size="md"
          disabled={busy}
          onPress={onRestore}
          style={styles.actionButton}
        />

        <AppButton
          title="Hide"
          variant="danger"
          size="md"
          loading={busy}
          disabled={busy}
          onPress={onHide}
          style={styles.actionButton}
        />
      </View>
    </AppCard>
  );
}
