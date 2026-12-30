import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { colors } from "../../../theme/colors";
import type { Coordinate, IncidentReport } from "../../../types/incident";
import { getIncidentState, getMarkerColor } from "../../../utils/incidentStatus";
import { leafletPage } from "../../../utils/leafletPage";

type OpenStreetIncidentMapProps = {
  incidents: IncidentReport[];
  userLocation: Coordinate | null;
  onIncidentPress: (incident: IncidentReport) => void;
};

const MAP_PAGE = leafletPage(`
      const incidentLayer = L.layerGroup().addTo(map);
      let userMarker = null;

      function showIncidents(incidents) {
        incidentLayer.clearLayers();
        incidents.forEach((incident) => {
          const label = document.createElement("span");
          label.textContent = incident.title;

          L.marker([incident.latitude, incident.longitude], {
            icon: icon(incident.color, incident.opacity)
          })
            .bindTooltip(label)
            .on("click", () => send(incident.id))
            .addTo(incidentLayer);
        });
      }

      function showUser(location) {
        const point = [location.latitude, location.longitude];

        if (userMarker) {
          userMarker.setLatLng(point);
          return;
        }

        userMarker = L.marker(point, { icon: icon("${colors.info}") }).addTo(map);
        map.setView(point, 14);
      }
`);

export default function OpenStreetIncidentMap({
  incidents,
  userLocation,
  onIncidentPress,
}: OpenStreetIncidentMapProps) {
  const webViewRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);

  const markers = useMemo(() => {
    return incidents.map((incident) => ({
      id: incident.id,
      title: incident.title,
      latitude: incident.latitude,
      longitude: incident.longitude,
      color: getMarkerColor(incident),
      opacity: ["stale", "disputed"].includes(getIncidentState(incident))
        ? 0.55
        : 1,
    }));
  }, [incidents]);

  useEffect(() => {
    if (ready) {
      webViewRef.current?.injectJavaScript(
        `showIncidents(${JSON.stringify(markers)}); true;`
      );
    }
  }, [markers, ready]);

  useEffect(() => {
    if (ready && userLocation) {
      webViewRef.current?.injectJavaScript(
        `showUser(${JSON.stringify(userLocation)}); true;`
      );
    }
  }, [ready, userLocation]);

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={["about:*"]}
        source={MAP_PAGE}
        onLoadEnd={() => setReady(true)}
        onMessage={(event) => {
          const id = JSON.parse(event.nativeEvent.data) as string;
          const incident = incidents.find((item) => item.id === id);

          if (incident) {
            onIncidentPress(incident);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surfaceMuted,
  },
});
