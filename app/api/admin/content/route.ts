import { promises as fs } from "node:fs";
import path from "node:path";
import { isAdminEnabled, validateShape } from "@/lib/admin/validate";

/*
 * Local content editor API. Reads and saves data/content.json.
 * Only works under `npm run dev`; in a production build every request gets a 404.
 */

export const dynamic = "force-dynamic";

const CONTENT_FILE = path.join(process.cwd(), "data", "content.json");
const BACKUP_DIR = path.join(process.cwd(), "data", ".backups");
const BACKUPS_KEPT = 20;

function notFound() {
    return new Response("Not found", { status: 404 });
}

async function readContent(): Promise<unknown> {
    return JSON.parse(await fs.readFile(CONTENT_FILE, "utf8"));
}

export async function GET() {
    if (!isAdminEnabled()) return notFound();
    return Response.json(await readContent());
}

export async function POST(request: Request) {
    if (!isAdminEnabled()) return notFound();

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
    await fs.writeFile(path.join(BACKUP_DIR, `content-${stamp}.json`), currentText);
    const backups = (await fs.readdir(BACKUP_DIR)).filter((f) => f.startsWith("content-")).sort();
    await Promise.all(backups.slice(0, -BACKUPS_KEPT).map((f) => fs.unlink(path.join(BACKUP_DIR, f))));

    // Write to a temporary file first so a crash mid-write can't leave half a file behind.
    const tmp = `${CONTENT_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 4) + "\n");
    await fs.rename(tmp, CONTENT_FILE);

    return Response.json({ ok: true, savedAt: new Date().toISOString() });
}
