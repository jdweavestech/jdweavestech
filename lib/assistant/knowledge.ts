/*
 * Turns the site's content into short facts ("chunks") the assistant can answer from, and
 * answers a question from them without any AI service (the free mode).
 *
 * Kept free of Next.js and of the JSON imports, so it runs under `node --test`.
 */

import type { Content } from "@/data/content";

export type Chunk = {
    id: string;
    /** Section name shown under an answer, such as "At a glance". */
    source: string;
    text: string;
    /** Extra words that should find this chunk (English synonyms such as "hire" for contact). */
    keywords?: string[];
};

export type LocalAnswer = {
    text: string;
    sources: string[];
    /** True when nothing on the site matched well enough. */
    unknown: boolean;
};

/** Removes the ==highlight== marks used in the content. */
export function plainText(s: string): string {
    return s.replace(/==/g, "").replace(/\s+/g, " ").trim();
}

function sentence(parts: (string | undefined)[]): string {
    return parts
        .filter((p): p is string => Boolean(p && p.trim()))
        .map((p) => {
            const t = plainText(p);
            return /[.!?。]$/.test(t) ? t : `${t}.`;
        })
        .join(" ");
}

/** Every fact the assistant may use, built from one language's content. */
export function buildChunks(c: Content): Chunk[] {
    const chunks: Chunk[] = [];
    const heading = (h: string) => plainText(h);

    chunks.push({
        id: "intro",
        source: heading(c.glance.heading),
        text: sentence([c.hero.roleLine, c.hero.status]),
        keywords: ["who", "about", "introduce", "summary", "experience", "years"],
    });

    for (const row of c.glance.rows) {
        const label = row.label.toLowerCase();
        const keywords: string[] = [];
        if (/availab|start|when/.test(label)) keywords.push("available", "availability", "start", "full-time", "part-time", "contract", "free", "open", "role", "job", "freelance", "when");
        if (/work setup|location|remote/.test(label)) keywords.push("remote", "timezone", "time", "zone", "hours", "where", "location", "based", "relocate");
        if (/language/.test(label)) keywords.push("english", "speak", "language", "communication");
        if (/stack|use|tools/.test(label)) keywords.push("stack", "technologies", "tech", "tools", "skills");
        if (/role/.test(label)) keywords.push("role", "position", "frontend", "front-end", "fullstack", "full-stack");
        chunks.push({ id: `glance-${row.label}`, source: heading(c.glance.heading), text: `${row.label}: ${plainText(row.value)}.`, keywords });
    }

    chunks.push({
        id: "contact",
        source: heading(c.contact.heading),
        text: sentence([
            plainText(c.together.pricingNote),
            c.contact.notice,
            `${c.contact.directHeading}: ${c.site.email}`,
            `${c.site.resume.label}: ${c.site.url}${c.site.resume.href}`,
            c.site.socials.map((s) => `${s.label}: ${s.href}`).join(", "),
        ]),
        keywords: ["hire", "hiring", "contact", "email", "reach", "message", "talk", "call", "interview", "price", "prices", "pricing", "rate", "rates", "cost", "quote", "budget", "resume", "cv", "linkedin", "github"],
    });

    chunks.push({
        id: "workflow",
        source: heading(c.workflow.heading),
        text: sentence([
            c.workflow.intro,
            c.workflow.note,
            c.workflow.steps.map((s) => `${s.name} (${s.lead}): ${plainText(s.detail)}`).join(" "),
        ]),
        keywords: ["ai", "artificial", "intelligence", "workflow", "process", "review", "approach", "how"],
    });

    if (c.workflow.tools.length) {
        chunks.push({
            id: "ai-tools",
            source: heading(c.workflow.heading),
            text: `${c.workflow.toolsHeading}: ${c.workflow.tools.map((t) => `${t.name} (${t.use})`).join("; ")}.`,
            keywords: ["ai", "tools", "claude", "chatgpt", "gemini", "codex", "copilot", "llm", "uses"],
        });
    }

    for (const item of c.contribute.items) {
        chunks.push({
            id: `contribute-${item.id}`,
            source: heading(c.contribute.heading),
            text: sentence([`${item.tab}: ${plainText(item.title)}`, item.body, item.example]),
            keywords: ["strength", "strengths", "bring", "value", item.id],
        });
    }

    for (const study of c.caseStudies.items) {
        chunks.push({
            id: `case-${study.id}`,
            source: heading(c.caseStudies.heading),
            text: sentence([
                `${study.title} (${study.kind})${study.nda ? `, ${c.caseStudies.labels.nda}` : ""}`,
                study.summary,
                `${c.caseStudies.labels.role}: ${study.role}`,
                `${c.caseStudies.labels.stack}: ${study.stack.join(", ")}`,
                study.result.join(" "),
            ]),
            keywords: ["project", "projects", "work", "portfolio", "case", "example", "built", ...study.stack.map((s) => s.toLowerCase())],
        });
    }

    for (const project of c.projects.items) {
        chunks.push({
            id: `project-${project.id}`,
            source: heading(c.projects.heading),
            text: sentence([
                `${project.title} (${project.kind})`,
                project.description,
                project.stack.join(", "),
                project.links[0] ? project.links[0].href : undefined,
            ]),
            keywords: ["project", "projects", "work", "built", "site", "website", ...project.stack.map((s) => s.toLowerCase())],
        });
    }

    for (const entry of c.experience.timeline) {
        chunks.push({
            id: `job-${entry.years}`,
            source: heading(c.experience.heading),
            text: sentence([`${entry.role}, ${entry.place} (${entry.years})`, entry.detail, entry.lesson]),
            keywords: ["experience", "job", "jobs", "worked", "career", "history", "background", "company", "employer"],
        });
    }

    chunks.push({
        id: "skills",
        source: heading(c.experience.skillsHeading),
        text: c.experience.skills.map((g) => `${g.title}: ${g.items.join(", ")}`).join(". ") + ".",
        keywords: ["skills", "skill", "stack", "technologies", "tech", "languages", "frameworks", "know", "experience"],
    });

    for (const group of c.together.groups) {
        chunks.push({
            id: `offer-${group.id}`,
            source: heading(c.together.heading),
            text: sentence([
                `${group.title}: ${group.intro}`,
                group.offers.map((o) => `${o.name} (${o.detail}): ${o.description}`).join(" "),
            ]),
            keywords: ["services", "service", "offer", "offers", "hire", "full-time", "part-time", "contract", "website", "store", "help", group.id],
        });
    }

    return chunks;
}

