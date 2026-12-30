import { IMPACT_QUESTION_OPTIONS } from "../../../constants/reportTaxonomy";
import type { TFunction } from "../../../i18n";
import type {
  Coordinate,
  IncidentCategory,
  IncidentImpactAnswers,
  IncidentReport,
  IncidentSubcategory,
} from "../../../types/incident";
import { getDistanceInMeters } from "../../../utils/geo";

export const DUPLICATE_CHECK_RADIUS_METERS = 150;
export const DESCRIPTION_MIN_LENGTH = 10;

/** What the reporter wrote, or a short summary of the impact questions. */
export function buildDescription({
  text,
  kindLabel,
  impactAnswers,
  t,
}: {
  text: string;
  kindLabel: string;
  impactAnswers: IncidentImpactAnswers;
  t: TFunction;
}) {
  if (text) {
    return text;
  }

  const impacts = IMPACT_QUESTION_OPTIONS.filter(
    (item) => impactAnswers[item.value] === true
  ).map((item) => t(item.labelKey));

  return impacts.length > 0
    ? t("report.autoDescription.impact", {
        kind: kindLabel,
        impacts: impacts.join(", "),
      })
    : t("report.autoDescription.plain", { kind: kindLabel });
}

/** The closest active report of the same kind, if there is one right here. */
export function findDuplicate(
  incidents: IncidentReport[],
  report: Coordinate & {
    category: IncidentCategory;
    subcategory: IncidentSubcategory;
  }
): { incident: IncidentReport; distanceMeters: number } | null {
  const [closest] = incidents
    .filter(
      (incident) =>
        incident.status === "active" &&
        incident.category === report.category &&
        (!incident.subcategory || incident.subcategory === report.subcategory)
    )
    .map((incident) => ({
      incident,
      distanceMeters: getDistanceInMeters(report, incident),
    }))
    .filter((item) => item.distanceMeters <= DUPLICATE_CHECK_RADIUS_METERS)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return closest ?? null;
}
