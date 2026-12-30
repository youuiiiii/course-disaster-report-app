import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { type Href, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import IncidentCard from "../../components/IncidentCard";
import IncidentListNotice from "../../components/IncidentListNotice";
import LoadingState from "../../components/ui/LoadingState";
import type { AppIconName } from "../../constants/incident";
import { useAuth } from "../../contexts/AuthContext";
import { useIncidents } from "../../contexts/IncidentsContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { colors } from "../../theme/colors";
import { radius, shadow, spacing } from "../../theme/layout";
import { typography } from "../../theme/typography";
import type { IncidentReport } from "../../types/incident";
import { getLastActivityAt } from "../../utils/incidentFreshness";
import SosModal from "../sos/SosModal";

const REPORT_ROUTE = "/(tabs)/report" as Href;
const MAPS_ROUTE = "/(tabs)/maps" as Href;
const INCIDENTS_ROUTE = "/(tabs)/activity" as Href;
const PROFILE_ROUTE = "/(tabs)/profile" as Href;
const EARTHQUAKE_ROUTE = "/earthquake" as Href;
const EDUCATION_ROUTE = "/education" as Href;

type QuickAction = {
  label: TranslationKey;
  iconName: AppIconName;
  href: Href;
  iconColor: string;
  borderColor: string;
  backgroundColor: string;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "home.quick.report",
    iconName: "megaphone",
    href: REPORT_ROUTE,
    iconColor: colors.danger,
    borderColor: "#FCA5A5",
    backgroundColor: "#FFF5F5",
  },
  {
    label: "home.quick.earthquake",
    iconName: "earth",
    href: EARTHQUAKE_ROUTE,
    iconColor: "#0EA5E9",
    borderColor: "#7DD3FC",
    backgroundColor: "#F0F9FF",
  },
  {
    label: "home.quick.education",
    iconName: "book",
    href: EDUCATION_ROUTE,
    iconColor: "#10B981",
    borderColor: "#6EE7B7",
    backgroundColor: "#ECFDF5",
  },
  {
    label: "home.quick.maps",
    iconName: "map",
    href: MAPS_ROUTE,
    iconColor: colors.info,
    borderColor: "#93C5FD",
    backgroundColor: "#EFF6FF",
  },
  {
    label: "home.quick.incident",
    iconName: "warning",
    href: INCIDENTS_ROUTE,
    iconColor: colors.warning,
    borderColor: "#FBBF24",
    backgroundColor: "#FFFBEB",
  },
  {
    label: "home.quick.profile",
    iconName: "person",
    href: PROFILE_ROUTE,
    iconColor: "#5B21B6",
    borderColor: "#C4B5FD",
    backgroundColor: "#F5F3FF",
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const { incidents, loading, offline } = useIncidents();
  const [sosVisible, setSosVisible] = useState(false);

  const dashboard = useMemo(() => {
    const today = new Date();

    return {
      today: incidents.filter((incident) =>
        isSameLocalDay(incident.createdAt, today)
      ).length,
      active: incidents.filter((incident) => incident.status === "active")
        .length,
      resolved: incidents.filter((incident) => incident.status === "resolved")
        .length,
      recent: [...incidents]
        .sort((a, b) => getActivityTime(b) - getActivityTime(a))
        .slice(0, 4),
    };
  }, [incidents]);

  const displayName = user?.displayName?.trim() || t("home.defaultName");
  const initial = displayName.charAt(0).toUpperCase();

  const openIncident = (incident: IncidentReport) => {
    router.push(`/incident/${incident.id}` as Href);
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <ScrollView
          style={styles.scroller}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroTopRow}>
              <View style={styles.identityRow}>
                <View style={styles.avatar}>
                  {user?.photoURL ? (
                    <Image source={{ uri: user.photoURL }} style={styles.avatarImage} />
                  ) : (
                    <Text style={styles.avatarInitial}>{initial}</Text>
                  )}
                </View>

                <View style={styles.welcomeCopy}>
                  <Text style={styles.welcomeText}>{t("home.hero.welcome")}</Text>
                  <Text style={styles.userName} numberOfLines={1}>
                    {displayName}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.statsRow}>
              <DashboardStat value={dashboard.today} label={t("home.stats.today")} />
              <DashboardStat value={dashboard.active} label={t("home.stats.active")} />
              <DashboardStat value={dashboard.resolved} label={t("home.stats.resolved")} />
            </View>
          </LinearGradient>

          <View style={styles.body}>
            <IncidentListNotice />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("home.section.quickActions")}</Text>
              <View style={styles.quickActionGrid}>
                {QUICK_ACTIONS.map((action) => (
                  <QuickActionButton
                    key={action.label}
                    action={action}
                    label={t(action.label)}
                    onPress={() => router.push(action.href)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>{t("home.section.recentIncidents")}</Text>
                <Pressable
                  onPress={() => router.push(INCIDENTS_ROUTE)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.seeAllButton,
                    pressed && styles.quickActionCardPressed,
                  ]}
                >
                  <Text style={styles.seeAllText}>{t("home.action.seeAll")}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.primaryContainer}
                  />
                </Pressable>
              </View>

              {loading ? (
                <View style={styles.loadingCard}>
                  <LoadingState message={t("home.loading.dashboard")} />
                </View>
              ) : dashboard.recent.length > 0 ? (
                <View style={styles.recentList}>
                  {dashboard.recent.map((incident) => (
                    <IncidentCard
                      key={incident.id}
                      incident={incident}
                      onPress={openIncident}
                    />
                  ))}
                </View>
              ) : offline ? null : (
                <View style={styles.emptyCard}>
                  <Ionicons
                    name="document-text-outline"
                    size={28}
                    color={colors.textMuted}
                  />
                  <View style={styles.emptyCopy}>
                    <Text style={styles.emptyTitle}>{t("home.empty.title")}</Text>
                    <Text style={styles.emptyText}>
                      {t("home.empty.desc")}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* SOS Floating Action Button */}
      <Pressable
        onPress={() => setSosVisible(true)}
        style={({ pressed }) => [
          styles.sosFab,
          pressed && styles.sosFabPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={t("sos.open")}
      >
        <View style={styles.sosFabInner}>
          <Ionicons name="call" size={28} color={colors.textInverse} />
        </View>
      </Pressable>

      <SosModal
        visible={sosVisible}
        onClose={() => setSosVisible(false)}
      />
    </>
  );
}

type DashboardStatProps = {
  value: number;
  label: string;
};

function DashboardStat({ value, label }: DashboardStatProps) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type QuickActionButtonProps = {
  action: QuickAction;
  label: string;
  onPress: () => void;
};

function QuickActionButton({ action, label, onPress }: QuickActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.quickActionCard,
        {
          backgroundColor: action.backgroundColor,
          borderColor: action.borderColor,
        },
        pressed && styles.quickActionCardPressed,
      ]}
    >
      <Ionicons name={action.iconName} size={25} color={action.iconColor} />
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

function getActivityTime(incident: IncidentReport) {
  return getLastActivityAt(incident)?.getTime() ?? 0;
}

function isSameLocalDay(date: Date | undefined, comparisonDate: Date) {
  if (!date) {
    return false;
  }

  return (
    date.getFullYear() === comparisonDate.getFullYear() &&
    date.getMonth() === comparisonDate.getMonth() &&
    date.getDate() === comparisonDate.getDate()
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.heroGradient[0],
  },
  scroller: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing["3xl"],
  },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing["2xl"],
    gap: spacing.xl,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  identityRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minWidth: 0,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.55)",
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.textInverse,
  },
  welcomeCopy: {
    flex: 1,
    minWidth: 0,
  },
  welcomeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "rgba(255,255,255,0.82)",
  },
  userName: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.textInverse,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    minHeight: 70,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "900",
    color: colors.textInverse,
    lineHeight: 30,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: "800",
    color: "rgba(255,255,255,0.9)",
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing["2xl"],
    gap: spacing["2xl"],
    backgroundColor: colors.background,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  quickActionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  quickActionCard: {
    width: "30%",
    minHeight: 82,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  quickActionCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.text,
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing.xs,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primaryContainer,
  },
  loadingCard: {
    minHeight: 150,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  recentList: {
    gap: spacing.md,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  emptyCopy: {
    flex: 1,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  emptyText: {
    marginTop: 2,
    ...typography.caption,
    color: colors.textMuted,
  },
  sosFab: {
    position: "absolute",
    bottom: spacing.xl,
    right: spacing.xl,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(239, 68, 68, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  sosFabInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.floating,
  },
  sosFabPressed: {
    transform: [{ scale: 0.92 }],
  },
});
