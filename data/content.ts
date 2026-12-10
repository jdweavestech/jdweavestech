/*
 * ALL SITE CONTENT LIVES IN data/content.json.
 *
 * Edit it with the built-in editor: run `npm run dev` and open http://localhost:3000/admin
 * (the editor only exists in development; it is switched off in production builds).
 * You can also edit content.json by hand. This file only holds the types and hands each
 * section to the components, so no component needs to know where the content comes from.
 * Wrap words in ==double equals signs== to highlight them (blue in headings, a marker
 * stroke in body text).
 */

import en from "./content.json";
import es from "./locales/es.json";
import de from "./locales/de.json";
import fr from "./locales/fr.json";
import ja from "./locales/ja.json";

import { DEFAULT_LOCALE, type Locale } from "./locales";

// Language helpers live in ./locales (no content inside, so the browser can use them cheaply).
export { LOCALES, DEFAULT_LOCALE, LOCALE_NAMES, isLocale, localePrefix, type Locale } from "./locales";

/* ---------- Types ---------- */

export type ImageAsset = {
    src: string;
    alt: string;
    width: number;
    height: number;
};

export type AudienceId = "client" | "company" | "recruiter";

export type NavLink = { label: string; href: string };

export type Contribution = {
    id: string;
    tab: string;
    title: string;
    body: string;
    exampleLabel: string;
    example: string;
    image: ImageAsset;
};

export type Problem = {
    id: string;
    title: string;
    approach: string;
    firstStep: string;
    measure: string;
};

export type ProblemGroup = {
    id: "business" | "team";
    label: string;
    intro: string;
    problems: Problem[];
};

export type CaseStudy = {
    id: string;
    title: string;
    kind: string;
    year: string;
    summary: string;
    role: string;
    duration: string;
    stack: string[];
    problem: string;
    idea: string;
    aiDid: string[];
    iDid: string[];
    result: string[];
    images: ImageAsset[];
    links: { label: string; href: string }[];
    /** Under a non-disclosure agreement: shows an "Under NDA" tag and the NDA note. Keep the client anonymous. */
    nda: boolean;
};

export type WorkflowStep = {
    id: string;
    name: string;
    lead: string;
    detail: string;
};

export type Offer = {
    name: string;
    /** A short, non-price detail: setup, length or rhythm. Prices are discussed by message. */
    detail: string;
    description: string;
};

export type OfferGroup = {
    id: string;
    title: string;
    intro: string;
    offers: Offer[];
    action: { label: string; audience: AudienceId };
};

export type TimelineEntry = {
    years: string;
    role: string;
    place: string;
    lesson: string;
    detail: string;
};

export type SkillGroup = { title: string; items: string[] };

export type FieldOption = { value: string; label: string };

export type FormField = {
    name: string;
    label: string;
    type: "text" | "email" | "select" | "textarea";
    required: boolean;
    placeholder?: string;
    hint?: string;
    autoComplete?: string;
    options?: FieldOption[];
    minLength?: number;
    /** Shown when a required field is left empty. */
    requiredMessage?: string;
};

export type Audience = {
    id: AudienceId;
    label: string;
    intro: string;
    fields: FormField[];
    submitLabel: string;
};

type Link = { label: string; href: string };

export type Site = {
    name: string;
    fullName: string;
    wordmark: string;
    role: string;
    /** Your real domain: used for SEO metadata, the sitemap and social previews. */
    url: string;
    title: string;
    description: string;
    email: string;
    resume: { href: string; label: string; downloadLabel: string; fileNote: string };
    socials: Link[];
    /** Read out by screen readers after links that open a new tab. */
    newTabLabel: string;
};

export type Nav = {
    links: NavLink[];
    action: NavLink;
    skipLabel: string;
    menuLabel: string;
    closeLabel: string;
    /** Accessible name of the language picker. */
    languageLabel: string;
};

export type Preloader = { problems: string[]; line: string };

export type Hero = {
    headline: string;
    roleLine: string;
    status: string;
    primary: Link;
    secondary: Link;
    portrait: ImageAsset;
};

export type Glance = {
    heading: string;
    intro: string;
    rows: { label: string; value: string }[];
    contactLabel: string;
};

export type Contribute = { heading: string; intro: string; items: Contribution[] };

