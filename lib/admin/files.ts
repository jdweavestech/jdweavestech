import path from "node:path";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/data/content";

/** The content file for a language: English is data/content.json, the others data/locales/xx.json. */
export function contentFile(lang: string | null | undefined): { file: string; locale: Locale } {
    const locale: Locale = lang && isLocale(lang) ? lang : DEFAULT_LOCALE;
    const file =
        locale === DEFAULT_LOCALE
            ? path.join(process.cwd(), "data", "content.json")
            : path.join(process.cwd(), "data", "locales", `${locale}.json`);
    return { file, locale };
}
