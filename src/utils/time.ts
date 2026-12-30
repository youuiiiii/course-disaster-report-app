import type { LanguageCode, TFunction } from "../i18n";

export function formatRelativeTime(date: Date | undefined, t: TFunction) {
  if (!date) {
    return t("common.time.unknown");
  }

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));

  if (minutes < 1) {
    return t("common.time.justNow");
  }

  if (minutes < 60) {
    return t("common.time.minutesAgo", { min: minutes });
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return t("common.time.hoursAgo", { hour: hours });
  }

  return t("common.time.daysAgo", { day: Math.floor(hours / 24) });
}

export function formatDateTime(
  date: Date | undefined,
  t: TFunction,
  language: LanguageCode
) {
  if (!date) {
    return t("common.time.unknown");
  }

  return date.toLocaleString(language === "id" ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
