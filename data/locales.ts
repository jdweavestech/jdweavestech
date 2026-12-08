/*
 * Language helpers, kept apart from the content so code that runs in the browser (the
 * language picker, the nav, the assistant) can use them without loading every translation.
 */

/** English lives at / and is the source; the others live at /es, /de, /fr and /ja. */
export const LOCALES = ["en", "es", "de", "fr", "ja"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Each language's name, written in that language, for the language picker. */
export const LOCALE_NAMES: Record<Locale, string> = {
    en: "English",
    es: "Español",
    de: "Deutsch",
    fr: "Français",
    ja: "日本語",
};

export function isLocale(value: string): value is Locale {
    return (LOCALES as readonly string[]).includes(value);
}

/** The path prefix for a language: "" for English, "/es" for Spanish. */
export function localePrefix(locale: Locale): string {
    return locale === DEFAULT_LOCALE ? "" : `/${locale}`;
}
