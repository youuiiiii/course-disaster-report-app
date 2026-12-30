import { useEffect, useState } from "react";
import { Modal, Text, TextInput, View } from "react-native";

import AppButton from "../../../components/ui/AppButton";
import Notice from "../../../components/ui/Notice";
import { hasPassword, useAuth } from "../../../contexts/AuthContext";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { profileStyles as styles } from "../profileStyles";

type DeleteAccountModalProps = {
  visible: boolean;
  onClose: () => void;
};

export default function DeleteAccountModal({
  visible,
  onClose,
}: DeleteAccountModalProps) {
  const { t } = useI18n();
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const needsPassword = hasPassword(user);

  useEffect(() => {
    if (visible) {
      setPassword("");
      setProblem(null);
    }
  }, [visible]);

  const submit = async () => {
    try {
      setDeleting(true);
      setProblem(null);
      await deleteAccount(needsPassword ? password : null);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;

      console.error("Delete account error:", error);
      setProblem(
        code === "auth/invalid-credential" || code === "auth/wrong-password"
          ? t("deleteAccount.wrongPassword")
          : t("deleteAccount.failed")
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={deleting ? undefined : onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContainer} accessibilityViewIsModal>
          <Text style={styles.modalTitle}>{t("deleteAccount.title")}</Text>
          <Text style={styles.modalMessage}>{t("deleteAccount.removed")}</Text>
          <Text style={styles.modalMessage}>{t("deleteAccount.kept")}</Text>

          {needsPassword ? (
            <TextInput
              value={password}
              onChangeText={setPassword}
              editable={!deleting}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              accessibilityLabel={t("deleteAccount.password")}
              placeholder={t("deleteAccount.password")}
              placeholderTextColor={colors.textSoft}
              style={styles.nameInput}
            />
          ) : (
            <Text style={styles.modalMessage}>{t("deleteAccount.google")}</Text>
          )}

          {problem ? (
            <Notice iconName="warning" tone="danger" message={problem} />
          ) : null}

          <View style={styles.modalBtnRow}>
            <AppButton
              title={t("common.cancel")}
              variant="secondary"
              disabled={deleting}
              onPress={onClose}
              style={styles.modalButton}
            />
            <AppButton
              title={t("deleteAccount.confirm")}
              variant="danger"
              loading={deleting}
              disabled={needsPassword && password.length === 0}
              onPress={submit}
              style={styles.modalButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
