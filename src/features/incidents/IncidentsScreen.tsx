import { type Href, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import IncidentCard from "../../components/IncidentCard";
import IncidentListNotice from "../../components/IncidentListNotice";
import AppScreen from "../../components/ui/AppScreen";
import EmptyState from "../../components/ui/EmptyState";
import LoadingState from "../../components/ui/LoadingState";
import { useI18n } from "../../i18n";
import { spacing } from "../../theme/layout";
import type { IncidentReport } from "../../types/incident";
import IncidentsHeader from "./components/IncidentsHeader";
import { useIncidentsScreen } from "./hooks/useIncidentsScreen";

export default function IncidentsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const {
    loading,
    offline,
    filteredIncidents,
    searchQuery,
    setSearchQuery,
    selectedFilter,
    setSelectedFilter,
    sortMode,
    toggleSortMode,
  } = useIncidentsScreen();

  const openIncident = (incident: IncidentReport) => {
    router.push(`/incident/${incident.id}` as Href);
  };

  if (loading) {
    return (
      <AppScreen scroll={false} contentContainerStyle={styles.loadingContainer}>
        <LoadingState message={t("incidents.loading")} />
      </AppScreen>
    );
  }

  return (
    <AppScreen withPadding={false}>
      <IncidentsHeader
        searchQuery={searchQuery}
        selectedFilter={selectedFilter}
        sortMode={sortMode}
        resultCount={filteredIncidents.length}
        onSearchChange={setSearchQuery}
        onFilterChange={setSelectedFilter}
        onToggleSort={toggleSortMode}
      />

      <View style={styles.body}>
        <IncidentListNotice />

        {filteredIncidents.length === 0 && !offline ? (
          <EmptyState
            title={t("incidents.empty.title")}
            message={t("incidents.empty.message")}
          />
        ) : null}

        {filteredIncidents.map((incident) => (
          <IncidentCard
            key={incident.id}
            incident={incident}
            onPress={openIncident}
          />
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
});
