"use client";

import { useEffect } from "react";

/**
 * Draws each marker highlight in once it scrolls into view, by adding `is-in`.
 * Also picks up highlights that appear later (tab and ticket changes).
 * Without JavaScript, or with reduced motion, highlights are simply shown in full.
 */
export function HighlightObserver() {
    useEffect(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce || !("IntersectionObserver" in window)) {
            document.documentElement.classList.add("hl-static");
            return;
        }

        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("is-in");
                    io.unobserve(entry.target);
                });
            },
            { rootMargin: "0px 0px -12% 0px" },
        );

        const watch = (root: ParentNode) => {
            root.querySelectorAll<HTMLElement>(".hl-marker:not(.is-in)").forEach((m) => io.observe(m));
        };
        watch(document);

        const mo = new MutationObserver((records) => {
            records.forEach((record) => {
                record.addedNodes.forEach((node) => {
                    if (!(node instanceof HTMLElement)) return;
                    if (node.matches(".hl-marker:not(.is-in)")) io.observe(node);
                    watch(node);
                });
            });
        });
        mo.observe(document.body, { childList: true, subtree: true });

        return () => {
            io.disconnect();
            mo.disconnect();
        };
    }, []);

    return null;
}
