/*
 * Checks used by the local content editor. Kept free of imports so it runs both in Next.js
 * and directly under `node --test`.
 */

type Kind = "string" | "number" | "boolean" | "array" | "object" | "null";

function kindOf(value: unknown): Kind {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    const t = typeof value;
    if (t === "string" || t === "number" || t === "boolean") return t;
    return "object";
}

function join(path: string, key: string): string {
    return path ? `${path}.${key}` : key;
}

/**
 * Builds the shape array items are checked against: for objects, every key seen in any item
 * (so optional keys are allowed but unknown ones are not), each with an example value.
 */
function itemTemplate(items: unknown[]): unknown {
    const first = items[0];
    if (kindOf(first) !== "object") return first;
    const merged: Record<string, unknown> = {};
    for (const item of items) {
        if (kindOf(item) !== "object") continue;
        for (const [key, value] of Object.entries(item as Record<string, unknown>)) {
            if (!(key in merged)) merged[key] = value;
        }
    }
    return merged;
}

/**
 * Compares the edited content with the current content and lists every place where the
 * structure no longer matches. An empty list means it is safe to save.
 * Outside arrays, objects must keep exactly the same keys. Inside arrays, items may grow or
 * shrink and may leave out optional keys, but each key and value must match what the array
 * already holds.
 */
export function validateShape(current: unknown, next: unknown, path = "", insideArray = false): string[] {
    const expected = kindOf(current);
    const actual = kindOf(next);
    const where = path || "content";
    if (expected !== actual) {
        return [`${where} should be ${expected === "array" ? "a list" : `a ${expected}`}, not ${actual === "array" ? "a list" : `a ${actual}`}.`];
    }

    if (expected === "array") {
        const currentItems = current as unknown[];
        const nextItems = next as unknown[];
        // An empty list gives nothing to compare against; the type check at build time covers it.
        if (currentItems.length === 0) return [];
        const template = itemTemplate(currentItems);
        return nextItems.flatMap((item, i) => validateShape(template, item, `${path}[${i}]`, true));
    }

    if (expected === "object") {
        const cur = current as Record<string, unknown>;
        const nxt = next as Record<string, unknown>;
        const errors: string[] = [];
        for (const key of Object.keys(nxt)) {
            if (!(key in cur)) errors.push(`${join(path, key)} is not a known field.`);
            else errors.push(...validateShape(cur[key], nxt[key], join(path, key)));
        }
        if (!insideArray) {
            for (const key of Object.keys(cur)) {
                if (!(key in nxt)) errors.push(`${join(path, key)} is missing.`);
            }
        }
        return errors;
    }

    return [];
}

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif", "svg"]);

/**
 * Turns an uploaded file's name into a safe, unique name for /public/uploads, or returns
 * null when the file type is not an allowed image type.
 */
export function safeUploadName(original: string, now: number): string | null {
    const base = original.split(/[\\/]/).pop() ?? "";
    const dot = base.lastIndexOf(".");
    if (dot === -1) return null;
    const ext = base.slice(dot + 1).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) return null;
    const stem =
        base
            .slice(0, dot)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 60) || "image";
    return `${stem}-${now}.${ext}`;
}

/** The editor and its API routes only exist while running `npm run dev`. */
export function isAdminEnabled(): boolean {
    return process.env.NODE_ENV === "development";
}
