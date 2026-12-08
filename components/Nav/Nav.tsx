"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { ArrowUpRight, DownloadSimple } from "@phosphor-icons/react";
import type { Content } from "@/data/content";
import { localePrefix, type Locale } from "@/data/locales";
import { gsap, useGSAP } from "@/lib/gsap";
import { LanguagePicker } from "./LanguagePicker";
import styles from "./Nav.module.css";

/** A label that rolls up to a blue copy of itself on hover (desktop links). */
function RollText({ text }: { text: string }) {
    return (
        <span className={styles.roll}>
            <span className={styles.rollInner}>
                <span>{text}</span>
                <span aria-hidden="true">{text}</span>
            </span>
        </span>
    );
}

/**
 * `page` says which page the bar is on. On the home page, section links such as "#work" stay
 * in-page; on other pages they become "/#work" (or "/es/#work") and lead back home.
 */
type NavProps = { c: Content; locale: Locale; page: "home" | "projects" };

export function Nav({ c, locale, page }: NavProps) {
    const { nav, site } = c;
    const home = localePrefix(locale) || "/";
    const base = page === "home" ? "" : localePrefix(locale) + "/";
    const path = page === "home" ? "/" : "/projects";
    const href = (h: string) => (h.startsWith("#") ? base + h : h);
    const [open, setOpen] = useState(false);
    const [visible, setVisible] = useState(false);
    const panelId = useId();
    const toggleRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const returnFocus = useRef(false);

    const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const openMenu = useCallback(() => {
        setVisible(true);
        setOpen(true);
    }, []);

    const closeMenu = useCallback((focusToggle: boolean) => {
        returnFocus.current = focusToggle;
        setOpen(false);
    }, []);

    // Opening: the dark panel wipes down, then each link rises in turn and the footer fades in.
    // Closing: the same in reverse, then the panel is removed from the page.
    useGSAP(
        () => {
            const panel = panelRef.current;
            if (!panel || !visible) return;
            const links = panel.querySelectorAll("[data-menu-link]");
            const extras = panel.querySelectorAll("[data-menu-extra]");

            if (open) {
                document.body.classList.add("is-locked");
                panel.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
                if (reduceMotion()) return;
                gsap.timeline()
                    .fromTo(panel, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power4.inOut" })
                    .fromTo(links, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.06 }, "-=0.2")
                    .fromTo(extras, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power2.out" }, "-=0.3");
                return;
            }

            const finish = () => {
                setVisible(false);
                document.body.classList.remove("is-locked");
                if (returnFocus.current) toggleRef.current?.focus();
            };
            if (reduceMotion()) {
                finish();
                return;
            }
            gsap.timeline({ onComplete: finish })
                .to([...links, ...extras], { opacity: 0, y: -12, duration: 0.2, ease: "power2.in", stagger: 0.02 })
                .to(panel, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.45, ease: "power4.inOut" }, "-=0.05");
        },
        { dependencies: [open, visible] },
    );

    // Esc closes the menu; moving to a desktop width closes it too.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeMenu(true);
        };
        const mq = window.matchMedia("(min-width: 1200px)");
        const onChange = () => mq.matches && closeMenu(false);
        document.addEventListener("keydown", onKey);
        mq.addEventListener("change", onChange);
        return () => {
            document.removeEventListener("keydown", onKey);
            mq.removeEventListener("change", onChange);
        };
    }, [open, closeMenu]);

    // Unlock scrolling if the component unmounts while open.
    useEffect(() => () => document.body.classList.remove("is-locked"), []);

    // Keep keyboard focus inside the open menu (the toggle plus the panel's links).
    function trapFocus(e: ReactKeyboardEvent<HTMLElement>) {
        if (!open || e.key !== "Tab" || !panelRef.current || !toggleRef.current) return;
        const items = [toggleRef.current, ...panelRef.current.querySelectorAll<HTMLElement>("a")];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }

    return (
        <header className={`${styles.header} field-light`} data-open={open} onKeyDown={trapFocus}>
            <a className={styles.skip} href="#main">
                {nav.skipLabel}
            </a>
            <div className={`container ${styles.bar}`}>
                <a className={styles.brand} href={page === "home" ? "#top" : home}>
                    {site.name}
                </a>

                <nav aria-label="Main" className={styles.desktop}>
                    <ul className={styles.links}>
                        {nav.links.map((link) => (
                            <li key={link.href}>
                                <a className={styles.link} href={href(link.href)}>
                                    <RollText text={link.label} />
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className={styles.actions}>
                    <div className={styles.language}>
                        <LanguagePicker locale={locale} path={path} label={nav.languageLabel} />
                    </div>
                    <a className={styles.resume} href={site.resume.href} download>
                        <DownloadSimple size={18} weight="bold" aria-hidden="true" />
                        <RollText text={site.resume.label} />
                    </a>
                    <a className={styles.cta} href={href(nav.action.href)}>
                        <RollText text={nav.action.label} />
                    </a>
                    <button
                        ref={toggleRef}
                        type="button"
                        className={styles.toggle}
                        aria-expanded={open}
                        aria-controls={panelId}
                        onClick={() => (open ? closeMenu(true) : openMenu())}
                    >
                        <span className={styles.burger} aria-hidden="true">
                            <span />
                            <span />
                        </span>
                        <span className={styles.toggleLabel}>{open ? nav.closeLabel : nav.menuLabel}</span>
                    </button>
                </div>
            </div>

            <div id={panelId} ref={panelRef} className={`field-dark ${styles.panel}`} hidden={!visible}>
                <nav aria-label="Main, mobile" className={`container ${styles.panelInner}`}>
                    <ul className={styles.panelLinks}>
                        {[...nav.links, nav.action].map((link) => (
                            <li key={link.href + link.label} className={styles.panelItem}>
                                <a className={styles.panelLink} href={href(link.href)} onClick={() => closeMenu(false)} data-menu-link>
                                    <span>{link.label}</span>
                                    <ArrowUpRight className={styles.panelArrow} size={32} weight="bold" aria-hidden="true" />
                                </a>
                            </li>
                        ))}
                    </ul>
                    <div className={styles.panelLanguage} data-menu-extra>
                        <LanguagePicker locale={locale} path={path} label={nav.languageLabel} variant="row" />
                    </div>
                    <div className={styles.panelFoot} data-menu-extra>
                        <a href={`mailto:${site.email}`}>{site.email}</a>
                        <a href={site.resume.href} download>
                            {site.resume.downloadLabel}
                        </a>
                        {site.socials.map((s) => (
                            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
                                {s.label}
                                <span className="visually-hidden"> {site.newTabLabel}</span>
                            </a>
                        ))}
                    </div>
                </nav>
            </div>
        </header>
    );
}
