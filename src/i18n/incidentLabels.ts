import type { IncidentCategory, IncidentSubcategory } from "../types/incident";
import type { TFunction } from "./I18nProvider";

export function getIncidentLabel(
  t: TFunction,
  incident: {
    category: IncidentCategory;
    subcategory?: IncidentSubcategory | null;
  }
) {
  return incident.subcategory
    ? t(`incident.subcategory.${incident.subcategory}.label`)
    : t(`incident.category.${incident.category}.label`);
}
