import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, shadow, spacing } from "../../../theme/layout";
import { NEAR_INCIDENT_METERS } from "../../../utils/communityRules";
import type { NearbyCheckStatus } from "./useIncidentThread";

type NearbyCheckModalProps = {
  status: NearbyCheckStatus;
  onClose: () => void;
  onOpenSettings: () => void;
};

const LOOKS: Record<
  Exclude<NearbyCheckStatus, "idle">,
  { iconName: keyof typeof Ionicons.glyphMap; color: string }
> = {
  checking: { iconName: "location-outline", color: colors.info },
  success: { iconName: "checkmark-circle-outline", color: colors.success },
  no_permission: { iconName: "hand-left-outline", color: colors.warning },
  location_off: { iconName: "location-outline", color: colors.warning },
  too_far: { iconName: "walk-outline", color: colors.danger },
  failed: { iconName: "alert-circle-outline", color: colors.danger },
};

/** Shows how the "are you near this incident" check went. */
export default function NearbyCheckModal({
  status,
  onClose,
  onOpenSettings,
}: NearbyCheckModalProps) {
  const { t } = useI18n();

  if (status === "idle") {
    return null;
  }

  const { iconName, color } = LOOKS[status];
  const canOpenSettings = status === "no_permission" || status === "location_off";

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={[styles.iconBox, { backgroundColor: `${color}20` }]}>
            {status === "checking" ? (
              <ActivityIndicator color={color} />
            ) : (
              <Ionicons name={iconName} size={28} color={color} />
            )}
          </View>

          <Text style={styles.title} accessibilityRole="alert">
            {t(`incident.nearby.${status}.title`)}
          </Text>
          <Text style={styles.description}>
            {t(`incident.nearby.${status}.message`, {
              max: NEAR_INCIDENT_METERS,
            })}
          </Text>

          {status !== "checking" ? (
            <View style={styles.actions}>
              {canOpenSettings ? (
                <AppButton
                  title={t("common.settings")}
                  fullWidth
                  onPress={onOpenSettings}
                />
              ) : null}

              <AppButton
                title={t("common.ok")}
                variant={canOpenSettings ? "secondary" : "primary"}
                fullWidth
                onPress={onClose}
              />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.38)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    borderRadius: radius["3xl"],
    backgroundColor: colors.background,
    padding: spacing["2xl"],
    alignItems: "center",
    gap: spacing.md,
    ...shadow.floating,
  },
  iconBox: {
    width: 62,
    height: 62,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: spacing.xs,
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "500",
    color: colors.textMuted,
    textAlign: "center",
  },
  actions: {
    width: "100%",
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
});
