/*
 * Generates the labelled stand-in images and the one-page resume PDF.
 * Run with: node scripts/make-placeholders.mjs
 * You only need this again if you delete the placeholders. Replace them with real files instead.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const imgDir = join(root, "public", "images");
const resumeDir = join(root, "public", "resume");
mkdirSync(imgDir, { recursive: true });
mkdirSync(resumeDir, { recursive: true });

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg({ width, height, title, note, tone = "light" }) {
    const bg = tone === "light" ? "#DDDCD6" : "#242423";
    const ink = tone === "light" ? "#171717" : "#E9E8E3";
    const soft = tone === "light" ? "#4B4B48" : "#A8A7A1";
    const big = Math.round(Math.min(width, height) / 14);
    const small = Math.round(big * 0.5);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${bg}"/>
    <rect x="${big}" y="${big}" width="${width - big * 2}" height="${height - big * 2}" fill="none" stroke="${soft}" stroke-width="2" stroke-dasharray="12 10"/>
    <text x="50%" y="48%" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${big}" fill="${ink}">${escape(title)}</text>
    <text x="50%" y="${Math.round(height * 0.48 + big * 1.4)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${small}" fill="${soft}">${escape(note)}</text>
</svg>
`;
}

const files = [
    ["portrait.svg", 960, 1200, "Portrait", "960 x 1200, 4:5", "dark"],
    ["contribution-judgment.svg", 1000, 1000, "Calendar page vs booking app", "1000 x 1000", "dark"],
    ["contribution-speed.svg", 1000, 1000, "Onboarding prototype", "1000 x 1000", "dark"],
    ["contribution-care.svg", 1000, 1000, "Front-end guide", "1000 x 1000", "dark"],
];
const caseShots = {
    a: ["Northbay Dental: choose a location", "Northbay Dental: held time slot", "Northbay Dental: confirmation"],
    b: ["Haulwise: four-metric overview", "Haulwise: metric definition", "Haulwise: weekly comparison"],
    c: ["Tallyfin: component library", "Tallyfin: settings before and after", "Tallyfin: migration tracker"],
};
for (const [p, titles] of Object.entries(caseShots)) {
    titles.forEach((title, i) => {
        files.push([`case-${p}-${i + 1}.svg`, 1600, 1000, title, "1600 x 1000, 16:10", "dark"]);
    });
}
for (const [name, w, h, title, note, tone] of files) {
    writeFileSync(join(imgDir, name), svg({ width: w, height: h, title, note, tone }));
}

/* ---------- Resume PDF (one page, Helvetica). Replace it with your own designed resume. ---------- */
// [size, text, bold]
const lines = [
    [24, "Jommel (Jom) Dalisaymo", true],
    [11, "Remote web developer | hello@jomdalisaymo.com | jomdalisaymo.com"],
    [11, "linkedin.com/in/jomdalisaymo | github.com/jomdalisaymo"],
    [8, ""],
    [13, "Summary", true],
    [10, "Web developer with 4+ years building websites and web apps for clients, startups and product"],
    [10, "teams. Front-end focused, full-stack capable. I use AI tools to move faster and review every line."],
    [8, ""],
    [13, "Experience", true],
    [11, "Independent web developer, remote clients (2025 to now)", true],
    [10, "Web apps, WooCommerce and Shopify stores, and Webflow and Wix sites for clients."],
    [11, "Full-stack developer, Tallyfin (2023 to 2025)", true],
    [10, "Led the design system migration: UI changes ship 40% faster, 31 duplicate components removed."],
    [11, "Front-end developer, Fieldnote (2022 to 2023)", true],
    [10, "Owned the customer dashboard and onboarding flow of a note-taking app for field teams."],
    [11, "Junior web developer, Pixelhaus Studio (2021)", true],
    [10, "Built more than 20 marketing sites for small businesses, most on custom WordPress themes."],
    [8, ""],
    [13, "Selected work", true],
    [10, "Northbay Dental: online booking rebuild, completed bookings up 38%, phone calls down 27%."],
    [10, "Haulwise Logistics: reporting tool, weekly report prep from 6 hours to 20 minutes."],
    [10, "Tallyfin: design system migration across the 20 most used screens."],
    [8, ""],
    [13, "Skills", true],
    [10, "TypeScript, React, Next.js, Node.js, PostgreSQL, Prisma, GSAP, Vitest, Playwright,"],
    [10, "GitHub Actions, Vercel, accessibility (WCAG 2.2), Core Web Vitals, AI coding assistants."],
    [10, "CMS and e-commerce: WordPress (custom themes and plugins), WooCommerce, Shopify, Webflow, Wix."],
    [8, ""],
    [13, "Work setup", true],
    [10, "Remote only. Available from January 2027 for full-time, part-time and contract work."],
];
let y = 780;
let stream = "";
for (const [size, text, bold] of lines) {
    const safe = text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    stream += `BT /${bold ? "F2" : "F1"} ${size} Tf 56 ${y} Td (${safe}) Tj ET\n`;
    y -= size + 9;
}
const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
];
let pdf = "%PDF-1.4\n";
const offsets = [];
objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync(join(resumeDir, "jom-dalisaymo-resume.pdf"), pdf);

console.log(`Wrote ${files.length} images and jom-dalisaymo-resume.pdf`);
