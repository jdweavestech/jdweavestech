import type { MetadataRoute } from "next";
import { LOCALES, site } from "@/data/content";
import { pathFor } from "@/lib/i18n";

/** Both pages in every language, each listing its translations for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
    const pages = [
        { path: "/", priority: 1 },
        { path: "/projects", priority: 0.7 },
    ];
    const url = (path: string) => site.url + (path === "/" ? "" : path);

    return pages.flatMap(({ path, priority }) =>
        LOCALES.map((locale) => ({
            url: url(pathFor(path, locale)),
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: locale === "en" ? priority : priority - 0.1,
            alternates: {
                languages: Object.fromEntries(LOCALES.map((l) => [l, url(pathFor(path, l))])),
            },
        })),
    );
}
