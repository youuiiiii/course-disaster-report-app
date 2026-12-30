import type { AppIconName } from "../../../constants/incident";
import type { TFunction, TranslationKey } from "../../../i18n";
import { colors } from "../../../theme/colors";
import type {
  CommunityUpdateType,
  IncidentConditionStatus,
  IncidentVerification,
} from "../../../types/incident";
import type { TimelineKind } from "./types";

export type CommunityUpdateMeta = {
  label: TranslationKey;
  iconName: AppIconName;
  color: string;
};

export const COMMUNITY_UPDATE_META = {
  still_happening: {
    label: "thread.update.still_happening.label",
    iconName: "radio",
    color: colors.danger,
  },
  getting_worse: {
    label: "thread.update.getting_worse.label",
    iconName: "trending-up",
    color: colors.primaryDark,
  },
  improving: {
    label: "thread.update.improving.label",
    iconName: "trending-down",
    color: colors.info,
  },
  safe_now: {
    label: "thread.update.safe_now.label",
    iconName: "checkmark-circle",
    color: colors.success,
  },
  not_found: {
    label: "thread.update.not_found.label",
    iconName: "help-circle",
    color: colors.warningDark,
  },
  additional_info: {
    label: "thread.update.additional_info.label",
    iconName: "chatbubble-ellipses",
    color: colors.textMuted,
  },
} as const satisfies Record<CommunityUpdateType, CommunityUpdateMeta>;

export function getCommunityUpdateMeta(
  updateType?: CommunityUpdateType | null
): CommunityUpdateMeta {
  return COMMUNITY_UPDATE_META[updateType ?? "additional_info"];
}

export function getVerificationLabel(
  type: IncidentVerification["verificationType"],
  t: TFunction
) {
  if (type === "valid") {
    return t("thread.verification.valid");
  }

  if (type === "invalid") {
    return t("thread.verification.invalid");
  }

  return t("thread.verification.update");
}

export function getVerificationColor(
  type: IncidentVerification["verificationType"]
) {
  if (type === "valid") {
    return colors.success;
  }

  if (type === "invalid") {
    return colors.danger;
  }

  return colors.warning;
}

export function getConditionLabel(
  conditionStatus: IncidentConditionStatus,
  t: TFunction
) {
  return t(`thread.condition.${conditionStatus}`);
}

export function getTimelineIcon(kind: TimelineKind): AppIconName {
  if (kind === "report") {
    return "document-text";
  }

  if (kind === "verification") {
    return "shield-checkmark";
  }

  if (kind === "reply") {
    return "chatbubble-ellipses";
  }

  return "checkmark-done-circle";
}
