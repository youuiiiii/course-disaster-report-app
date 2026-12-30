import type { Ionicons } from "@expo/vector-icons";

import type {
  IncidentCategory,
  IncidentSubcategory,
} from "../types/incident";

export type AppIconName = keyof typeof Ionicons.glyphMap;

export const VERIFICATION_DISTANCE_METERS = 80;

/** How a report looks in the app. The names are in src/i18n. */
export type IncidentMeta = {
  iconName: AppIconName;
  color: string;
  lightColor: string;
};

const CATEGORIES: Record<IncidentCategory, IncidentMeta> = {
  natural_disaster: { iconName: "earth", color: "#2F5C50", lightColor: "#E2ECE9" },
  fire_emergency: { iconName: "flame", color: "#B83230", lightColor: "#FADCDA" },
  accident_infrastructure: { iconName: "construct", color: "#705C30", lightColor: "#F5ECD7" },
  security_public_order: { iconName: "shield", color: "#8D1B1B", lightColor: "#FCEAE8" },
  medical_rescue: { iconName: "medkit", color: "#4A7C59", lightColor: "#E2ECE3" },
  missing_lost: { iconName: "search", color: "#6A5320", lightColor: "#F5ECD7" },
  other: { iconName: "help-circle", color: "#74796E", lightColor: "#ECE9E5" },
};

const SUBCATEGORIES: Record<
  IncidentSubcategory,
  IncidentMeta & { category: IncidentCategory }
> = {
  flood: {
    category: "natural_disaster",
    iconName: "water",
    color: "#2F5C50",
    lightColor: "#E2ECE9",
  },
  earthquake: {
    category: "natural_disaster",
    iconName: "pulse",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  landslide: {
    category: "natural_disaster",
    iconName: "trail-sign",
    color: "#5E4D2B",
    lightColor: "#F0ECE4",
  },
  volcanic_eruption: {
    category: "natural_disaster",
    iconName: "flame",
    color: "#B83230",
    lightColor: "#FADCDA",
  },
  strong_wind: {
    category: "natural_disaster",
    iconName: "cloudy",
    color: "#74796E",
    lightColor: "#ECE9E5",
  },
  tsunami: {
    category: "natural_disaster",
    iconName: "radio",
    color: "#1B3B32",
    lightColor: "#D1E3DF",
  },
  fire: {
    category: "fire_emergency",
    iconName: "flame",
    color: "#B83230",
    lightColor: "#FADCDA",
  },
  building_fire: {
    category: "fire_emergency",
    iconName: "home",
    color: "#B83230",
    lightColor: "#FADCDA",
  },
  vehicle_fire: {
    category: "fire_emergency",
    iconName: "car-sport",
    color: "#8D1B1B",
    lightColor: "#FADCDA",
  },
  land_fire: {
    category: "fire_emergency",
    iconName: "flame",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  electrical_fire: {
    category: "fire_emergency",
    iconName: "flash",
    color: "#8D6B1E",
    lightColor: "#FDF5E2",
  },
  traffic_accident: {
    category: "accident_infrastructure",
    iconName: "car-sport",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  fallen_tree: {
    category: "accident_infrastructure",
    iconName: "leaf",
    color: "#4A7C59",
    lightColor: "#E2ECE3",
  },
  road_block: {
    category: "accident_infrastructure",
    iconName: "trail-sign",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  damaged_road: {
    category: "accident_infrastructure",
    iconName: "construct",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  fallen_power_line: {
    category: "accident_infrastructure",
    iconName: "flash",
    color: "#8D6B1E",
    lightColor: "#FDF5E2",
  },
  collapsed_building: {
    category: "accident_infrastructure",
    iconName: "business",
    color: "#705C30",
    lightColor: "#F5ECD7",
  },
  crime: {
    category: "security_public_order",
    iconName: "shield",
    color: "#8D1B1B",
    lightColor: "#FCEAE8",
  },
  theft: {
    category: "security_public_order",
    iconName: "lock-closed",
    color: "#8D1B1B",
    lightColor: "#FCEAE8",
  },
  brawl: {
    category: "security_public_order",
    iconName: "people",
    color: "#8D1B1B",
    lightColor: "#FCEAE8",
  },
  risky_crowd: {
    category: "security_public_order",
    iconName: "people",
    color: "#704A8D",
    lightColor: "#F5EAFE",
  },
  mob_violence: {
    category: "security_public_order",
    iconName: "people-circle",
    color: "#8D1B1B",
    lightColor: "#FCEAE8",
  },
  public_disturbance: {
    category: "security_public_order",
    iconName: "megaphone",
    color: "#704A8D",
    lightColor: "#F5EAFE",
  },
  medical: {
    category: "medical_rescue",
    iconName: "medkit",
    color: "#4A7C59",
    lightColor: "#E2ECE3",
  },
  fainted_person: {
    category: "medical_rescue",
    iconName: "person",
    color: "#4A7C59",
    lightColor: "#E2ECE3",
  },
  work_accident: {
    category: "medical_rescue",
    iconName: "hammer",
    color: "#4A7C59",
    lightColor: "#E2ECE3",
  },
  drowning: {
    category: "medical_rescue",
    iconName: "water",
    color: "#4A7C59",
    lightColor: "#E2ECE3",
  },
  evacuation_needed: {
    category: "medical_rescue",
    iconName: "alert-circle",
    color: "#B83230",
    lightColor: "#FADCDA",
  },
  missing_person: {
    category: "missing_lost",
    iconName: "person-outline",
    color: "#6A5320",
    lightColor: "#F5ECD7",
  },
  missing_item: {
    category: "missing_lost",
    iconName: "bag-handle-outline",
    color: "#6A5320",
    lightColor: "#F5ECD7",
  },
  missing_vehicle: {
    category: "missing_lost",
    iconName: "car-outline",
    color: "#6A5320",
    lightColor: "#F5ECD7",
  },
  other_incident: {
    category: "other",
    iconName: "help-circle",
    color: "#74796E",
    lightColor: "#ECE9E5",
  },
};

export const isIncidentCategory = (value: string): value is IncidentCategory => {
  return Object.prototype.hasOwnProperty.call(CATEGORIES, value);
};

export const isIncidentSubcategory = (value: string): value is IncidentSubcategory => {
  return Object.prototype.hasOwnProperty.call(SUBCATEGORIES, value);
};

export const getCategoryBySubcategory = (
  subcategory: IncidentSubcategory
): IncidentCategory => {
  return SUBCATEGORIES[subcategory].category;
};

export const getIncidentMeta = (incident: {
  category: IncidentCategory;
  subcategory?: IncidentSubcategory | null;
}): IncidentMeta => {
  return incident.subcategory
    ? SUBCATEGORIES[incident.subcategory]
    : CATEGORIES[incident.category];
};
