import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import AppButton from "../../../components/ui/AppButton";
import { colors } from "../../../theme/colors";
import { radius, spacing } from "../../../theme/layout";
import type {
  CommunityUpdateType,
  IncidentReply,
} from "../../../types/incident";
import {
  CLEARED_BY_LIMIT,
  saysIncidentIsOver,
} from "../../../utils/communityRules";
import { useI18n } from "../../../i18n";

const CONDITION_OPTIONS: CommunityUpdateType[] = [
  "additional_info",
  "still_happening",
  "getting_worse",
  "improving",
  "safe_now",
  "not_found",
];

type IncidentReplyComposerProps = {
  canUpdateCondition: boolean;
  updateType: CommunityUpdateType;
  /** How many people said it is over. */
  clearedCount: number;
  replyText: string;
  replyImageUri: string | null;
  replyingTo: IncidentReply | null;
  replySubmitting: boolean;
  replyIsValid: boolean;
  onChangeUpdateType: (value: CommunityUpdateType) => void;
  onChangeReplyText: (value: string) => void;
  onTakePhoto: () => void;
  onPickImage: () => void;
  onRemoveImage: () => void;
  onCancelReplyTo: () => void;
  onSubmitReply: () => void;
};

export default function IncidentReplyComposer({
  canUpdateCondition,
  updateType,
  clearedCount,
  replyText,
  replyImageUri,
  replyingTo,
  replySubmitting,
  replyIsValid,
  onChangeUpdateType,
  onChangeReplyText,
  onTakePhoto,
  onPickImage,
  onRemoveImage,
  onCancelReplyTo,
  onSubmitReply,
}: IncidentReplyComposerProps) {
  const { t } = useI18n();
  const targetName =
    replyingTo?.userName || t("incident.replyComposer.defaultTarget");

  return (
    <View style={styles.wrapper}>
      {canUpdateCondition && !replyingTo ? (
        <View style={styles.conditionBox}>
          <Text style={styles.conditionTitle}>
            {t("incident.condition.title")}
          </Text>

          <View style={styles.conditionRow}>
            {CONDITION_OPTIONS.map((item) => {
              const active = updateType === item;

              return (
                <Pressable
                  key={item}
                  disabled={replySubmitting}
                  onPress={() => onChangeUpdateType(item)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {t(`thread.update.${item}.label`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {saysIncidentIsOver(updateType) ? (
            <Text style={styles.conditionHint}>
              {t("incident.condition.closeHint", {
                count: clearedCount,
                limit: CLEARED_BY_LIMIT,
              })}
            </Text>
          ) : null}
        </View>
      ) : null}

      {replyingTo ? (
        <View style={styles.replyingToBox}>
          <View style={styles.replyingTextGroup}>
            <Text style={styles.replyingLabel}>{t("incident.replyComposer.replyingLabel")}</Text>
            <Text style={styles.replyingName} numberOfLines={1}>
              {targetName}
            </Text>
          </View>

          <Pressable
            disabled={replySubmitting}
            onPress={onCancelReplyTo}
            accessibilityRole="button"
            accessibilityLabel={t("common.cancel")}
            hitSlop={8}
            style={({ pressed }) => [
              styles.cancelReplyButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="close" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}

      {replyImageUri ? (
        <View style={styles.imagePreviewWrapper}>
          <Image source={{ uri: replyImageUri }} style={styles.imagePreview} />

          <Pressable
            disabled={replySubmitting}
            onPress={onRemoveImage}
            accessibilityRole="button"
            accessibilityLabel={t("photo.remove")}
            hitSlop={8}
            style={({ pressed }) => [
              styles.removeImageButton,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="close" size={16} color={colors.textInverse} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.inputRow}>
        <Pressable
          disabled={replySubmitting}
          onPress={onTakePhoto}
          accessibilityRole="button"
          accessibilityLabel={t("common.camera")}
          style={({ pressed }) => [
            styles.imageButton,
            pressed && styles.pressed,
            replySubmitting && styles.disabled,
          ]}
        >
          <Ionicons name="camera-outline" size={20} color={colors.textMuted} />
        </Pressable>

        <Pressable
          disabled={replySubmitting}
          onPress={onPickImage}
          accessibilityRole="button"
          accessibilityLabel={t("common.gallery")}
          style={({ pressed }) => [
            styles.imageButton,
            pressed && styles.pressed,
            replySubmitting && styles.disabled,
          ]}
        >
          <Ionicons name="image-outline" size={20} color={colors.textMuted} />
        </Pressable>

        <TextInput
          value={replyText}
          onChangeText={onChangeReplyText}
          editable={!replySubmitting}
          accessibilityLabel={t("incident.replyComposer.placeholderComment")}
          placeholder={
            replyingTo
              ? t("incident.replyComposer.placeholderReply")
              : t("incident.replyComposer.placeholderComment")
          }
          placeholderTextColor={colors.textSoft}
          multiline
          maxLength={280}
          style={styles.input}
        />

        <AppButton
          title=""
          accessibilityLabel={t("common.send")}
          variant="primary"
          size="md"
          disabled={!replyIsValid || replySubmitting}
          loading={replySubmitting}
          onPress={onSubmitReply}
          style={styles.sendButton}
          leftIcon={
            <Ionicons name="send" size={17} color={colors.textInverse} />
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
  },
  conditionBox: {
    gap: spacing.sm,
  },
  conditionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
  },
  conditionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  conditionHint: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  chipTextActive: {
    color: colors.textInverse,
  },
  replyingToBox: {
    borderRadius: radius.xl,
    backgroundColor: colors.infoSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  replyingTextGroup: {
    flex: 1,
  },
  replyingLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.infoDark,
  },
  replyingName: {
    marginTop: 1,
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
  },
  cancelReplyButton: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  imagePreviewWrapper: {
    width: 132,
    height: 100,
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: colors.border,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  removeImageButton: {
    position: "absolute",
    right: spacing.xs,
    top: spacing.xs,
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius["2xl"],
    backgroundColor: colors.surface,
  },
  imageButton: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    maxHeight: 96,
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    color: colors.text,
    textAlignVertical: "top",
  },
  sendButton: {
    width: 42,
    height: 42,
    paddingHorizontal: 0,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
