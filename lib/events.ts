import type { AudienceId } from "@/data/content";

/**
 * Small cross-section messages, so a button in one section can prepare the contact form
 * (choose the audience, prefill a topic) without a global store.
 */
export const CONTACT_EVENT = "portfolio:contact";

export type ContactRequest = {
    audience?: AudienceId;
    topic?: string;
};

export function requestContact(detail: ContactRequest) {
    window.dispatchEvent(new CustomEvent<ContactRequest>(CONTACT_EVENT, { detail }));
    const target = document.getElementById("contact");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // Move focus to the form heading so keyboard and screen reader users land in the right place.
    const heading = document.getElementById("contact-heading");
    heading?.focus({ preventScroll: true });
}
