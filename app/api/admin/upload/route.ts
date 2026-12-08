import { promises as fs } from "node:fs";
import path from "node:path";
import { isAdminEnabled, safeUploadName } from "@/lib/admin/validate";

/*
 * Local image upload for the content editor. Saves into public/uploads and returns the
 * path to use in content.json. Only works under `npm run dev`.
 */

export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
    if (!isAdminEnabled()) return new Response("Not found", { status: 404 });

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
        return Response.json({ error: "Choose an image to upload." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
        return Response.json({ error: "That image is larger than 8 MB. Export a smaller version and try again." }, { status: 413 });
    }
    const name = safeUploadName(file.name, Date.now());
    if (!name) {
        return Response.json({ error: "Use a JPG, PNG, WebP, AVIF or SVG image." }, { status: 415 });
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
    return Response.json({ src: `/uploads/${name}` });
}
