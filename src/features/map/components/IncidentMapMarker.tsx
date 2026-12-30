import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Marker } from "react-native-maps";

import { getIncidentMeta } from "../../../constants/incident";
import { getIncidentLabel, useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius } from "../../../theme/layout";
import type { IncidentReport } from "../../../types/incident";
import { getIncidentState, getMarkerColor } from "../../../utils/incidentStatus";

type IncidentMapMarkerProps = {
  incident: IncidentReport;
  onPress: (incident: IncidentReport) => void;
};

function IncidentMapMarker({ incident, onPress }: IncidentMapMarkerProps) {
  const { t } = useI18n();
  const meta = getIncidentMeta(incident);

  const markerColor = getMarkerColor(incident);
  const state = getIncidentState(incident);

  return (
    <Marker
      identifier={incident.id}
      coordinate={{
        latitude: incident.latitude,
        longitude: incident.longitude,
      }}
      anchor={{ x: 0.5, y: 1 }}
      centerOffset={{ x: 0, y: -18 }}
      title={incident.title}
      description={getIncidentLabel(t, incident)}
      onPress={() => onPress(incident)}
    >
      <View
        style={[
          styles.markerWrap,
          (state === "stale" || state === "disputed") && styles.markerDimmed,
        ]}
      >
        <View style={[styles.markerBubble, { backgroundColor: markerColor }]}>
          <Ionicons name={meta.iconName} size={19} color={colors.textInverse} />
        </View>
        <View style={[styles.markerStem, { backgroundColor: markerColor }]} />
      </View>
    </Marker>
  );
}

export default memo(IncidentMapMarker);

const styles = StyleSheet.create({
  markerWrap: {
    alignItems: "center",
  },
  markerDimmed: {
    opacity: 0.55,
  },
  markerBubble: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 7,
    elevation: 5,
  },
  markerStem: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    marginTop: -2,
    borderWidth: 1,
    borderColor: colors.surface,
  },
});
