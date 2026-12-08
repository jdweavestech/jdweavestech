"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import styles from "./Cursor.module.css";

/** Things the frame snaps around. */
const TARGETS = 'a[href], button, [role="tab"], [role="radio"], label, summary, select, [data-cursor]';
/** Places where the normal text cursor is more useful, so the custom one steps aside. */
const TEXT = 'input:not([type="radio"]):not([type="checkbox"]):not([type="submit"]):not([type="button"]), textarea, [contenteditable="true"]';
/** Gap between an element's edge and the frame, in px. */
const PAD = 6;
/** Size of the frame while it just follows the mouse. */
const REST = 26;

/**
 * A drafting-table cursor: a small blue square that tracks the mouse, and a frame of four
 * corner marks that trails it. Over a link or button the frame glides out and frames the
 * element, like a selection box. Only for a mouse or trackpad, never with reduced motion,
 * and never in the content editor.
 */
export function Cursor() {
    const layerRef = useRef<HTMLDivElement>(null);
    const dotRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
        if (!fine.matches || calm.matches || location.pathname.startsWith("/admin")) return;

        const layerEl = layerRef.current;
        const dot = dotRef.current;
        const frameEl = frameRef.current;
        if (!layerEl || !dot || !frameEl) return;
        // Non-null names, so the functions below don't lose the check.
        const layer: HTMLDivElement = layerEl;
        const frame: HTMLDivElement = frameEl;

        const root = document.documentElement;
        root.classList.add("has-cursor");

        // A modal <dialog> (showModal) sits in the browser's top layer, above any z-index, so
        // the cursor would end up hidden behind it. As a manual popover the cursor layer joins
        // the top layer too, and it is raised again each time a modal opens so it stays on top.
        // Without popover support, the system pointer comes back while a modal is open.
        const canPop = typeof layer.showPopover === "function";
        function raise() {
            if (!canPop) return;
            if (layer.matches(":popover-open")) layer.hidePopover();
            layer.showPopover();
        }
        function syncModal() {
            const modalOpen = document.querySelector("dialog:modal") !== null;
            if (canPop) {
                if (modalOpen) raise();
            } else {
                root.classList.toggle("has-cursor", !modalOpen);
            }
        }
        raise();
        const watcher = new MutationObserver((records) => {
            if (records.some((r) => r.target instanceof HTMLDialogElement)) syncModal();
        });
        watcher.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });

        const dotX = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3.out" });
        const dotY = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3.out" });
        const fX = gsap.quickTo(frame, "x", { duration: 0.38, ease: "power3.out" });
        const fY = gsap.quickTo(frame, "y", { duration: 0.38, ease: "power3.out" });
        const fW = gsap.quickTo(frame, "width", { duration: 0.38, ease: "power3.out" });
        const fH = gsap.quickTo(frame, "height", { duration: 0.38, ease: "power3.out" });

        let mouseX = -100;
        let mouseY = -100;
        let target: HTMLElement | null = null;
        let raf = 0;
        let shown = false;

        // Colour follows the section under the mouse: blue on light, light blue on dark.
        function tint(el: Element) {
            const accent = getComputedStyle(el).getPropertyValue("--accent-text").trim();
            if (accent) root.style.setProperty("--cursor-color", accent);
        }

        function place() {
            if (target && target.isConnected) {
                const r = target.getBoundingClientRect();
                fX(r.left - PAD);
                fY(r.top - PAD);
                fW(r.width + PAD * 2);
                fH(r.height + PAD * 2);
            } else {
                fX(mouseX - REST / 2);
                fY(mouseY - REST / 2);
                fW(REST);
                fH(REST);
            }
        }

        // While framing, keep the frame on its element as the page scrolls or animates.
        function follow() {
            place();
            raf = target ? requestAnimationFrame(follow) : 0;
        }

        function setTarget(next: HTMLElement | null) {
            if (next === target) return;
            target = next;
            frame.dataset.state = next ? "frame" : "rest";
            if (next && !raf) raf = requestAnimationFrame(follow);
            place();
        }

        function onMove(e: PointerEvent) {
            if (e.pointerType !== "mouse") return;
            mouseX = e.clientX;
            mouseY = e.clientY;
            if (!shown) {
                shown = true;
                gsap.set(dot, { x: mouseX, y: mouseY });
                gsap.set(frame, { x: mouseX - REST / 2, y: mouseY - REST / 2 });
                root.classList.add("cursor-visible");
            }
            dotX(mouseX);
            dotY(mouseY);

            const el = e.target instanceof Element ? e.target : null;
            if (!el) return;
            tint(el);
            const inText = el.closest(TEXT);
            root.classList.toggle("cursor-text", Boolean(inText));
            setTarget(inText ? null : (el.closest(TARGETS) as HTMLElement | null));
            if (!target) place();
        }

        function onLeave() {
            shown = false;
            root.classList.remove("cursor-visible");
            setTarget(null);
        }

        const press = () => frame.setAttribute("data-pressed", "true");
        const release = () => frame.removeAttribute("data-pressed");

        document.addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        document.addEventListener("pointerdown", press);
        document.addEventListener("pointerup", release);

        return () => {
            watcher.disconnect();
            if (canPop && layer.matches(":popover-open")) layer.hidePopover();
            cancelAnimationFrame(raf);
            document.removeEventListener("pointermove", onMove);
            document.documentElement.removeEventListener("pointerleave", onLeave);
            document.removeEventListener("pointerdown", press);
            document.removeEventListener("pointerup", release);
            root.classList.remove("has-cursor", "cursor-visible", "cursor-text");
        };
    }, []);

    return (
        <div ref={layerRef} className={styles.layer} popover="manual" aria-hidden="true">
            <div ref={frameRef} className={styles.frame} data-state="rest">
                <span className={styles.corner} data-corner="tl" />
                <span className={styles.corner} data-corner="tr" />
                <span className={styles.corner} data-corner="bl" />
                <span className={styles.corner} data-corner="br" />
            </div>
            <div ref={dotRef} className={styles.dot} />
        </div>
    );
}
