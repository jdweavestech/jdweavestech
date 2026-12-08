import { promises as fs } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdminEnabled } from "@/lib/admin/validate";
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

export default async function AdminPage() {
    if (!isAdminEnabled()) notFound();
    // Read the file fresh on every visit, so the editor always starts from what's on disk.
    const text = await fs.readFile(path.join(process.cwd(), "data", "content.json"), "utf8");
    return <Editor initial={JSON.parse(text) as JsonObject} />;
}
