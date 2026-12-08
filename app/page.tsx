import type { Metadata } from "next";
import { HomePage } from "@/components/pages/HomePage";
import { pageMetadata } from "@/lib/i18n";

export const metadata: Metadata = pageMetadata("/", "en");

export default function Home() {
    return <HomePage locale="en" />;
}
