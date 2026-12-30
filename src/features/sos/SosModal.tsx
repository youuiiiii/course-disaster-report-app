import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/ui/AppButton";
import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { radius, shadow, spacing } from "../../theme/layout";
import { typography } from "../../theme/typography";

const EMERGENCY_NUMBER = "112";

type SosModalProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * Opens the phone's dialer with 112. It never sends anything to other users,
 * so it must never say that it does.
 */
export default function SosModal({ visible, onClose }: SosModalProps) {
  const { t } = useI18n();
  const [dialFailed, setDialFailed] = useState(false);

  useEffect(() => {
    if (visible) {
      setDialFailed(false);
    }
  }, [visible]);

  const openDialer = async () => {
    try {
      setDialFailed(false);
      await Linking.openURL(`tel:${EMERGENCY_NUMBER}`);
    } catch {
      setDialFailed(true);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropPressArea}
          onPress={onClose}
          accessible={false}
        />

        <View style={styles.bottomSheet} accessibilityViewIsModal>
          <View style={styles.headerBox}>
            <Ionicons name="call" size={32} color={colors.danger} />
            <Text style={styles.title} accessibilityRole="header">
              {t("sos.title")}
            </Text>
          </View>

          <Text style={styles.number} selectable>
            {EMERGENCY_NUMBER}
          </Text>

          <Text style={styles.description}>{t("sos.description")}</Text>

          {dialFailed ? (
            <Text style={styles.error} accessibilityRole="alert">
              {t("sos.dialFailed", { number: EMERGENCY_NUMBER })}
            </Text>
          ) : null}

          <AppButton
            title={t("sos.call", { number: EMERGENCY_NUMBER })}
            variant="danger"
            size="lg"
            fullWidth
            onPress={openDialer}
            leftIcon={
              <Ionicons name="call" size={20} color={colors.textInverse} />
            }
          />

          <AppButton
            title={t("common.close")}
            variant="ghost"
            size="lg"
            fullWidth
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  backdropPressArea: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius["3xl"],
    borderTopRightRadius: radius["3xl"],
    padding: spacing["2xl"],
    gap: spacing.md,
    alignItems: "center",
    ...shadow.floating,
  },
  headerBox: {
    alignItems: "center",
  },
  title: {
    ...typography.title,
    color: colors.text,
    marginTop: spacing.sm,
  },
  number: {
    fontSize: 48,
    fontWeight: "900",
    color: colors.dangerDark,
  },
  description: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center",
  },
  error: {
    ...typography.body,
    color: colors.dangerDark,
    textAlign: "center",
  },
});
