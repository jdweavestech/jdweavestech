import type { Metadata } from "next";
import { plain } from "@/components/ui/Rich";
import { LOCALES, getContent, localePrefix, type Locale } from "@/data/content";

/** Open Graph wants a region with the language. */
const OG_LOCALE: Record<Locale, string> = {
    en: "en_US",
    es: "es_ES",
    de: "de_DE",
    fr: "fr_FR",
    ja: "ja_JP",
};

/** The address of a page in a language: ("/projects", "es") gives "/es/projects". */
export function pathFor(path: string, locale: Locale) {
    const prefix = localePrefix(locale);
    if (path === "/") return prefix || "/";
    return prefix + path;
}

/**
 * Search metadata for one page in one language: title, description, the canonical address,
 * and hreflang links to the same page in every other language (plus x-default for English).
 */
export function pageMetadata(path: "/" | "/projects", locale: Locale): Metadata {
    const c = getContent(locale);
    const title = path === "/" ? c.site.title : `${plain(c.projects.heading)} | ${c.site.name}`;
    const description = path === "/" ? c.site.description : plain(c.projects.intro);
    const languages: Record<string, string> = { "x-default": pathFor(path, "en") };
    for (const l of LOCALES) languages[l] = pathFor(path, l);

    return {
        title,
        description,
        alternates: { canonical: pathFor(path, locale), languages },
        openGraph: {
            type: "website",
            url: pathFor(path, locale),
            title,
            description,
            siteName: c.site.name,
            locale: OG_LOCALE[locale],
            alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
        },
        twitter: { card: "summary_large_image", title, description },
    };
}
