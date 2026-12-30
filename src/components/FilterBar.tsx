import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import type { AppIconName } from "../constants/incident";
import { useI18n } from "../i18n";
import { colors } from "../theme/colors";
import { radius, spacing } from "../theme/layout";
import type { IncidentCategory } from "../types/incident";

export type MapFilterValue = "all" | IncidentCategory;

type FilterBarProps = {
  selectedFilter: MapFilterValue;
  onChange: (value: MapFilterValue) => void;
};

const MAP_FILTERS: { value: MapFilterValue; iconName: AppIconName }[] = [
  { value: "all", iconName: "layers" },
  { value: "natural_disaster", iconName: "thunderstorm-outline" },
  { value: "fire_emergency", iconName: "flame-outline" },
  { value: "accident_infrastructure", iconName: "car-outline" },
  { value: "medical_rescue", iconName: "medkit-outline" },
  { value: "security_public_order", iconName: "shield-half-outline" },
  { value: "missing_lost", iconName: "search-outline" },
  { value: "other", iconName: "help-circle-outline" },
];

export default function FilterBar({ selectedFilter, onChange }: FilterBarProps) {
  const { t } = useI18n();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {MAP_FILTERS.map((item) => {
        const active = selectedFilter === item.value;

        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={item.iconName}
              size={15}
              color={active ? colors.textInverse : colors.primaryContainer}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {t(`map.filter.${item.value}`)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  chip: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.28)",
  },
  chipActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primaryContainer,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.98 }],
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primaryContainer,
  },
  labelActive: {
    color: colors.textInverse,
  },
});
