import { en } from "./locales/en";
import { id } from "./locales/id";
import type { LanguageCode, TranslationResources } from "./translationTypes";

export type {
  LanguageCode,
  TranslationKey,
  TranslationResources,
} from "./translationTypes";

export const DEFAULT_LANGUAGE: LanguageCode = "en";

/** Used until someone picks a language: Indonesian on an Indonesian phone. */
export const getDeviceLanguage = (): LanguageCode => {
  const { locale } = Intl.DateTimeFormat().resolvedOptions();

  return /^(id|in)\b/.test(locale) ? "id" : DEFAULT_LANGUAGE;
};

export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
}[] = [
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
  },
  {
    code: "id",
    label: "Indonesian",
    nativeLabel: "Bahasa Indonesia",
  },
];

export const translations: Record<LanguageCode, TranslationResources> = {
  en,
  id,
};
