import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import AppCard from "../../../components/ui/AppCard";
import IncidentCard from "../../../components/IncidentCard";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import type {
  IncidentContentReport,
  IncidentReport,
} from "../../../types/incident";
import { getIncidentConfidence } from "../../../utils/incidentConfidence";
import { getReasonIcon } from "../moderationLabels";
import { moderationStyles as styles } from "../moderationStyles";

const SIGNALS = ["location", "community", "evidence", "freshness"] as const;

export function ModerationTicketCard({
  ticket,
  incident,
  busy,
  onDismiss,
  onHide,
}: {
  ticket: IncidentContentReport;
  incident?: IncidentReport;
  busy: boolean;
  onDismiss: () => void;
  onHide: (reason: string) => void;
}) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const confidence = incident ? getIncidentConfidence(incident) : null;

  return (
    <AppCard style={styles.ticketCard}>
      <View style={styles.ticketHeader}>
        <View style={styles.reasonIcon}>
          <Ionicons
            name={getReasonIcon(ticket.reason)}
            size={20}
            color={colors.dangerDark}
          />
        </View>

        <View style={styles.ticketTitleGroup}>
          <Text style={styles.ticketTitle}>
            {t(`contentReason.${ticket.reason}.label`)}
          </Text>
          <Text style={styles.ticketMeta} numberOfLines={1}>
            {t("moderation.reportedBy", {
              name: ticket.userName || t("common.anonymous"),
            })}
          </Text>
        </View>
      </View>

      {ticket.note ? <Text style={styles.noteText}>{ticket.note}</Text> : null}

      {incident && confidence ? (
        <>
          <IncidentCard incident={incident} />

          <Text style={styles.confidenceLabel}>
            {t("moderation.signals", { score: confidence.score })}
          </Text>
          {SIGNALS.map((signal) => (
            <View key={signal} style={styles.progressBarRow}>
              <Text style={styles.progressLabel}>
                {t(`moderation.signal.${signal}`)}
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${confidence.components[signal]}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressValue}>
                {confidence.components[signal]}%
              </Text>
            </View>
          ))}

          <TextInput
            value={reason}
            onChangeText={setReason}
            editable={!busy}
            accessibilityLabel={t("moderation.reason")}
            placeholder={t("moderation.reason")}
            placeholderTextColor={colors.textSoft}
            multiline
            maxLength={280}
            style={styles.reasonInput}
          />
        </>
      ) : (
        <Text style={styles.noteText}>{t("moderation.gone")}</Text>
      )}

      <View style={styles.actionRow}>
        <AppButton
          title={t("moderation.dismiss")}
          variant="secondary"
          disabled={busy}
          onPress={onDismiss}
          style={styles.actionButton}
        />

        {incident ? (
          <AppButton
            title={t("moderation.hide")}
            variant="danger"
            loading={busy}
            onPress={() => onHide(reason)}
            style={styles.actionButton}
          />
        ) : null}
      </View>
    </AppCard>
  );
}
