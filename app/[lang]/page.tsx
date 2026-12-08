import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomePage } from "@/components/pages/HomePage";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "@/data/content";
import { pageMetadata } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

// Every language except English (which lives at /) is built ahead of time; anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
    return LOCALES.filter((l) => l !== DEFAULT_LOCALE).map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { lang } = await params;
    return isLocale(lang) ? pageMetadata("/", lang) : {};
}

export default async function LocaleHome({ params }: Props) {
    const { lang } = await params;
    if (!isLocale(lang) || lang === DEFAULT_LOCALE) notFound();
    return <HomePage locale={lang} />;
}
