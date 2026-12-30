import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";

import { useIncidents } from "../../../contexts/IncidentsContext";
import { getIncidentLabel, useI18n, type TranslationKey } from "../../../i18n";
import type { IncidentReport } from "../../../types/incident";

export type IncidentFilter = "all" | "active" | "resolved" | "mine";

export type IncidentSortMode = "latest" | "severity";

export const INCIDENT_FILTER_OPTIONS: readonly {
  value: IncidentFilter;
  label: TranslationKey;
}[] = [
  { value: "all", label: "incidents.filter.all" },
  { value: "active", label: "incidents.filter.active" },
  { value: "resolved", label: "incidents.filter.resolved" },
  { value: "mine", label: "incidents.filter.mine" },
];

export const useIncidentsScreen = () => {
  const { t } = useI18n();
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  const { incidents, myIncidents, loading, offline } = useIncidents();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<IncidentFilter>("all");
  const [sortMode, setSortMode] = useState<IncidentSortMode>("latest");

  useEffect(() => {
    if (filter === "mine") {
      setSelectedFilter("mine");
    }
  }, [filter]);

  const filteredIncidents = useMemo(() => {
    const words = searchQuery.trim().toLowerCase();
    const list = selectedFilter === "mine" ? myIncidents : incidents;

    const filtered = list.filter((incident) => {
      if (
        (selectedFilter === "active" || selectedFilter === "resolved") &&
        incident.status !== selectedFilter
      ) {
        return false;
      }

      return [
        incident.title,
        incident.description,
        incident.address,
        incident.reportedBy,
        getIncidentLabel(t, incident),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(words);
    });

    // Both lists already come newest first.
    return sortMode === "severity"
      ? filtered.sort((a, b) => getUrgencyScore(b) - getUrgencyScore(a))
      : filtered;
  }, [incidents, myIncidents, searchQuery, selectedFilter, sortMode, t]);

  return {
    loading,
    offline,
    filteredIncidents,
    searchQuery,
    setSearchQuery,
    selectedFilter,
    setSelectedFilter,
    sortMode,
    toggleSortMode: () =>
      setSortMode((current) => (current === "latest" ? "severity" : "latest")),
  };
};

function getUrgencyScore(incident: IncidentReport) {
  if (typeof incident.urgencyScore === "number") {
    return incident.urgencyScore;
  }

  const level = incident.urgencyLevel ?? incident.severity;

  return level === "high" ? 90 : level === "medium" ? 55 : 20;
}
