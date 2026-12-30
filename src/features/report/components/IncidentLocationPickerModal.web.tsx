import { Modal, StyleSheet, Text, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, spacing } from "../../../theme/layout";
import { typography } from "../../../theme/typography";

/** The map needs a phone. The web preview only says so. */
export default function IncidentLocationPickerModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <Modal visible={visible} transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.panel}>
          <Text style={styles.message}>{t("web.noMap")}</Text>
          <AppButton title={t("common.close")} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    padding: spacing.xl,
  },
  panel: {
    width: "100%",
    maxWidth: 430,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    gap: spacing.md,
  },
  message: {
    ...typography.body,
    color: colors.text,
  },
});
