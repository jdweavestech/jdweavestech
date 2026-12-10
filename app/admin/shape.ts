/* Helpers the editor uses to read and update content.json without knowing its sections. */

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
export type Path = (string | number)[];

export function isObject(value: Json | undefined): value is JsonObject {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** An object with a path and pixel size is edited as an image. */
export function isImage(value: Json): value is JsonObject & { src: string; width: number; height: number } {
    return isObject(value) && typeof value.src === "string" && typeof value.width === "number" && typeof value.height === "number";
}

/** Returns a copy of `root` with the value at `path` replaced. Only the branch on the path is copied. */
export function setIn(root: Json, path: Path, value: Json): Json {
    if (path.length === 0) return value;
    const [head, ...rest] = path;
    if (Array.isArray(root)) {
        const copy = root.slice();
        copy[head as number] = setIn(copy[head as number], rest, value);
        return copy;
    }
    const obj = root as JsonObject;
    return { ...obj, [head]: setIn(obj[head as string], rest, value) };
}

/** Keys whose values are fixed codes the site relies on: a new item keeps the copied value. */
const KEEP_VALUE = new Set(["type", "audience", "required"]);

/**
 * A blank item shaped like `example`, used when adding to a list. Text is emptied, ids get a
 * unique value, images keep their placeholder so the page never shows a broken image.
 */
export function blankLike(example: Json, key = ""): Json {
    if (isImage(example)) return { ...example, alt: "" };
    // A list keeps one blank item, so the new entry shows what to fill in (empty lists stay empty).
    if (Array.isArray(example)) return example.length > 0 ? [blankLike(example[0])] : [];
    if (isObject(example)) {
        const out: JsonObject = {};
        for (const [k, v] of Object.entries(example)) out[k] = blankLike(v, k);
        return out;
    }
    if (KEEP_VALUE.has(key)) return example;
    if (key === "id") return `new-${Date.now().toString(36)}`;
    if (typeof example === "string") return "";
    if (typeof example === "number") return 0;
    if (typeof example === "boolean") return false;
    return null;
}

/** Item shapes for lists that start empty, keyed by the list's field name. */
export const EMPTY_LIST_TEMPLATES: Record<string, Json> = {
    links: { label: "", href: "" },
    aiDid: "",
    iDid: "",
    stack: "",
    result: "",
    tools: { name: "", use: "" },
    suggestions: "",
};

const LABELS: Record<string, string> = {
    aiDid: "What AI did",
    iDid: "What I did",
    href: "Link",
    src: "Image file",
    alt: "Alt text",
    url: "Site URL",
    id: "ID",
    fullName: "Full name",
    roleLine: "Role line",
    firstStep: "First step",
    autoComplete: "Autocomplete",
    minLength: "Minimum length",
    requiredMessage: "Message when empty",
    nda: "Under NDA",
    allProjects: "View all projects link",
    formEndpoint: "Form endpoint (Formspree)",
    ndaNote: "NDA note",
    tools: "AI tools",
    toolsHeading: "AI tools heading",
    languageLabel: "Language picker label",
    use: "What you use it for",
    projectsWith: "Projects-with-a-tool sentence",
    noAnswer: "When there's no answer",
};

/** "firstStep" -> "First step" */
export function labelFor(key: string): string {
    if (LABELS[key]) return LABELS[key];
    const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

const HINTS: Record<string, string> = {
    id: "Used by the code to tell items apart. Keep it short, lowercase and unique.",
    href: "A full URL (https://...), a page section (#contact) or a file path (/resume/...).",
    alt: "Describe what the image shows, for people who can't see it.",
    url: "Your real domain. Used for SEO, the sitemap and social previews.",
    audience: "One of: client, company, recruiter.",
    year: "Leave empty to hide it.",
    formEndpoint: "Your Formspree form URL. Leave empty to open the visitor's email app instead.",
    duration: "Leave empty to hide it.",
    aiDid: "Leave the list empty to hide the \"What AI did\" box.",
    type: "One of: text, email, select, textarea.",
    tools: "The AI tools you use, shown under the workflow. Only list tools you really use.",
    suggestions: "Questions offered as buttons before the visitor types. Keep them short.",
    projectsWith: "Used when a visitor asks about a tool, such as Shopify. Keep {tech} and {list}: they're filled in.",
    noAnswer: "Shown when the site has no answer. A button to the contact form follows it.",
    sections: "Short names for the links under an answer that jump to a section. Keep them short.",
    linksLabel: "Shown before the links under an answer, such as \"Jump to\".",
    backToTop: "The floating button above the assistant that scrolls back to the top.",
    subtitle: "A short line under the title.",
    nda: "Shows an \"Under NDA\" tag and the NDA note. Don't name the client, quote their website or use screenshots they haven't approved.",
};

export function hintFor(key: string): string | undefined {
    return HINTS[key];
}

/** A short title for a list item, taken from its most descriptive text field. */
export function summaryOf(item: Json, index: number): string {
    if (typeof item === "string") return item || `Item ${index + 1}`;
    if (isObject(item)) {
        for (const key of ["title", "name", "label", "tab", "heading", "years", "role", "value", "alt"]) {
            const v = item[key];
            if (typeof v === "string" && v.trim()) return v.replace(/==/g, "");
        }
    }
    return `Item ${index + 1}`;
}

/** The sections in page order, with the names used in the editor. */
export const SECTIONS: { key: string; label: string; note?: string }[] = [
    { key: "site", label: "Site and SEO", note: "Name, email, resume, social links and the text search engines show." },
    { key: "nav", label: "Navigation" },
    { key: "preloader", label: "Intro animation" },
    { key: "hero", label: "Hero" },
    { key: "glance", label: "At a glance" },
    { key: "contribute", label: "What I bring" },
    { key: "problems", label: "Pick your problem" },
    { key: "caseStudies", label: "Case studies" },
    { key: "projects", label: "Projects page", note: "The /projects page, linked from \"View all projects\" under the case studies." },
    { key: "workflow", label: "How I work with AI" },
    { key: "together", label: "Work together" },
    { key: "experience", label: "Experience and skills" },
    { key: "contact", label: "Contact form" },
    { key: "footer", label: "Footer" },
    { key: "assistant", label: "Assistant", note: "The \"Ask about\" chat in the corner. It answers from this content only." },
];
