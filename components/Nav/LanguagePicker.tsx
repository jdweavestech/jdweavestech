"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CaretDown, Check, Translate } from "@phosphor-icons/react";
import { LOCALES, LOCALE_NAMES, localePrefix, type Locale } from "@/data/locales";
import styles from "./LanguagePicker.module.css";

type Props = {
    locale: Locale;
    /** The page path without a language prefix: "/" or "/projects". */
    path: string;
    label: string;
    /** "menu": a button that opens a list (nav bar). "row": all languages side by side (mobile menu). */
    variant?: "menu" | "row";
};

/** The address of `path` in another language: "/projects" becomes "/es/projects". */
export function localeHref(locale: Locale, path: string) {
    const prefix = localePrefix(locale);
    if (path === "/") return prefix || "/";
    return prefix + path;
}

/**
 * Plain links to the same page in each language, so it works without JavaScript and search
 * engines can follow them. The menu version is a disclosure: a button that shows and hides
 * the list, closed by Esc, a click outside, or choosing a language.
 */
export function LanguagePicker({ locale, path, label, variant = "menu" }: Props) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        function onPointer(e: PointerEvent) {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        }
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        }
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const links = LOCALES.map((l) => (
        <li key={l}>
            <a
                className={styles.option}
                href={localeHref(l, path)}
                hrefLang={l}
                lang={l}
                aria-current={l === locale ? "true" : undefined}
                onClick={() => setOpen(false)}
            >
                <span>{LOCALE_NAMES[l]}</span>
                {l === locale ? <Check size={16} weight="bold" aria-hidden="true" /> : null}
            </a>
        </li>
    ));

    if (variant === "row") {
        return (
            <nav aria-label={label} className={styles.row}>
                <Translate size={20} weight="bold" aria-hidden="true" />
                <ul>{links}</ul>
            </nav>
        );
    }

    return (
        <div ref={rootRef} className={styles.root}>
            <button
                ref={buttonRef}
                type="button"
                className={styles.button}
                aria-expanded={open}
                aria-controls={listId}
                aria-label={`${label}: ${LOCALE_NAMES[locale]}`}
                onClick={() => setOpen((v) => !v)}
            >
                <Translate size={18} weight="bold" aria-hidden="true" />
                <span className={styles.code}>{locale.toUpperCase()}</span>
                <CaretDown size={14} weight="bold" aria-hidden="true" className={styles.caret} />
            </button>
            <ul id={listId} className={styles.list} hidden={!open}>
                {links}
            </ul>
        </div>
    );
}
