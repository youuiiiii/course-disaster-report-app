import { useEffect, useMemo, useState } from "react";

import { useAuth } from "../../../contexts/AuthContext";
import { useIncidents } from "../../../contexts/IncidentsContext";
import { useI18n } from "../../../i18n";
import { uploadImageAsync } from "../../../services/cloudinaryService";
import { confirm, showMessage } from "../../../utils/dialog";
import { getSeverity } from "../../../utils/incidentStatus";
import { pickPhotos } from "../../../utils/photos";

export const NAME_MIN_LENGTH = 3;

const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

export const useProfileScreen = () => {
  const { user, logout, updateUserProfile } = useAuth();
  const { myIncidents } = useIncidents();
  const { t } = useI18n();

  const displayName =
    user?.displayName || user?.email?.split("@")[0] || t("home.defaultName");
  const photoURL = user?.photoURL ?? null;

  const [saving, setSaving] = useState(false);
  const [draftName, setDraftName] = useState(displayName);

  useEffect(() => {
    setDraftName(displayName);
  }, [displayName]);

  const stats = useMemo(() => {
    return {
      total: myIncidents.length,
      active: myIncidents.filter((item) => item.status === "active").length,
      resolved: myIncidents.filter((item) => item.status === "resolved").length,
      urgent: myIncidents.filter((item) => getSeverity(item) === "high").length,
    };
  }, [myIncidents]);

  const save = async (changes: { displayName?: string; photoURL?: string }) => {
    try {
      setSaving(true);
      await updateUserProfile(changes);
      return true;
    } catch (error) {
      console.error("Update profile error:", error);
      showMessage(t("action.failed.title"), t("action.failed.message"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const changePhoto = async () => {
    const [uri] = await pickPhotos(t);

    if (!uri) {
      return;
    }

    try {
      setSaving(true);
      await save({ photoURL: await uploadImageAsync(uri, "profile-images") });
    } catch (error) {
      console.error("Profile photo error:", error);
      showMessage(t("photo.failed.title"), t("photo.failed.message"));
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = async () => {
    const confirmed = await confirm({
      title: t("profile.logout.title"),
      message: t("profile.logout.message"),
      confirmLabel: t("profile.action.logout"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });

    if (confirmed) {
      // The tabs send people without a login back to the login screen.
      await logout();
    }
  };

  return {
    saving,
    displayName,
    initials: getInitials(displayName),
    email: user?.email ?? "-",
    photoURL,
    draftName,
    setDraftName,
    stats,
    saveName: () => save({ displayName: draftName.trim() }),
    changePhoto,
    confirmLogout,
  };
};