export type Problems = {
    heading: string;
    intro: string;
    groupLabel: string;
    listLabel: string;
    ticketTitle: string;
    ticketFor: string;
    approachLabel: string;
    firstStepLabel: string;
    measureLabel: string;
    action: string;
    groups: ProblemGroup[];
};

export type CaseStudies = {
    heading: string;
    intro: string;
    openLabel: string;
    closeLabel: string;
    labels: {
        problem: string;
        idea: string;
        aiDid: string;
        iDid: string;
        result: string;
        role: string;
        duration: string;
        stack: string;
        gallery: string;
        nda: string;
        ndaNote: string;
        /** Screen-reader names of the gallery arrows. */
        previous: string;
        next: string;
    };
    items: CaseStudy[];
    /** The link under the list to the Projects page. */
    allProjects: Link;
};

export type Project = {
    id: string;
    title: string;
    kind: string;
    year: string;
    description: string;
    stack: string[];
    image: ImageAsset;
    links: Link[];
};

export type Projects = {
    heading: string;
    intro: string;
    backLabel: string;
    emptyText: string;
    items: Project[];
};

export type Workflow = {
    heading: string;
    intro: string;
    note: string;
    slipTitle: string;
    leadLabel: string;
    steps: WorkflowStep[];
    resultLabel: string;
    result: string;
    /** The AI tools you use, shown under the workflow. */
    toolsHeading: string;
    tools: { name: string; use: string }[];
};

export type Together = { heading: string; intro: string; pricingNote: string; groups: OfferGroup[] };

export type Experience = {
    heading: string;
    intro: string;
    timeline: TimelineEntry[];
    skillsHeading: string;
    skills: SkillGroup[];
};

export type Contact = {
    heading: string;
    intro: string;
    chooserLabel: string;
    /** Short note beside the form, such as how fast you reply. Leave empty to hide it. */
    notice: string;
    errorSummary: string;
    successTitle: string;
    successBody: string;
    resetLabel: string;
    directHeading: string;
    /** Shown after the label of a field that isn't required. */
    optionalLabel: string;
    /** First, empty choice in a dropdown. */
    choosePlaceholder: string;
    validation: { required: string; select: string; email: string; minLength: string };
    audiences: Audience[];
    /** Where the form sends messages (Formspree). Leave empty to open the visitor's email app instead. */
    formEndpoint: string;
    sendingLabel: string;
    sendError: string;
};

export type Footer = { line: string; copyright: string; emailLabel: string };

export type Assistant = {
    launcher: string;
    title: string;
    subtitle: string;
    greeting: string;
    suggestions: string[];
    placeholder: string;
    sendLabel: string;
    closeLabel: string;
    thinking: string;
    /** Shown when no answer is found in the site's content. */
    noAnswer: string;
    error: string;
    contactLabel: string;
    /** Lead-in for the links under an answer, such as "Jump to". */
    linksLabel: string;
    /** Lead-in for a list of projects using one tool. {tech} and {list} are filled in. */
    projectsWith: string;
    /** Short names for the links under an answer, one per section of the home page plus the Projects page. */
    sections: Record<"glance" | "contribute" | "problems" | "work" | "workflow" | "together" | "experience" | "contact" | "projects", string>;
    /** The floating button above the assistant that scrolls back to the top. */
    backToTop: string;
};

export type Content = {
    site: Site;
    nav: Nav;
    preloader: Preloader;
    hero: Hero;
    glance: Glance;
    contribute: Contribute;
    problems: Problems;
    caseStudies: CaseStudies;
    projects: Projects;
    workflow: Workflow;
    together: Together;
    experience: Experience;
    contact: Contact;
    footer: Footer;
    assistant: Assistant;
};

/* ---------- Content, read from the JSON files ---------- */

// JSON gives plain strings where some types expect fixed values (such as an audience id),
// so each file is asserted to the Content type here. The editor checks the shape on every save.
const ALL: Record<Locale, Content> = {
    en: en as Content,
    es: es as Content,
    de: de as Content,
    fr: fr as Content,
    ja: ja as Content,
};

export function getContent(locale: Locale = DEFAULT_LOCALE): Content {
    return ALL[locale];
}

/** English content, for files that have no language of their own (robots, sitemap, social image). */
export const content = ALL.en;
export const site = content.site;
