import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { getIncidentMeta } from "../constants/incident";
import { getIncidentLabel, useI18n } from "../i18n";
import { colors } from "../theme/colors";
import { radius, shadow, spacing } from "../theme/layout";
import type { IncidentReport } from "../types/incident";
import { getIncidentState, INCIDENT_STATE_BADGES } from "../utils/incidentStatus";
import { formatRelativeTime } from "../utils/time";
import StatusBadge from "./ui/StatusBadge";

type IncidentCardProps = {
  incident: IncidentReport;
  onPress?: (incident: IncidentReport) => void;
};

export default function IncidentCard({ incident, onPress }: IncidentCardProps) {
  const { t } = useI18n();
  const meta = getIncidentMeta(incident);
  const state = getIncidentState(incident);
  const badge = INCIDENT_STATE_BADGES[state];
  const address =
    incident.address ||
    `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`;

  return (
    <Pressable
      disabled={!onPress}
      onPress={() => onPress?.(incident)}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [
        styles.card,
        (state === "stale" || state === "hidden") && styles.cardDimmed,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: meta.lightColor }]}>
        <Ionicons
          name={meta.iconName}
          size={22}
          color={meta.color}
          accessibilityLabel={getIncidentLabel(t, incident)}
        />
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {incident.title}
        </Text>

        <StatusBadge label={t(badge.label)} variant={badge.variant} size="sm" />

        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={13} color={colors.textSoft} />
          <Text style={styles.locationText} numberOfLines={1}>
            {address}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={13} color={colors.textSoft} />
          <Text style={styles.timeText} numberOfLines={1}>
            {formatRelativeTime(incident.createdAt, t)}
          </Text>
        </View>
      </View>

      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color={colors.textSoft} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 94,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius["2xl"],
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.76)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...shadow.sm,
  },
  cardDimmed: {
    backgroundColor: colors.surfaceMuted,
  },
  cardPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  title: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  infoRow: {
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    fontWeight: "700",
    color: colors.infoDark,
  },
  timeText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.textSoft,
  },
});
