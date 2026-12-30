import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/ui/AppButton";
import AppCard from "../../components/ui/AppCard";
import AppScreen from "../../components/ui/AppScreen";
import BackButton from "../../components/ui/BackButton";
import LoadingState from "../../components/ui/LoadingState";
import SectionHeader from "../../components/ui/SectionHeader";
import StatusBadge from "../../components/ui/StatusBadge";
import { useI18n, type TFunction } from "../../i18n";
import {
  fetchRecentBmkgEarthquakes,
  type BmkgEarthquake,
} from "../../services/bmkgService";
import { colors } from "../../theme/colors";
import { radius, spacing } from "../../theme/layout";
import { typography } from "../../theme/typography";
import {
  findRecentNearbyEarthquake,
  getTsunamiStatus,
  NEARBY_EARTHQUAKE_KM,
} from "../../utils/earthquakes";
import { requestCurrentPosition } from "../../utils/location";

const MAX_OTHER_EARTHQUAKES = 10;

export default function EarthquakeDetailScreen() {
  const { t, language } = useI18n();
  const [earthquakes, setEarthquakes] = useState<BmkgEarthquake[]>([]);
  const [complete, setComplete] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [nearbyResult, setNearbyResult] = useState<{
    text: string;
    found: boolean;
  } | null>(null);

  const latest = earthquakes[0] ?? null;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);

      const result = await fetchRecentBmkgEarthquakes();
      setEarthquakes(result.earthquakes);
      setComplete(result.complete);
      setUpdatedAt(new Date());

      return result.earthquakes;
    } catch {
      setFailed(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const checkNearby = async () => {
    try {
      setChecking(true);
      setNearbyResult(null);

      const position = await requestCurrentPosition();

      if (!position) {
        setNearbyResult({ text: t("earthquake.near.noLocation"), found: false });
        return;
      }

      const latestList = await load();

      if (!latestList) {
        return;
      }

      const nearby = findRecentNearbyEarthquake(latestList, position);

      setNearbyResult(
        nearby
          ? {
              text: t("earthquake.near.found", {
                magnitude: nearby.earthquake.Magnitude ?? "-",
                distance: nearby.distanceKm,
                time: formatTime(nearby.earthquake),
              }),
              found: true,
            }
          : {
              text: t("earthquake.near.none", { distance: NEARBY_EARTHQUAKE_KM }),
              found: false,
            }
      );
    } catch {
      setNearbyResult({ text: t("earthquake.near.noLocation"), found: false });
    } finally {
      setChecking(false);
    }
  };

  return (
    <AppScreen contentContainerStyle={styles.content}>
      <BackButton />

      <SectionHeader
        title={t("earthquake.title")}
        subtitle={t("earthquake.subtitle")}
      />

      <View style={styles.refreshRow}>
        <Text style={styles.updatedText}>
          {updatedAt
            ? t("earthquake.updatedAt", {
                time: updatedAt.toLocaleTimeString(
                  language === "id" ? "id-ID" : "en-US",
                  { hour: "2-digit", minute: "2-digit" }
                ),
              })
            : ""}
        </Text>
        <AppButton
          title={t("common.refresh")}
          variant="secondary"
          size="sm"
          disabled={loading}
          onPress={load}
          leftIcon={<Ionicons name="refresh" size={16} color={colors.text} />}
        />
      </View>

      {loading && !latest ? (
        <AppCard style={styles.loadingCard}>
          <LoadingState message={t("earthquake.loading")} />
        </AppCard>
      ) : null}

      {failed || !complete ? (
        <AppCard variant="muted" style={styles.errorCard}>
          <Ionicons name="warning" size={22} color={colors.danger} />
          <Text style={styles.errorText}>
            {failed
              ? latest
                ? t("earthquake.error.stale")
                : t("earthquake.error.load")
              : t("earthquake.error.partial")}
          </Text>
        </AppCard>
      ) : null}

      {latest ? <LatestEarthquake earthquake={latest} t={t} /> : null}

      <AppCard style={styles.nearCard}>
        <Text style={styles.nearTitle}>{t("earthquake.near.title")}</Text>
        <Text style={styles.nearText}>
          {t("earthquake.near.description", { distance: NEARBY_EARTHQUAKE_KM })}
        </Text>
        <AppButton
          title={t("earthquake.near.check")}
          loading={checking}
          onPress={checkNearby}
        />
        {nearbyResult ? (
          <Text
            accessibilityRole="alert"
            style={[
              styles.nearResult,
              nearbyResult.found && { color: colors.dangerDark },
            ]}
          >
            {nearbyResult.text}
          </Text>
        ) : null}
      </AppCard>

      {earthquakes.length > 1 ? (
        <View style={styles.section}>
          <SectionHeader title={t("earthquake.others")} />

          {earthquakes
            .slice(1, MAX_OTHER_EARTHQUAKES + 1)
            .map((item, index) => (
              <AppCard
                key={`${item.DateTime ?? index}-${item.Magnitude ?? ""}`}
                style={styles.listCard}
              >
                <Text style={styles.listMagnitude}>
                  M {item.Magnitude ?? "-"}
                </Text>

                <View style={styles.listContent}>
                  <Text style={styles.listTitle} numberOfLines={2}>
                    {item.Wilayah ?? t("earthquake.unknownPlace")}
                  </Text>

                  <Text style={styles.listMeta}>
                    {formatTime(item)} - {item.Kedalaman ?? "-"}
                  </Text>
                </View>
              </AppCard>
            ))}
        </View>
      ) : null}
    </AppScreen>
  );
}

function LatestEarthquake({
  earthquake,
  t,
}: {
  earthquake: BmkgEarthquake;
  t: TFunction;
}) {
  const tsunami = getTsunamiStatus(earthquake);
  const warning = tsunami === "possible";

  return (
    <AppCard style={styles.mainCard}>
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <StatusBadge label={t("earthquake.latest")} variant="warning" size="sm" />

          <Text style={styles.location}>
            {earthquake.Wilayah ?? t("earthquake.unknownPlace")}
          </Text>
        </View>

        <LinearGradient
          colors={["#C2410C", "#7C2D12"]}
          style={styles.magnitudeBox}
        >
          <Text style={styles.magnitudeLabel}>M</Text>
          <Text style={styles.magnitudeValue}>{earthquake.Magnitude ?? "-"}</Text>
        </LinearGradient>
      </View>

      <View style={styles.infoGrid}>
        <InfoItem label={t("earthquake.date")} value={earthquake.Tanggal ?? "-"} />
        <InfoItem label={t("earthquake.time")} value={earthquake.Jam ?? "-"} />
        <InfoItem label={t("earthquake.depth")} value={earthquake.Kedalaman ?? "-"} />
        <InfoItem
          label={t("earthquake.coordinates")}
          value={earthquake.Coordinates ?? "-"}
        />
      </View>

      <AppCard style={[styles.potentialCard, warning && styles.tsunamiCard]}>
        <Ionicons
          name={warning ? "alert-circle" : "information-circle"}
          size={20}
          color={warning ? colors.textInverse : colors.info}
        />
        <View style={styles.potentialText}>
          <Text style={[styles.potentialTitle, warning && styles.warningText]}>
            {t(`earthquake.tsunami.${tsunami}`)}
          </Text>
          <Text style={[styles.potentialDescription, warning && styles.warningText]}>
            {t("earthquake.tsunami.advice")}
          </Text>
        </View>
      </AppCard>

      {earthquake.Dirasakan ? (
        <AppCard style={styles.potentialCard}>
          <Ionicons name="people" size={20} color={colors.info} />
          <View style={styles.potentialText}>
            <Text style={styles.potentialTitle}>{t("earthquake.felt")}</Text>
            <Text style={styles.potentialDescription}>
              {earthquake.Dirasakan}
            </Text>
          </View>
        </AppCard>
      ) : null}
    </AppCard>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function formatTime(earthquake: BmkgEarthquake) {
  return [earthquake.Tanggal, earthquake.Jam].filter(Boolean).join(", ") || "-";
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  loadingCard: {
    minHeight: 140,
    justifyContent: "center",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
  },
  errorText: {
    flex: 1,
    ...typography.body,
    color: colors.primaryDark,
  },
  mainCard: {
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  titleGroup: {
    flex: 1,
  },
  location: {
    marginTop: spacing.md,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: "900",
    color: colors.text,
  },
  magnitudeBox: {
    minWidth: 78,
    height: 78,
    borderRadius: radius["2xl"],
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  magnitudeLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.textInverse,
    opacity: 0.85,
  },
  magnitudeValue: {
    marginTop: 2,
    fontSize: 27,
    fontWeight: "900",
    color: colors.textInverse,
  },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  infoItem: {
    width: "48%",
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.textMuted,
  },
  infoValue: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "800",
    color: colors.text,
  },
  potentialCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  tsunamiCard: {
    backgroundColor: colors.dangerDark,
    borderColor: colors.dangerDark,
  },
  warningText: {
    color: colors.textInverse,
  },
  refreshRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  updatedText: {
    flex: 1,
    ...typography.caption,
    color: colors.textMuted,
  },
  nearCard: {
    gap: spacing.md,
  },
  nearTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },
  nearText: {
    ...typography.body,
    color: colors.textMuted,
  },
  nearResult: {
    ...typography.body,
    fontWeight: "800",
    color: colors.text,
  },
  potentialText: {
    flex: 1,
  },
  potentialTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.text,
  },
  potentialDescription: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.textMuted,
  },
  section: {
    gap: spacing.md,
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  listMagnitude: {
    minWidth: 58,
    fontSize: 15,
    fontWeight: "900",
    color: colors.dangerDark,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "900",
    color: colors.text,
  },
  listMeta: {
    marginTop: 3,
    ...typography.caption,
    color: colors.textMuted,
  },
});
