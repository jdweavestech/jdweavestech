import { promises as fs } from "node:fs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin/validate";
import { contentFile } from "@/lib/admin/files";
import { Editor } from "./Editor";
import type { JsonObject } from "./shape";

/*
 * Local content editor: http://localhost:3000/admin while `npm run dev` runs.
 * In a production build this page is a 404, so it never exists on the live site.
 */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Content editor",
    robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ lang?: string }> };

export default async function AdminPage({ searchParams }: Props) {
    if (!isAdminEnabled()) notFound();
    // ?lang=es edits the Spanish file, and so on; no ?lang edits English.
    const { file, locale } = contentFile((await searchParams).lang);
    // Read the file fresh on every visit, so the editor always starts from what's on disk.
    const text = await fs.readFile(file, "utf8");
    return <Editor key={locale} initial={JSON.parse(text) as JsonObject} locale={locale} />;
}
