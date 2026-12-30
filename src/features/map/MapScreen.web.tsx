import { type Href, useRouter } from "expo-router";
import { StyleSheet } from "react-native";

import AppButton from "../../components/ui/AppButton";
import AppScreen from "../../components/ui/AppScreen";
import EmptyState from "../../components/ui/EmptyState";
import { useI18n } from "../../i18n";
import { spacing } from "../../theme/layout";

const INCIDENTS_ROUTE = "/(tabs)/activity" as Href;

/** The map needs a phone. The web preview only says so. */
export default function MapScreen() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <AppScreen scroll={false} contentContainerStyle={styles.content}>
      <EmptyState
        iconName="map-outline"
        title={t("map.title")}
        message={t("web.noMap")}
      />
      <AppButton
        title={t("map.openList")}
        onPress={() => router.push(INCIDENTS_ROUTE)}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: "center",
    gap: spacing.md,
  },
});
