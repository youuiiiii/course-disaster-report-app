import { StyleSheet } from "react-native";

import { colors } from "../../theme/colors";
import { radius, spacing } from "../../theme/layout";
import { typography } from "../../theme/typography";

export const moderationStyles = StyleSheet.create({
  centerContent: {
    justifyContent: "center",
  },
  content: {
    gap: spacing["2xl"],
  },
  header: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
  },
  section: {
    gap: spacing.md,
  },
  loadingCard: {
    minHeight: 120,
    justifyContent: "center",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderColor: "#FECACA",
  },
  errorText: {
    flex: 1,
    ...typography.caption,
    color: colors.primaryDark,
  },
  ticketCard: {
    gap: spacing.md,
  },
  ticketHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  reasonIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  ticketTitleGroup: {
    flex: 1,
  },
  ticketTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  ticketMeta: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
    color: colors.textMuted,
  },
  noteText: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
    color: colors.textMuted,
  },
  confidenceLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.text,
  },
  progressBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 2,
  },
  progressLabel: {
    width: 70,
    fontSize: 10,
    fontWeight: "700",
    color: colors.textSoft,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressValue: {
    width: 30,
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    textAlign: "right",
  },
  reasonInput: {
    minHeight: 76,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
    color: colors.text,
    textAlignVertical: "top",
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
