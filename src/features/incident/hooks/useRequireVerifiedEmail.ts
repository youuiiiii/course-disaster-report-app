import { useCallback } from "react";

import { useAuth } from "../../../contexts/AuthContext";
import { useI18n } from "../../../i18n";
import { confirm, showMessage } from "../../../utils/dialog";

/**
 * Votes, verifications and condition updates can change what others see, so
 * the rules accept them only from a confirmed email address.
 */
export function useRequireVerifiedEmail() {
  const { checkEmailVerified, resendVerificationEmail } = useAuth();
  const { t } = useI18n();

  return useCallback(async (): Promise<boolean> => {
    if (await checkEmailVerified()) {
      return true;
    }

    const resend = await confirm({
      title: t("verifyEmail.title"),
      message: t("verifyEmail.message"),
      confirmLabel: t("verifyEmail.resend"),
      cancelLabel: t("common.close"),
    });

    if (resend) {
      try {
        await resendVerificationEmail();
        showMessage(t("verifyEmail.sent.title"), t("verifyEmail.sent.message"));
      } catch {
        showMessage(t("action.failed.title"), t("verifyEmail.failed"));
      }
    }

    return false;
  }, [checkEmailVerified, resendVerificationEmail, t]);
}
