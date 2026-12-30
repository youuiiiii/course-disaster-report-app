import { StyleSheet, TextInput, View, Text } from "react-native";

import SectionHeader from "../../../components/ui/SectionHeader";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, shadow, spacing } from "../../../theme/layout";

type ReportDetailsFieldsProps = {
  description: string;
  required: boolean;
  disabled?: boolean;
  onChangeDescription: (value: string) => void;
};

export default function ReportDetailsFields({
  description,
  required,
  disabled = false,
  onChangeDescription,
}: ReportDetailsFieldsProps) {
  const { t } = useI18n();

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t("report.details.title")}
        subtitle={t(
          required ? "report.details.required" : "report.details.optional"
        )}
      />

      <View style={styles.inputContainer}>
        <View style={styles.labelRow}>
          <Text style={styles.labelText}>{t("report.details.note")}</Text>
          <Text style={styles.charCounter}>
            {description.length}/500
          </Text>
        </View>
        <TextInput
          value={description}
          onChangeText={onChangeDescription}
          editable={!disabled}
          accessibilityLabel={t("report.details.note")}
          placeholder={t(
            required
              ? "report.details.placeholderMissing"
              : "report.details.placeholder"
          )}
          placeholderTextColor={colors.textSoft}
          multiline
          maxLength={500}
          textAlignVertical="top"
          style={[styles.input, styles.textArea]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  inputContainer: {
    gap: spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  labelText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  charCounter: {
    fontSize: 11,
    color: colors.textSoft,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
    ...shadow.card,
  },
  textArea: {
    minHeight: 100,
    lineHeight: 20,
  },
});
