import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "../../theme/colors";
import { radius, spacing } from "../../theme/layout";
import { typography } from "../../theme/typography";

type NoticeProps = {
  iconName: keyof typeof Ionicons.glyphMap;
  title?: string;
  message: string;
  tone?: "warning" | "danger" | "neutral";
};

const TONES = {
  warning: { background: colors.warningSoft, text: colors.warningDark },
  danger: { background: colors.dangerSoft, text: colors.dangerDark },
  neutral: { background: colors.surfaceContainer, text: colors.text },
};

/** Something people must know before they trust what is on the screen. */
export default function Notice({
  iconName,
  title,
  message,
  tone = "warning",
}: NoticeProps) {
  const { background, text } = TONES[tone];

  return (
    <View
      accessible
      accessibilityRole="alert"
      style={[styles.box, { backgroundColor: background }]}
    >
      <Ionicons name={iconName} size={20} color={text} />
      <View style={styles.textGroup}>
        {title ? <Text style={[styles.title, { color: text }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: text }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "900",
  },
  message: {
    ...typography.caption,
  },
});
