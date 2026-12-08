"use client";

import { Fragment, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChatCircleText, PaperPlaneRight, X } from "@phosphor-icons/react";
import type { Content } from "@/data/content";
import { localePrefix, type Locale } from "@/data/locales";
import { requestContact } from "@/lib/events";
import styles from "./Assistant.module.css";

type Message = {
    id: number;
    role: "user" | "assistant";
    text: string;
    sources?: string[];
    /** The site had no answer: offer the contact form. */
    unknown?: boolean;
};

type Reply = { text: string; sources?: string[]; unknown?: boolean; mode?: "ai" | "local" };

/** Turns email addresses and web addresses in an answer into links. */
function Linked({ text }: { text: string }) {
    const parts = text.split(/(https?:\/\/[^\s,;)]+[^\s,;).]|[\w.+-]+@[\w-]+\.[\w.]+[\w])/g);
    return (
        <>
            {parts.map((part, i) => {
                if (/^https?:\/\//.test(part)) {
                    return (
                        <a key={i} href={part} target="_blank" rel="noopener noreferrer">
                            {part.replace(/^https?:\/\/(www\.)?/, "")}
                        </a>
                    );
                }
                if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(part)) {
                    return (
                        <a key={i} href={`mailto:${part}`}>
                            {part}
                        </a>
                    );
                }
                return <Fragment key={i}>{part}</Fragment>;
            })}
        </>
    );
}

/**
 * "Ask about Jom": a small chat panel that answers questions from the site's own content.
 * It is a non-modal dialog: the page stays usable, Esc closes it and focus returns to the
 * button that opened it. New answers are announced to screen readers.
 */
export function Assistant({ c, locale }: { c: Content; locale: Locale }) {
    const { assistant, site } = c;
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const nextId = useRef(1);
    const panelId = useId();
    const titleId = useId();
    const launcherRef = useRef<HTMLButtonElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const logRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        inputRef.current?.focus();
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setOpen(false);
                launcherRef.current?.focus();
            }
        }
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    // Keep the newest message in view.
    useEffect(() => {
        const log = logRef.current;
        if (log) log.scrollTop = log.scrollHeight;
    }, [messages, busy]);

    function add(message: Omit<Message, "id">) {
        const id = nextId.current++;
        setMessages((list) => [...list, { ...message, id }]);
    }

    async function ask(question: string) {
        const q = question.trim();
        if (!q || busy) return;
        const history = messages.map((m) => ({ role: m.role, text: m.text }));
        add({ role: "user", text: q });
        setDraft("");
        setBusy(true);
        try {
            const res = await fetch("/api/assistant", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question: q, locale, history }),
            });
            if (!res.ok) throw new Error(`Assistant replied ${res.status}`);
            const reply = (await res.json()) as Reply;
            add({ role: "assistant", text: reply.text, sources: reply.sources, unknown: reply.unknown });
        } catch {
            add({ role: "assistant", text: `${assistant.error} ${site.email}`, unknown: true });
        } finally {
            setBusy(false);
            inputRef.current?.focus();
        }
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        void ask(draft);
    }

    function goToContact() {
        setOpen(false);
        if (document.getElementById("contact")) requestContact({});
        else window.location.href = `${localePrefix(locale)}/#contact`;
    }

    return (
        <div className={styles.root}>
            <div
                id={panelId}
                role="dialog"
                aria-labelledby={titleId}
                className={`field-dark ${styles.panel}`}
                hidden={!open}
            >
                <div className={styles.head}>
                    <span className={styles.badge} aria-hidden="true">
                        <ChatCircleText size={22} weight="bold" />
                    </span>
                    <div className={styles.headText}>
                        <h2 id={titleId} className={styles.title}>
                            {assistant.title}
                        </h2>
                        <p className={styles.subtitle}>{assistant.subtitle}</p>
                    </div>
                    <button
                        type="button"
                        className={styles.close}
                        aria-label={assistant.closeLabel}
                        onClick={() => {
                            setOpen(false);
                            launcherRef.current?.focus();
                        }}
                    >
                        <X size={20} weight="bold" aria-hidden="true" />
                    </button>
                </div>

                <div ref={logRef} className={styles.log} role="log" aria-live="polite" aria-busy={busy}>
                    <div className={`${styles.message} ${styles.fromAssistant}`}>
                        <p>{assistant.greeting}</p>
                    </div>
                    {messages.length === 0 ? (
                        <ul className={styles.suggestions}>
                            {assistant.suggestions.map((s) => (
                                <li key={s}>
                                    <button type="button" className={styles.suggestion} onClick={() => void ask(s)}>
                                        {s}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    {messages.map((m) => (
                        <div key={m.id} className={`${styles.message} ${m.role === "user" ? styles.fromUser : styles.fromAssistant}`}>
                            {m.text.split(/\n{2,}/).map((para, i) => (
                                <p key={i}>
                                    <Linked text={para} />
                                </p>
                            ))}
                            {m.sources?.length ? (
                                <p className={styles.sources}>
                                    {assistant.sourcesLabel}: {m.sources.join(", ")}
                                </p>
                            ) : null}
                            {m.unknown ? (
                                <button type="button" className={styles.contact} onClick={goToContact}>
                                    {assistant.contactLabel}
                                    <ArrowRight size={16} weight="bold" aria-hidden="true" />
                                </button>
                            ) : null}
                        </div>
                    ))}
                    {busy ? (
                        <div className={`${styles.message} ${styles.fromAssistant} ${styles.thinking}`}>
                            <p>{assistant.thinking}</p>
                        </div>
                    ) : null}
                </div>

                <form className={styles.form} onSubmit={onSubmit}>
                    <label className="visually-hidden" htmlFor={`${panelId}-input`}>
                        {assistant.placeholder}
                    </label>
                    <input
                        ref={inputRef}
                        id={`${panelId}-input`}
                        className={styles.input}
                        type="text"
                        value={draft}
                        maxLength={500}
                        autoComplete="off"
                        placeholder={assistant.placeholder}
                        onChange={(e) => setDraft(e.target.value)}
                    />
                    <button type="submit" className={styles.send} aria-label={assistant.sendLabel} disabled={busy || !draft.trim()}>
                        <PaperPlaneRight size={20} weight="bold" aria-hidden="true" />
                    </button>
                </form>
            </div>

            <button
                ref={launcherRef}
                type="button"
                className={styles.launcher}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
            >
                {open ? <X size={22} weight="bold" aria-hidden="true" /> : <ChatCircleText size={22} weight="bold" aria-hidden="true" />}
                <span className={styles.launcherLabel}>{open ? assistant.closeLabel : assistant.launcher}</span>
            </button>
        </div>
    );
}
