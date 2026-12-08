"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowCounterClockwise, ArrowSquareOut, CheckCircle, FloppyDisk, WarningCircle } from "@phosphor-icons/react";
import { ObjectFields, Field } from "./Field";
import { SECTIONS, isObject, setIn, type Json, type JsonObject, type Path } from "./shape";
import { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, localePrefix, type Locale } from "@/data/locales";
import styles from "./admin.module.css";

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: string } | { kind: "error"; messages: string[] };

export function Editor({ initial, locale }: { initial: JsonObject; locale: Locale }) {
    const [content, setContent] = useState<JsonObject>(initial);
    const [savedText, setSavedText] = useState(() => JSON.stringify(initial));
    const [status, setStatus] = useState<Status>({ kind: "idle" });
    const [section, setSection] = useState(SECTIONS[0].key);

    const dirty = useMemo(() => JSON.stringify(content) !== savedText, [content, savedText]);

    const onChange = useCallback((path: Path, value: Json) => {
        setContent((prev) => setIn(prev, path, value) as JsonObject);
    }, []);

    const save = useCallback(async () => {
        setStatus({ kind: "saving" });
        try {
            const res = await fetch(`/api/admin/content?lang=${locale}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(content),
            });
            const data = (await res.json().catch(() => ({}))) as { errors?: string[] };
            if (!res.ok) {
                setStatus({ kind: "error", messages: data.errors ?? [`Saving failed (${res.status}).`] });
                return;
            }
            setSavedText(JSON.stringify(content));
            setStatus({ kind: "saved", at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
        } catch {
            setStatus({ kind: "error", messages: ["Couldn't reach the dev server. Is `npm run dev` still running?"] });
        }
    }, [content, locale]);

    // Each language is its own file; switching loads that file.
    function switchLanguage(next: string) {
        if (dirty && !window.confirm("You have unsaved changes. Switch language and lose them?")) return;
        window.location.href = next === DEFAULT_LOCALE ? "/admin" : `/admin?lang=${next}`;
    }

    function discard() {
        if (!window.confirm("Discard all unsaved changes?")) return;
        setContent(JSON.parse(savedText) as JsonObject);
        setStatus({ kind: "idle" });
    }

    // Ctrl+S / Cmd+S saves.
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                if (dirty) void save();
            }
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [dirty, save]);

    // Warn before leaving the page with unsaved changes.
    useEffect(() => {
        if (!dirty) return;
        function onBeforeUnload(e: BeforeUnloadEvent) {
            e.preventDefault();
        }
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [dirty]);

    const current = SECTIONS.find((s) => s.key === section) ?? SECTIONS[0];
    const sectionValue = content[current.key];
    // Sections in content.json that the list above doesn't know about still get edited.
    const extraSections = Object.keys(content).filter((k) => !SECTIONS.some((s) => s.key === k));
    const allSections = [...SECTIONS, ...extraSections.map((key) => ({ key, label: key, note: undefined }))];

    let statusText = "No changes";
    if (status.kind === "saving") statusText = "Saving...";
    else if (dirty) statusText = "Unsaved changes";
    else if (status.kind === "saved") statusText = `Saved at ${status.at}`;

    return (
        <div className={`${styles.shell} field-light`}>
            <header className={styles.bar}>
                <div className={styles.barTitle}>
                    <p className={styles.brand}>Content editor</p>
                    <p className={styles.barStatus} aria-live="polite">
                        {dirty ? <span className={styles.dot} aria-hidden="true" /> : status.kind === "saved" ? <CheckCircle size={16} aria-hidden="true" /> : null}
                        {statusText}
                    </p>
                </div>
                <div className={styles.barActions}>
                    <label className={styles.languageSelect}>
                        <span className="visually-hidden">Language</span>
                        <select className={styles.input} value={locale} onChange={(e) => switchLanguage(e.target.value)}>
                            {LOCALES.map((l) => (
                                <option key={l} value={l}>
                                    {LOCALE_NAMES[l]}
                                </option>
                            ))}
                        </select>
                    </label>
                    <a className={`${styles.button} ${styles.ghost}`} href={localePrefix(locale) || "/"} target="_blank" rel="noreferrer">
                        <ArrowSquareOut size={18} aria-hidden="true" />
                        <span className={styles.hideSmall}>View site</span>
                    </a>
                    <button type="button" className={`${styles.button} ${styles.ghost}`} onClick={discard} disabled={!dirty || status.kind === "saving"}>
                        <ArrowCounterClockwise size={18} aria-hidden="true" />
                        <span className={styles.hideSmall}>Discard</span>
                    </button>
                    <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => void save()} disabled={!dirty || status.kind === "saving"}>
                        <FloppyDisk size={18} aria-hidden="true" />
                        Save
                    </button>
                </div>
            </header>

            {status.kind === "error" ? (
                <div className={styles.errors} role="alert">
                    <p>
                        <WarningCircle size={18} aria-hidden="true" /> Nothing was saved. Fix these first:
                    </p>
                    <ul>
                        {status.messages.map((m) => (
                            <li key={m}>{m}</li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <div className={styles.layout}>
                <nav className={styles.sidebar} aria-label="Sections">
                    <label className={styles.sectionSelect}>
                        <span className={styles.label}>Section</span>
                        <select className={styles.input} value={current.key} onChange={(e) => setSection(e.target.value)}>
                            {allSections.map((s) => (
                                <option key={s.key} value={s.key}>
                                    {s.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <ul className={styles.sectionList}>
                        {allSections.map((s) => (
                            <li key={s.key}>
                                <button
                                    type="button"
                                    className={styles.sectionButton}
                                    aria-current={s.key === current.key ? "true" : undefined}
                                    onClick={() => setSection(s.key)}
                                >
                                    {s.label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>

                <main className={styles.main}>
                    <h1 className={styles.title}>{current.label}</h1>
                    {current.note ? <p className={styles.note}>{current.note}</p> : null}
                    <p className={styles.tip}>
                        Tip: wrap words in <code>==double equals==</code> to highlight them on the page. Changes show on the site after you save.
                    </p>
                    {isObject(sectionValue) ? (
                        <ObjectFields value={sectionValue} path={[current.key]} onChange={onChange} />
                    ) : sectionValue !== undefined ? (
                        <Field value={sectionValue} path={[current.key]} name={current.key} onChange={onChange} />
                    ) : (
                        <p className={styles.hint}>This section isn&apos;t in content.json.</p>
                    )}
                </main>
            </div>
        </div>
    );
}
