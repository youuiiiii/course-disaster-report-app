import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { WebView } from "react-native-webview";

import AppButton from "../../../components/ui/AppButton";
import { googleMapsAndroidApiKey } from "../../../config/env";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, shadow, spacing } from "../../../theme/layout";
import { typography } from "../../../theme/typography";
import type { Coordinate } from "../../../types/incident";
import { leafletPage } from "../../../utils/leafletPage";

type IncidentLocationPickerModalProps = {
  visible: boolean;
  /** Where the pin starts. Without it the map opens on Jakarta with no pin. */
  initialCoordinate: Coordinate | null;
  onClose: () => void;
  onConfirm: (coordinate: Coordinate) => void;
};

const JAKARTA: Coordinate = { latitude: -6.2, longitude: 106.816666 };

export default function IncidentLocationPickerModal({
  visible,
  initialCoordinate,
  onClose,
  onConfirm,
}: IncidentLocationPickerModalProps) {
  const { t } = useI18n();
  const [pin, setPin] = useState<Coordinate | null>(initialCoordinate);

  useEffect(() => {
    if (visible) {
      setPin(initialCoordinate);
    }
  }, [initialCoordinate, visible]);

  const handleSave = () => {
    if (!pin) return;

    onConfirm(pin);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.titleGroup}>
            <Text style={styles.title}>{t("report.location.picker.title")}</Text>
            <Text style={styles.subtitle}>
              {t("report.location.picker.subtitle")}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        {Platform.OS === "android" && !googleMapsAndroidApiKey ? (
          <LeafletPicker start={initialCoordinate} onChange={setPin} />
        ) : (
          <MapView
            style={styles.map}
            initialRegion={{
              ...(initialCoordinate ?? JAKARTA),
              latitudeDelta: initialCoordinate ? 0.006 : 0.2,
              longitudeDelta: initialCoordinate ? 0.006 : 0.2,
            }}
            onPress={(event) => setPin(event.nativeEvent.coordinate)}
          >
            {pin ? (
              <Marker
                coordinate={pin}
                draggable
                pinColor={colors.primary}
                title={t("report.location.title")}
                onDragEnd={(event) => setPin(event.nativeEvent.coordinate)}
              />
            ) : null}
          </MapView>
        )}

        <View style={styles.footer}>
          <Text style={styles.coordinateText}>
            {pin
              ? `${pin.latitude.toFixed(6)}, ${pin.longitude.toFixed(6)}`
              : t("report.location.picker.noPin")}
          </Text>

          <View style={styles.actions}>
            <AppButton
              title={t("common.cancel")}
              variant="secondary"
              onPress={onClose}
              style={styles.actionButton}
            />
            <AppButton
              title={t("report.location.picker.save")}
              disabled={!pin}
              onPress={handleSave}
              style={styles.actionButton}
              leftIcon={
                <Ionicons name="checkmark" size={17} color={colors.textInverse} />
              }
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function LeafletPicker({
  start,
  onChange,
}: {
  start: Coordinate | null;
  onChange: (coordinate: Coordinate) => void;
}) {
  // Only the start position goes in the page, so moving the pin never reloads it.
  const page = useMemo(() => leafletPage(pickerScript(start)), [start]);

  return (
    <WebView
      originWhitelist={["about:*"]}
      source={page}
      onMessage={(event) => onChange(JSON.parse(event.nativeEvent.data))}
      style={styles.map}
    />
  );
}

const pickerScript = (start: Coordinate | null) => `
      const start = ${JSON.stringify(
        start && { latitude: start.latitude, longitude: start.longitude }
      )};
      let marker = null;

      function movePin(point) {
        if (!marker) {
          marker = L.marker(point, {
            draggable: true,
            icon: icon("${colors.primary}")
          }).addTo(map);
          marker.on("dragend", () => report(marker.getLatLng()));
        } else {
          marker.setLatLng(point);
        }
      }

      function report(point) {
        send({ latitude: point.lat, longitude: point.lng });
      }

      if (start) {
        map.setView([start.latitude, start.longitude], 16);
        movePin([start.latitude, start.longitude]);
      }

      map.on("click", (event) => {
        movePin(event.latlng);
        report(event.latlng);
      });
`;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing["3xl"],
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  map: {
    flex: 1,
  },
  footer: {
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadow.floating,
  },
  coordinateText: {
    ...typography.caption,
    textAlign: "center",
    color: colors.textMuted,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
});
