import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectsPage } from "@/components/pages/ProjectsPage";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "@/data/content";
import { pageMetadata } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
    return LOCALES.filter((l) => l !== DEFAULT_LOCALE).map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    return isLocale(lang) ? pageMetadata("/projects", lang) : {};
}

export default async function LocaleProjects({ params }: Props) {
    const { lang } = await params;
    if (!isLocale(lang) || lang === DEFAULT_LOCALE) notFound();
    return <ProjectsPage locale={lang} />;
}
