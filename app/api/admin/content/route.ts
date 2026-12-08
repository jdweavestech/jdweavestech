import { promises as fs } from "node:fs";
import path from "node:path";
import { isAdminEnabled, validateShape } from "@/lib/admin/validate";
import { contentFile } from "@/lib/admin/files";

/*
 * Local content editor API. Reads and saves data/content.json (English) or, with ?lang=es,
 * data/locales/es.json. Only works under `npm run dev`; in a production build every request
 * gets a 404.
 */

export const dynamic = "force-dynamic";

const BACKUP_DIR = path.join(process.cwd(), "data", ".backups");
const BACKUPS_KEPT = 20;

function notFound() {
    return new Response("Not found", { status: 404 });
}

export async function GET(request: Request) {
    if (!isAdminEnabled()) return notFound();
    const { file } = contentFile(new URL(request.url).searchParams.get("lang"));
    return Response.json(JSON.parse(await fs.readFile(file, "utf8")));
}

export async function POST(request: Request) {
    if (!isAdminEnabled()) return notFound();
    const { file: CONTENT_FILE, locale } = contentFile(new URL(request.url).searchParams.get("lang"));

    let next: unknown;
    try {
        next = await request.json();
    } catch {
        return Response.json({ errors: ["The editor sent something that isn't valid JSON."] }, { status: 400 });
    }

    const currentText = await fs.readFile(CONTENT_FILE, "utf8");
    const errors = validateShape(JSON.parse(currentText), next);
    if (errors.length > 0) return Response.json({ errors }, { status: 422 });

    // Keep a copy of the version being replaced, and only the most recent few.
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    await fs.writeFile(path.join(BACKUP_DIR, `content-${locale}-${stamp}.json`), currentText);
    const backups = (await fs.readdir(BACKUP_DIR)).filter((f) => f.startsWith("content-")).sort();
    await Promise.all(backups.slice(0, -BACKUPS_KEPT).map((f) => fs.unlink(path.join(BACKUP_DIR, f))));

    // Write to a temporary file first so a crash mid-write can't leave half a file behind.
    const tmp = `${CONTENT_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 4) + "\n");
    await fs.rename(tmp, CONTENT_FILE);

    return Response.json({ ok: true, savedAt: new Date().toISOString() });
}
