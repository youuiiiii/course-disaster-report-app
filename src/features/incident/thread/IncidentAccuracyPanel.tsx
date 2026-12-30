import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, spacing } from "../../../theme/layout";
import type { IncidentAccuracyVoteType } from "../../../types/incident";

type IncidentAccuracyPanelProps = {
  accurateCount: number;
  inaccurateCount: number;
  currentUserVote: IncidentAccuracyVoteType | null;
  isOwnIncident: boolean;
  submitting: boolean;
  onVote: (voteType: IncidentAccuracyVoteType) => void;
};

/** Asks if the report was right, not if the incident is over. */
export default function IncidentAccuracyPanel({
  accurateCount,
  inaccurateCount,
  currentUserVote,
  isOwnIncident,
  submitting,
  onVote,
}: IncidentAccuracyPanelProps) {
  const { t } = useI18n();
  const disabled = isOwnIncident || submitting;

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.title}>{t("incident.accuracy.title")}</Text>
        <Text style={styles.subtitle}>
          {t(
            isOwnIncident
              ? "incident.accuracy.own"
              : "incident.accuracy.subtitle"
          )}
        </Text>
      </View>

      <View style={styles.actions}>
        <AccuracyButton
          label={t("incident.accuracy.yes")}
          count={accurateCount}
          iconName="thumbs-up"
          active={currentUserVote === "accurate"}
          disabled={disabled}
          color={colors.success}
          onPress={() => onVote("accurate")}
        />

        <AccuracyButton
          label={t("incident.accuracy.no")}
          count={inaccurateCount}
          iconName="thumbs-down"
          active={currentUserVote === "inaccurate"}
          disabled={disabled}
          color={colors.danger}
          onPress={() => onVote("inaccurate")}
        />
      </View>
    </View>
  );
}

function AccuracyButton({
  label,
  count,
  iconName,
  active,
  disabled,
  color,
  onPress,
}: {
  label: string;
  count: number;
  iconName: keyof typeof Ionicons.glyphMap;
  active: boolean;
  disabled: boolean;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled || active}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      style={({ pressed }) => [
        styles.voteButton,
        active && {
          borderColor: color,
          backgroundColor: color,
        },
        pressed && styles.pressed,
        disabled && !active && styles.disabled,
      ]}
    >
      <Ionicons
        name={iconName}
        size={18}
        color={active ? colors.textInverse : colors.textSoft}
      />

      <Text
        style={[
          styles.voteLabel,
          active && { color: colors.textInverse },
        ]}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.voteCount,
          active && { color: colors.textInverse },
        ]}
      >
        {count}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: colors.textMuted,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  voteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
  },
  pressed: {
    opacity: 0.84,
  },
  disabled: {
    opacity: 0.6,
  },
  voteLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.textMuted,
  },
  voteCount: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.textSoft,
  },
});
