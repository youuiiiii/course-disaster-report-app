import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import AppButton from "../../components/ui/AppButton";
import AppCard from "../../components/ui/AppCard";
import AppScreen from "../../components/ui/AppScreen";
import { useAuth } from "../../contexts/AuthContext";
import { useIncidents } from "../../contexts/IncidentsContext";
import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { showMessage } from "../../utils/dialog";
import { formatDistance, getNearestIncident } from "../../utils/geo";
import { requestCurrentPosition } from "../../utils/location";
import DeleteAccountModal from "./components/DeleteAccountModal";
import { NAME_MIN_LENGTH, useProfileScreen } from "./hooks/useProfileScreen";
import { profileStyles as styles } from "./profileStyles";

const EARTHQUAKE_ROUTE = "/earthquake" as Href;
const EDUCATION_ROUTE = "/education" as Href;
const MODERATION_ROUTE = "/moderation" as Href;
const MY_REPORTS_ROUTE = "/(tabs)/activity?filter=mine" as Href;
const NEARBY_INCIDENT_METERS = 5000;

type AppIconName = keyof typeof Ionicons.glyphMap;

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useProfileScreen();
  const { isModerator } = useAuth();
  const { incidents, offline } = useIncidents();
  const { t, language, languageOptions, setLanguage } = useI18n();
  const [isEditingName, setIsEditingName] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [checkingNearby, setCheckingNearby] = useState(false);

  const nameTooShort = profile.draftName.trim().length < NAME_MIN_LENGTH;

  const cancelEditName = () => {
    profile.setDraftName(profile.displayName);
    setIsEditingName(false);
  };

  const submitName = async () => {
    if (await profile.saveName()) {
      setIsEditingName(false);
    }
  };

  const checkNearbyIncidents = async () => {
    const title = t("profile.nearby.title");

    if (offline) {
      showMessage(title, t("offline.message"));
      return;
    }

    try {
      setCheckingNearby(true);
      const position = await requestCurrentPosition();

      if (!position) {
        showMessage(title, t("profile.nearby.noLocation"));
        return;
      }

      const { incident, distance } = getNearestIncident(position, incidents);

      showMessage(
        title,
        incident && distance !== null && distance <= NEARBY_INCIDENT_METERS
          ? t("profile.nearby.found", {
              title: incident.title,
              distance: formatDistance(distance),
            })
          : t("profile.nearby.none", {
              distance: formatDistance(NEARBY_INCIDENT_METERS),
            })
      );
    } catch {
      showMessage(title, t("profile.nearby.noLocation"));
    } finally {
      setCheckingNearby(false);
    }
  };

  return (
    <>
      <AppScreen withPadding={false} contentContainerStyle={styles.content}>
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Pressable
            onPress={profile.changePhoto}
            disabled={profile.saving}
            accessibilityRole="button"
            accessibilityLabel={t("profile.changePhoto")}
            style={({ pressed }) => [
              styles.avatar,
              pressed && styles.avatarPressed,
            ]}
          >
            {profile.photoURL ? (
              <Image
                source={{ uri: profile.photoURL }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarText}>{profile.initials}</Text>
            )}

            <View style={styles.cameraBadge}>
              {profile.saving ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="pencil" size={15} color={colors.primary} />
              )}
            </View>
          </Pressable>

          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {profile.displayName}
              </Text>
              <Pressable
                onPress={() => setIsEditingName(true)}
                accessibilityRole="button"
                accessibilityLabel={t("profile.modal.editName.title")}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.nameEditButton,
                  pressed && styles.inlineActionPressed,
                ]}
              >
                <Ionicons name="pencil" size={15} color={colors.textInverse} />
              </Pressable>
            </View>

            <Text style={styles.email} numberOfLines={1}>
              {profile.email}
            </Text>

            {isModerator ? (
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{t("profile.role.moderator")}</Text>
              </View>
            ) : null}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <StatsPanel stats={profile.stats} />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("profile.title.settings")}</Text>
            <AppCard style={styles.settingsCard} padding="none">
              <SettingsRow
                iconName="document-text-outline"
                title={t("profile.settings.history")}
                subtitle={t("profile.settings.historyDesc")}
                onPress={() => router.push(MY_REPORTS_ROUTE)}
              />
              <SettingsRow
                iconName="locate-outline"
                title={t("profile.settings.nearbyAlerts")}
                subtitle={t("profile.settings.nearbyAlertsDesc")}
                busy={checkingNearby}
                onPress={checkNearbyIncidents}
              />
              <SettingsRow
                iconName="pulse-outline"
                title={t("profile.settings.bmkg")}
                subtitle={t("profile.settings.bmkgDesc")}
                onPress={() => router.push(EARTHQUAKE_ROUTE)}
              />
              <SettingsRow
                iconName="book-outline"
                title={t("profile.settings.education")}
                subtitle={t("profile.settings.educationDesc")}
                onPress={() => router.push(EDUCATION_ROUTE)}
              />
              {isModerator ? (
                <SettingsRow
                  iconName="shield-checkmark-outline"
                  title={t("moderation.title")}
                  subtitle={t("profile.settings.moderationDesc")}
                  onPress={() => router.push(MODERATION_ROUTE)}
                />
              ) : null}
              <View style={styles.languageRow}>
                <View style={styles.settingsIcon}>
                  <Ionicons name="language-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.settingsText}>
                  <Text style={styles.settingsTitle}>{t("profile.settings.language")}</Text>
                  <Text style={styles.settingsSubtitle}>{t("profile.settings.languageDesc")}</Text>
                </View>
                <View style={styles.languageSwitch}>
                  {languageOptions.map((item) => {
                    const active = language === item.code;
                    return (
                      <Pressable
                        key={item.code}
                        onPress={() => setLanguage(item.code)}
                        accessibilityRole="radio"
                        accessibilityLabel={item.nativeLabel}
                        accessibilityState={{ checked: active }}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.languageOption,
                          active && styles.languageOptionActive,
                          pressed && styles.inlineActionPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.languageOptionText,
                            active && styles.languageOptionTextActive,
                          ]}
                        >
                          {item.code.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </AppCard>
          </View>

          <AppButton
            title={t("profile.action.logout")}
            variant="secondary"
            fullWidth
            onPress={profile.confirmLogout}
          />
          <AppButton
            title={t("deleteAccount.title")}
            variant="ghost"
            fullWidth
            onPress={() => setDeleteVisible(true)}
            textStyle={styles.dangerText}
          />
        </View>
      </AppScreen>

      <Modal
        visible={isEditingName}
        transparent
        animationType="fade"
        onRequestClose={cancelEditName}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer} accessibilityViewIsModal>
            <Text style={styles.modalTitle}>{t("profile.modal.editName.title")}</Text>
            <TextInput
              value={profile.draftName}
              onChangeText={profile.setDraftName}
              editable={!profile.saving}
              autoFocus
              maxLength={60}
              accessibilityLabel={t("profile.modal.editName.placeholder")}
              placeholder={t("profile.modal.editName.placeholder")}
              placeholderTextColor={colors.textSoft}
              style={styles.nameInput}
            />
            <Text style={styles.modalMessage}>
              {t("profile.nameHint", { count: NAME_MIN_LENGTH })}
            </Text>
            <View style={styles.modalBtnRow}>
              <AppButton
                title={t("common.cancel")}
                variant="secondary"
                onPress={cancelEditName}
                style={styles.modalButton}
              />
              <AppButton
                title={t("common.save")}
                loading={profile.saving}
                disabled={nameTooShort}
                onPress={submitName}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>

      <DeleteAccountModal
        visible={deleteVisible}
        onClose={() => setDeleteVisible(false)}
      />
    </>
  );
}

function StatsPanel({
  stats,
}: {
  stats: { total: number; active: number; resolved: number; urgent: number };
}) {
  const { t } = useI18n();
  const items = [
    { label: t("profile.stats.reports"), value: stats.total },
    { label: t("profile.stats.active"), value: stats.active },
    { label: t("profile.stats.resolved"), value: stats.resolved },
    { label: t("profile.stats.urgent"), value: stats.urgent },
  ];

  return (
    <View style={styles.statsBox}>
      {items.map((item) => (
        <View key={item.label} style={styles.statItem} accessible>
          <Text style={styles.statValue}>{item.value}</Text>
          <Text style={styles.statLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

function SettingsRow({
  iconName,
  title,
  subtitle,
  busy = false,
  onPress,
}: {
  iconName: AppIconName;
  title: string;
  subtitle: string;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [
        styles.settingsRow,
        pressed && styles.inlineActionPressed,
        busy && styles.settingsRowBusy,
      ]}
    >
      <View style={styles.settingsIcon}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons name={iconName} size={20} color={colors.primary} />
        )}
      </View>
      <View style={styles.settingsText}>
        <Text style={styles.settingsTitle}>{title}</Text>
        <Text style={styles.settingsSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.borderStrong} />
    </Pressable>
  );
}
