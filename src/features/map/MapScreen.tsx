import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { type Href, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import MapView from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

import FilterBar, { type MapFilterValue } from "../../components/FilterBar";
import IncidentListNotice from "../../components/IncidentListNotice";
import LoadingState from "../../components/ui/LoadingState";
import Notice from "../../components/ui/Notice";
import { googleMapsAndroidApiKey } from "../../config/env";
import { useIncidents } from "../../contexts/IncidentsContext";
import { useI18n } from "../../i18n";
import { mapStyles as styles } from "../../styles/mapStyles";
import { colors } from "../../theme/colors";
import type { IncidentReport } from "../../types/incident";
import { RESOLVED_COLOR, SEVERITY_COLORS } from "../../utils/incidentStatus";
import IncidentMapMarker from "./components/IncidentMapMarker";
import OpenStreetIncidentMap from "./components/OpenStreetIncidentMap";
import { useUserLocation } from "./hooks/useUserLocation";

const ACTIVITY_ROUTE = "/(tabs)/activity" as Href;
const canRenderNativeMap =
  Platform.OS !== "android" || Boolean(googleMapsAndroidApiKey);

const CLEAN_MAP_STYLE = [
  {
    featureType: "poi",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "transit",
    stylers: [{ visibility: "off" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#DCE7EC" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#B8D9E5" }],
  },
  {
    featureType: "landscape",
    elementType: "geometry",
    stylers: [{ color: "#EEF4F2" }],
  },
];

export default function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView | null>(null);
  const { t } = useI18n();
  const { incidents, loading } = useIncidents();
  const [selectedFilter, setSelectedFilter] = useState<MapFilterValue>("all");

  const { userLocation, region, locationDenied, focusUserLocation } =
    useUserLocation(mapRef);

  const visibleIncidents = useMemo(() => {
    return selectedFilter === "all"
      ? incidents
      : incidents.filter((incident) => incident.category === selectedFilter);
  }, [incidents, selectedFilter]);

  const openIncident = useCallback(
    (incident: IncidentReport) => {
      router.push(`/incident/${incident.id}` as Href);
    },
    [router]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <LinearGradient
          colors={colors.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>{t("map.title")}</Text>
            <Text style={styles.headerSubtitle}>
              {t("map.subtitle")}
            </Text>
          </View>

          <Pressable
            onPress={() => setSelectedFilter("all")}
            style={({ pressed }) => [
              styles.filterIconButton,
              pressed && styles.iconButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t("map.filter.clear")}
          >
            <Ionicons name="filter-outline" size={22} color={colors.textInverse} />
          </Pressable>
        </LinearGradient>

        <View style={styles.filterShell}>
          <FilterBar
            selectedFilter={selectedFilter}
            onChange={setSelectedFilter}
          />
        </View>

        <View style={styles.mapPanel}>
          {canRenderNativeMap ? (
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={region}
              customMapStyle={CLEAN_MAP_STYLE}
              showsUserLocation
              showsMyLocationButton={false}
              showsCompass={false}
              showsScale={false}
              toolbarEnabled={false}
            >
              {visibleIncidents.map((incident) => (
                <IncidentMapMarker
                  key={incident.id}
                  incident={incident}
                  onPress={openIncident}
                />
              ))}
            </MapView>
          ) : (
            <OpenStreetIncidentMap
              incidents={visibleIncidents}
              userLocation={userLocation}
              onIncidentPress={openIncident}
            />
          )}

          {loading ? (
            <View style={styles.loadingOverlay}>
              <LoadingState message={t("incidents.loading")} />
            </View>
          ) : null}

          <View style={styles.notices} pointerEvents="none">
            <IncidentListNotice />
            {locationDenied ? (
              <Notice
                iconName="location-outline"
                tone="neutral"
                message={t("map.noLocation")}
              />
            ) : null}
          </View>

          <View style={styles.mapActions}>
            <Pressable
              onPress={() => {
                if (canRenderNativeMap) {
                  focusUserLocation();
                  return;
                }

                router.push(ACTIVITY_ROUTE);
              }}
              style={({ pressed }) => [
                styles.roundActionButton,
                pressed && styles.iconButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t(
                canRenderNativeMap ? "map.focusMe" : "map.openList"
              )}
            >
              <Ionicons
                name={canRenderNativeMap ? "navigate" : "list-outline"}
                size={24}
                color={colors.primaryContainer}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.legendBar}>
          <View style={styles.legendGroup}>
            <LegendDot
              color={SEVERITY_COLORS.high}
              label={t("incident.severity.high.label")}
            />
            <LegendDot
              color={SEVERITY_COLORS.medium}
              label={t("incident.severity.medium.label")}
            />
            <LegendDot
              color={SEVERITY_COLORS.low}
              label={t("incident.severity.low.label")}
            />
            <LegendDot color={RESOLVED_COLOR} label={t("map.legend.resolved")} />
          </View>

          <View style={styles.visibleCount}>
            <Ionicons
              name="location-outline"
              size={14}
              color={colors.textSoft}
            />
            <Text style={styles.visibleCountText}>
              {t("map.count", { count: visibleIncidents.length })}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

type LegendDotProps = {
  color: string;
  label: string;
};

function LegendDot({ color, label }: LegendDotProps) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}
