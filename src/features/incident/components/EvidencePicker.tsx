import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import AppCard from "../../../components/ui/AppCard";
import SectionHeader from "../../../components/ui/SectionHeader";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { spacing } from "../../../theme/layout";
import { typography } from "../../../theme/typography";

type EvidencePickerProps = {
  imageUri: string | null;
  disabled?: boolean;
  onTakePhoto: () => void;
  onPickFromGallery: () => void;
  onRemoveImage: () => void;
};

export default function EvidencePicker({
  imageUri,
  disabled = false,
  onTakePhoto,
  onPickFromGallery,
  onRemoveImage,
}: EvidencePickerProps) {
  const { t } = useI18n();

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t("evidence.photo")}
        subtitle={t("evidence.photoHint")}
      />

      {imageUri ? (
        <AppCard padding="none" style={styles.imageCard}>
          <Image source={{ uri: imageUri }} style={styles.image} />

          <View style={styles.imageFooter}>
            <View style={styles.imageInfo}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.success}
              />
              <Text style={styles.imageText}>{t("evidence.photoSelected")}</Text>
            </View>

            <AppButton
              title={t("photo.remove")}
              variant="ghost"
              size="sm"
              disabled={disabled}
              onPress={onRemoveImage}
              textStyle={styles.removeText}
            />
          </View>
        </AppCard>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          title={t("common.camera")}
          variant="primary"
          size="md"
          disabled={disabled}
          onPress={onTakePhoto}
          leftIcon={
            <Ionicons name="camera" size={18} color={colors.textInverse} />
          }
          style={styles.actionButton}
        />

        <AppButton
          title={t("common.gallery")}
          variant="secondary"
          size="md"
          disabled={disabled}
          onPress={onPickFromGallery}
          leftIcon={<Ionicons name="image" size={18} color={colors.text} />}
          style={styles.actionButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  imageCard: {
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: 210,
    resizeMode: "cover",
    backgroundColor: colors.border,
  },
  imageFooter: {
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  imageInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  imageText: {
    flex: 1,
    ...typography.caption,
    color: colors.textMuted,
  },
  removeText: {
    color: colors.dangerDark,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
