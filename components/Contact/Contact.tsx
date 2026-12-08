"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CaretDown, CheckCircle, DownloadSimple, EnvelopeSimple, Info, WarningCircle } from "@phosphor-icons/react";
import type { Content, AudienceId, FormField } from "@/data/content";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { CONTACT_EVENT, type ContactRequest } from "@/lib/events";
import styles from "./Contact.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

type Values = Record<string, string>;
type Errors = Record<string, string>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateField(field: FormField, raw: string | undefined, contact: Content["contact"]): string | null {
    const value = (raw ?? "").trim();
    const label = field.label.toLowerCase();
    if (field.required && !value) {
        if (field.requiredMessage) return field.requiredMessage;
        return (field.type === "select" ? contact.validation.select : contact.validation.required).replace("{label}", label);
    }
    if (value && field.type === "email" && !EMAIL_PATTERN.test(value)) return contact.validation.email;
    if (value && field.minLength && value.length < field.minLength) {
        return contact.validation.minLength.replace("{min}", String(field.minLength));
    }
    return null;
}

export function Contact({ c }: { c: Content }) {
    const { contact, site } = c;
    const [audienceId, setAudienceId] = useState<AudienceId>("client");
    const [values, setValues] = useState<Values>({});
    const [errors, setErrors] = useState<Errors>({});
    const [attempted, setAttempted] = useState(false);
    const [sent, setSent] = useState(false);
    const [sending, setSending] = useState(false);
    const [sendFailed, setSendFailed] = useState(false);
    const summaryRef = useRef<HTMLDivElement>(null);
    const successRef = useRef<HTMLDivElement>(null);
    const formId = useId();

    const audience = contact.audiences.find((a) => a.id === audienceId) ?? contact.audiences[0];

    // Other sections can choose the audience and suggest a topic (see lib/events.ts).
    useEffect(() => {
        const onRequest = (e: Event) => {
            const { audience: next, topic } = (e as CustomEvent<ContactRequest>).detail;
            if (next) setAudienceId(next);
            setSent(false);
            if (topic) {
                setValues((v) => (v.message?.trim() ? v : { ...v, message: `About: ${topic}\n\n` }));
            }
        };
        window.addEventListener(CONTACT_EVENT, onRequest);
        return () => window.removeEventListener(CONTACT_EVENT, onRequest);
    }, []);

    useEffect(() => {
        if (sent) successRef.current?.focus();
    }, [sent]);

    function validateAll(current: Values): Errors {
        const next: Errors = {};
        for (const field of audience.fields) {
            const error = validateField(field, current[field.name], contact);
            if (error) next[field.name] = error;
        }
        return next;
    }

    function update(name: string, value: string) {
        const next = { ...values, [name]: value };
        setValues(next);
        if (attempted) setErrors(validateAll(next));
    }

    function switchAudience(id: AudienceId) {
        setAudienceId(id);
        setErrors({});
        setAttempted(false);
    }

    async function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (sending) return;
        setAttempted(true);
        setSendFailed(false);
        const found = validateAll(values);
        setErrors(found);
        if (Object.keys(found).length) {
            requestAnimationFrame(() => summaryRef.current?.focus());
            return;
        }

        const name = (values.name ?? "").trim();
        const subject = `${audience.label} enquiry from ${name}`;
        // Dropdowns hold a short value; send the label the visitor actually picked.
        const answer = (f: (typeof audience.fields)[number]) => {
            const v = (values[f.name] ?? "").trim();
            return f.options?.find((o) => o.value === v)?.label ?? v;
        };

        // No form service set: fall back to the visitor's email app.
        if (!contact.formEndpoint) {
            const lines = audience.fields.map((f) => `${f.label}: ${answer(f) || "-"}`);
            const body = [`I'm a ${audience.label.toLowerCase()}.`, "", ...lines].join("\n");
            window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            setSent(true);
            return;
        }

        // Formspree, sent the same way as the previous site: form data, JSON reply.
        // The field names become the labels in the email Formspree sends you.
        const data = new FormData();
        data.append("_subject", subject);
        data.append("I am a", audience.label);
        for (const field of audience.fields) {
            data.append(field.name === "email" ? "email" : field.label, answer(field));
        }
        // Spam trap: real visitors never see this field, so it stays empty.
        const trap = e.currentTarget.elements.namedItem("_gotcha");
        data.append("_gotcha", trap instanceof HTMLInputElement ? trap.value : "");

        setSending(true);
        try {
            const res = await fetch(contact.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
            if (!res.ok) throw new Error(`Form service replied ${res.status}`);
            setValues({});
            setAttempted(false);
            setSent(true);
        } catch {
            setSendFailed(true);
        } finally {
            setSending(false);
        }
    }

    function reset() {
        setValues({});
        setErrors({});
        setAttempted(false);
        setSent(false);
        setSendFailed(false);
    }

    const errorList = audience.fields.filter((f) => errors[f.name]);

    return (
        <Reveal as="section" id="contact" className={`field-light section ${styles.section}`} aria-labelledby="contact-heading">
            <Backdrop variant="squares" />
            <div className={`container ${styles.grid}`}>
                <div className={styles.side} data-reveal-group>
                    <h2 id="contact-heading" tabIndex={-1} className={`heading-section ${styles.heading}`} data-reveal>
                        <Rich text={contact.heading} variant="accent" />
                    </h2>
                    <p className="lead" data-reveal>
                        {contact.intro}
                    </p>
                    {contact.notice ? (
                        <p className={styles.notice} data-reveal>
                            <Info size={22} weight="bold" aria-hidden="true" />
                            <span>{contact.notice}</span>
                        </p>
                    ) : null}

                    <div className={styles.direct} data-reveal>
                        <h3 className={styles.directHeading}>{contact.directHeading}</h3>
                        <ul className={styles.directList}>
                            <li>
                                <a href={`mailto:${site.email}`} className={styles.directLink}>
                                    <EnvelopeSimple size={20} aria-hidden="true" />
                                    {site.email}
                                </a>
                            </li>
                            {site.socials.map((s) => (
                                <li key={s.label}>
                                    <a href={s.href} className={styles.directLink} rel="noopener noreferrer" target="_blank">
                                        <ArrowRight size={20} aria-hidden="true" />
                                        {s.label}
                                        <span className="visually-hidden"> {site.newTabLabel}</span>
                                    </a>
                                </li>
                            ))}
                            <li>
                                <a href={site.resume.href} download className={styles.directLink}>
                                    <DownloadSimple size={20} aria-hidden="true" />
                                    {site.resume.downloadLabel}
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className={`field-paper ${styles.formWrap}`} data-reveal-group>
                    <fieldset className={styles.switch} data-reveal>
                        <legend className={styles.switchLegend}>{contact.chooserLabel}</legend>
                        <div className={styles.switchOptions}>
                            {contact.audiences.map((a) => (
                                <label key={a.id} className={styles.switchOption}>
                                    <input
                                        type="radio"
                                        name="audience"
                                        value={a.id}
                                        checked={a.id === audience.id}
                                        onChange={() => switchAudience(a.id)}
                                        className={styles.switchInput}
                                    />
                                    <span>{a.label}</span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <p className={`soft ${styles.audienceIntro}`} aria-live="polite" data-reveal>
                        {audience.intro}
                    </p>

                    {sent ? (
                        <div ref={successRef} tabIndex={-1} className={styles.success} role="status">
                            <CheckCircle size={32} weight="bold" aria-hidden="true" />
                            <h3 className={styles.successTitle}>{contact.successTitle}</h3>
                            <p>
                                {contact.successBody} <a href={`mailto:${site.email}`}>{site.email}</a>
                            </p>
                            <Button variant="secondary" onClick={reset}>
                                {contact.resetLabel}
                            </Button>
                        </div>
                    ) : (
                        <form id={formId} className={styles.form} noValidate onSubmit={onSubmit} data-reveal>
                            {errorList.length > 0 ? (
                                <div ref={summaryRef} tabIndex={-1} className={styles.summary} role="alert">
                                    <p className={styles.summaryTitle}>
                                        <WarningCircle size={22} weight="bold" aria-hidden="true" />
                                        {contact.errorSummary}
                                    </p>
                                    <ul>
                                        {errorList.map((f) => (
                                            <li key={f.name}>
                                                <a href={`#${formId}-${f.name}`}>{errors[f.name]}</a>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : null}

                            {audience.fields.map((field) => (
                                <Field
                                    key={`${audience.id}-${field.name}`}
                                    id={`${formId}-${field.name}`}
                                    field={field}
                                    value={values[field.name] ?? ""}
                                    error={errors[field.name]}
                                    onChange={(v) => update(field.name, v)}
                                    optionalLabel={contact.optionalLabel}
                                    choosePlaceholder={contact.choosePlaceholder}
                                />
                            ))}

                            {/* Spam trap for bots, hidden from people and screen readers. */}
                            <div className={styles.trap} aria-hidden="true">
                                <label htmlFor={`${formId}-gotcha`}>Leave this field empty</label>
                                <input id={`${formId}-gotcha`} type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
                            </div>

                            {sendFailed ? (
                                <p className={styles.sendError} role="alert">
                                    <WarningCircle size={22} weight="bold" aria-hidden="true" />
                                    <span>
                                        {contact.sendError} <a href={`mailto:${site.email}`}>{site.email}</a>
                                    </span>
                                </p>
                            ) : null}

                            <div className={styles.submitRow}>
                                <Button type="submit" icon={<ArrowRight weight="bold" />} disabled={sending} aria-busy={sending || undefined}>
                                    {sending ? contact.sendingLabel : audience.submitLabel}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </Reveal>
    );
}

type FieldProps = {
    id: string;
    field: FormField;
    value: string;
    error?: string;
    onChange: (value: string) => void;
    optionalLabel: string;
    choosePlaceholder: string;
};

function Field({ id, field, value, error, onChange, optionalLabel, choosePlaceholder }: FieldProps) {
    const hintId = field.hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
    const common = {
        id,
        name: field.name,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
        "aria-required": field.required || undefined,
        className: styles.control,
    };

    return (
        <div className={styles.field} data-invalid={error ? "true" : undefined}>
            <label htmlFor={id} className={styles.label}>
                {field.label}
                {field.required ? null : <span className={styles.optional}> ({optionalLabel})</span>}
            </label>
            {field.hint ? (
                <p id={hintId} className={`small ${styles.hint}`}>
                    {field.hint}
                </p>
            ) : null}

            {field.type === "textarea" ? (
                <textarea {...common} rows={5} value={value} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
            ) : field.type === "select" ? (
                <div className={styles.selectWrap}>
                    <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
                        <option value="">{choosePlaceholder}</option>
                        {field.options?.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                    <CaretDown className={styles.caret} size={18} weight="bold" aria-hidden="true" />
                </div>
            ) : (
                <input
                    {...common}
                    type={field.type}
                    value={value}
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    onChange={(e) => onChange(e.target.value)}
                />
            )}

            {error ? (
                <p id={errorId} className={styles.error}>
                    <WarningCircle size={18} weight="bold" aria-hidden="true" />
                    {error}
                </p>
            ) : null}
        </div>
    );
}
