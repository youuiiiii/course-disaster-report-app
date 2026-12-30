import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import AppButton from "../../../components/ui/AppButton";
import Notice from "../../../components/ui/Notice";
import { useAuth } from "../../../contexts/AuthContext";
import { useI18n } from "../../../i18n";
import { createIncidentContentReport } from "../../../services/incidentService";
import { colors } from "../../../theme/colors";
import { radius, shadow, spacing } from "../../../theme/layout";
import { typography } from "../../../theme/typography";
import type { IncidentContentReportReason } from "../../../types/incident";
import { showMessage } from "../../../utils/dialog";
import { getReasonIcon } from "../../moderation/moderationLabels";

const REASONS: IncidentContentReportReason[] = [
  "false_information",
  "harmful_content",
  "spam",
  "privacy_issue",
  "inappropriate_image",
  "other",
];

type ReportContentModalProps = {
  visible: boolean;
  reportId: string;
  onClose: () => void;
};

export default function ReportContentModal({
  visible,
  reportId,
  onClose,
}: ReportContentModalProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [selectedReason, setSelectedReason] =
    useState<IncidentContentReportReason | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedReason(null);
      setNote("");
      setFailed(false);
    }
  }, [visible]);

  const submit = async () => {
    if (!user || !selectedReason) {
      return;
    }

    try {
      setSubmitting(true);
      setFailed(false);

      await createIncidentContentReport({
        targetType: "incident_report",
        targetId: reportId,
        reportId,
        reason: selectedReason,
        note,
        actorKey: user.uid,
        userName: user.displayName,
      });

      onClose();
      showMessage(t("incident.report.sent.title"), t("incident.report.sent.message"));
    } catch (error) {
      console.error("Content report error:", error);
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropPressArea}
          disabled={submitting}
          onPress={onClose}
          accessible={false}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalWrapper}
        >
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.title}>{t("incident.report.title")}</Text>
                <Text style={styles.subtitle}>
                  {t("incident.report.subtitle")}
                </Text>
              </View>

              <Pressable
                disabled={submitting}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={t("common.close")}
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed && styles.closePressed,
                ]}
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.reasonList}>
              {REASONS.map((reason) => {
                const active = selectedReason === reason;

                return (
                  <Pressable
                    key={reason}
                    disabled={submitting}
                    onPress={() => setSelectedReason(reason)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={({ pressed }) => [
                      styles.reasonRow,
                      active && styles.reasonRowActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.reasonIcon,
                        active && styles.reasonIconActive,
                      ]}
                    >
                      <Ionicons
                        name={getReasonIcon(reason)}
                        size={19}
                        color={active ? colors.textInverse : colors.textMuted}
                      />
                    </View>

                    <View style={styles.reasonText}>
                      <Text style={styles.reasonLabel}>{t(`contentReason.${reason}.label`)}</Text>
                      <Text style={styles.reasonDescription}>
                        {t(`contentReason.${reason}.description`)}
                      </Text>
                    </View>

                    <Ionicons
                      name={active ? "checkmark-circle" : "ellipse-outline"}
                      size={21}
                      color={active ? colors.primary : colors.textSoft}
                    />
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={note}
              onChangeText={setNote}
              accessibilityLabel={t("incident.report.notePlaceholder")}
              editable={!submitting}
              placeholder={t("incident.report.notePlaceholder")}
              placeholderTextColor={colors.textSoft}
              multiline
              maxLength={280}
              style={styles.noteInput}
            />

            {failed ? (
              <Notice
                iconName="warning"
                tone="danger"
                message={t("action.failed.message")}
              />
            ) : null}

            <View style={styles.footer}>
              <AppButton
                title={t("common.cancel")}
                variant="secondary"
                size="md"
                disabled={submitting}
                onPress={onClose}
                style={styles.footerButton}
              />

              <AppButton
                title={t("common.submit")}
                variant="danger"
                size="md"
                loading={submitting}
                disabled={!selectedReason || submitting}
                onPress={submit}
                style={styles.footerButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  backdropPressArea: {
    flex: 1,
  },
  modalWrapper: {
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius["3xl"],
    borderTopRightRadius: radius["3xl"],
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.floating,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
  },
  subtitle: {
    marginTop: 3,
    ...typography.caption,
    color: colors.textMuted,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  closePressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  reasonList: {
    gap: spacing.sm,
  },
  reasonRow: {
    minHeight: 64,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  reasonRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  reasonIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  reasonIconActive: {
    backgroundColor: colors.primary,
  },
  reasonText: {
    flex: 1,
  },
  reasonLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.text,
  },
  reasonDescription: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "500",
    color: colors.textMuted,
  },
  noteInput: {
    minHeight: 88,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    color: colors.text,
    textAlignVertical: "top",
  },
  footer: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  footerButton: {
    flex: 1,
  },
});