/** Everything as plain text, for the AI mode's instructions. */
export function knowledgeText(c: Content): string {
    return buildChunks(c)
        .map((chunk) => `[${chunk.source}] ${chunk.text}`)
        .join("\n");
}

/* ---------- The free local answerer ---------- */

const STOP = new Set(
    "a an and are as at be been but by can could do does did for from has have he him his how i if in is it its me my of on or our she so than that the their them there these they this to was we were what when where which who whom why will with would you your jom jom's dalisaymo".split(" "),
);

/** Words for scripts with spaces; pairs of characters for Japanese and Chinese, which have none. */
export function tokens(text: string): string[] {
    const out: string[] = [];
    const lower = text.toLowerCase();
    for (const word of lower.match(/[\p{L}\p{N}][\p{L}\p{N}+#.\-']*/gu) ?? []) {
        if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(word)) {
            const chars = [...word];
            for (let i = 0; i < chars.length - 1; i++) out.push(chars[i] + chars[i + 1]);
            if (chars.length === 1) out.push(word);
            continue;
        }
        const w = word.replace(/['.\-]+$/g, "").replace(/'s$/, "");
        if (w.length < 2 || STOP.has(w)) continue;
        out.push(w);
        // A rough plural fold, so "stores" finds "store".
        if (w.length > 4 && w.endsWith("s")) out.push(w.slice(0, -1));
    }
    return out;
}

/** Tools and platforms that projects list, so "Shopify projects" can list them all. */
function techIndex(c: Content): Map<string, string[]> {
    const index = new Map<string, string[]>();
    const add = (tech: string, title: string) => {
        const key = tech.toLowerCase();
        const list = index.get(key) ?? [];
        if (!list.includes(title)) list.push(title);
        index.set(key, list);
    };
    for (const p of c.projects.items) for (const t of p.stack) add(t, p.title);
    for (const s of c.caseStudies.items) for (const t of s.stack) add(t, s.title);
    return index;
}

/**
 * Answers from the content alone: scores every chunk by the question's words (rarer words
 * count more), and returns the best one or two. A question naming a technology that projects
 * use (Shopify, Webflow, Next.js) gets the list of those projects first.
 */
export function answerLocally(question: string, c: Content): LocalAnswer {
    const chunks = buildChunks(c);
    const q = tokens(question);
    if (!q.length) return { text: c.assistant.noAnswer, sources: [], unknown: true };

    const docs = chunks.map((chunk) => new Set([...tokens(chunk.text), ...(chunk.keywords ?? []).flatMap((k) => tokens(k))]));
    const df = new Map<string, number>();
    for (const doc of docs) for (const t of doc) df.set(t, (df.get(t) ?? 0) + 1);
    const idf = (t: string) => Math.log(1 + chunks.length / (df.get(t) ?? chunks.length));

    const scored = chunks
        .map((chunk, i) => {
            let score = 0;
            for (const t of new Set(q)) if (docs[i].has(t)) score += idf(t);
            return { chunk, score };
        })
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score);

    // A question naming a tool or platform the projects list gets those projects.
    const lowered = question.toLowerCase();
    for (const [tech, titles] of techIndex(c)) {
        if (tech.length < 3) continue;
        const escaped = tech.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        // Only Latin letters count as part of a word here: Japanese writes "Shopifyストア" with no space.
        if (new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(lowered)) {
            const name = [...c.projects.items, ...c.caseStudies.items].flatMap((p) => p.stack).find((s) => s.toLowerCase() === tech) ?? tech;
            const lines = [c.assistant.projectsWith.replace("{tech}", name).replace("{list}", titles.join(", "))];
            const sources = [plainText(c.projects.heading)];
            const group = c.experience.skills.find((g) => g.items.some((item) => item.toLowerCase() === tech));
            if (group) {
                lines.unshift(`${group.title}: ${group.items.join(", ")}.`);
                sources.unshift(plainText(c.experience.skillsHeading));
            }
            return { text: lines.join("\n\n"), sources, unknown: false };
        }
    }

    const parts: string[] = [];
    const sources: string[] = [];
    const [best, second] = scored;
    // Needs at least one meaningful word in common; very common words alone don't count.
    if (best && best.score >= 1.2) {
        parts.push(best.chunk.text);
        sources.push(best.chunk.source);
        if (second && second.score >= best.score * 0.9 && second.chunk.text !== best.chunk.text) {
            parts.push(second.chunk.text);
            sources.push(second.chunk.source);
        }
    }

    if (!parts.length) return { text: c.assistant.noAnswer, sources: [], unknown: true };
    return { text: parts.join("\n\n"), sources: [...new Set(sources)], unknown: false };
}
