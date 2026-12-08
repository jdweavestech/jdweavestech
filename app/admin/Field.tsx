"use client";

import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash, UploadSimple } from "@phosphor-icons/react";
import {
    EMPTY_LIST_TEMPLATES,
    blankLike,
    hintFor,
    isImage,
    isObject,
    labelFor,
    summaryOf,
    type Json,
    type JsonObject,
    type Path,
} from "./shape";
import styles from "./admin.module.css";

export type OnChange = (path: Path, value: Json) => void;

type FieldProps = {
    value: Json;
    path: Path;
    name: string;
    onChange: OnChange;
};

/** Picks the right control for any value in content.json. */
export function Field({ value, path, name, onChange }: FieldProps) {
    if (isImage(value)) return <ImageField value={value} path={path} name={name} onChange={onChange} />;
    if (Array.isArray(value)) return <ListField value={value} path={path} name={name} onChange={onChange} />;
    if (isObject(value)) {
        return (
            <fieldset className={styles.group}>
                <legend className={styles.groupTitle}>{labelFor(name)}</legend>
                <ObjectFields value={value} path={path} onChange={onChange} />
            </fieldset>
        );
    }
    return <ScalarField value={value} path={path} name={name} onChange={onChange} />;
}

export function ObjectFields({ value, path, onChange }: { value: JsonObject; path: Path; onChange: OnChange }) {
    return (
        <div className={styles.fields}>
            {Object.entries(value).map(([key, child]) => (
                <Field key={key} value={child} path={[...path, key]} name={key} onChange={onChange} />
            ))}
        </div>
    );
}

function ScalarField({ value, path, name, onChange }: FieldProps) {
    const id = useId();
    const hint = hintFor(name);
    const hintId = hint ? `${id}-hint` : undefined;

    if (typeof value === "boolean") {
        return (
            <div className={styles.field}>
                <label className={styles.check}>
                    <input type="checkbox" checked={value} aria-describedby={hintId} onChange={(e) => onChange(path, e.target.checked)} />
                    <span>{labelFor(name)}</span>
                </label>
                {hint ? (
                    <p id={hintId} className={styles.hint}>
                        {hint}
                    </p>
                ) : null}
            </div>
        );
    }

    const label = (
        <label htmlFor={id} className={styles.label}>
            {labelFor(name)}
        </label>
    );
    const hintEl = hint ? (
        <p id={hintId} className={styles.hint}>
            {hint}
        </p>
    ) : null;

    if (typeof value === "number") {
        return (
            <div className={styles.field}>
                {label}
                {hintEl}
                <input
                    id={id}
                    type="number"
                    className={styles.input}
                    value={Number.isFinite(value) ? value : 0}
                    aria-describedby={hintId}
                    onChange={(e) => onChange(path, e.target.valueAsNumber || 0)}
                />
            </div>
        );
    }

    const text = typeof value === "string" ? value : "";
    const long = text.length > 70 || text.includes("\n");
    return (
        <div className={styles.field}>
            {label}
            {hintEl}
            {long ? (
                <textarea
                    id={id}
                    className={styles.input}
                    value={text}
                    rows={Math.min(10, Math.max(3, Math.ceil(text.length / 70)))}
                    aria-describedby={hintId}
                    onChange={(e) => onChange(path, e.target.value)}
                />
            ) : (
                <input id={id} type="text" className={styles.input} value={text} aria-describedby={hintId} onChange={(e) => onChange(path, e.target.value)} />
            )}
        </div>
    );
}

/** Reads an image's real pixel size in the browser. SVGs without a size report 0. */
function measure(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            resolve({ width: img.naturalWidth, height: img.naturalHeight });
            URL.revokeObjectURL(url);
        };
        img.onerror = () => {
            resolve({ width: 0, height: 0 });
            URL.revokeObjectURL(url);
        };
        img.src = url;
    });
}

type ImageValue = JsonObject & { src: string; width: number; height: number };

function ImageField({ value, path, name, onChange }: Omit<FieldProps, "value"> & { value: ImageValue }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function upload(file: File) {
        setBusy(true);
        setError(null);
        try {
            const size = await measure(file);
            const body = new FormData();
            body.append("file", file);
            const res = await fetch("/api/admin/upload", { method: "POST", body });
            const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string };
            if (!res.ok || !data.src) throw new Error(data.error ?? "Upload failed.");
            onChange(path, {
                ...value,
                src: data.src,
                // Keep the old size when the browser can't read one (some SVGs).
                width: size.width || value.width,
                height: size.height || value.height,
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : "Upload failed.");
        } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = "";
        }
    }

    const { src, width, height, ...rest } = value;
    return (
        <fieldset className={`${styles.group} ${styles.image}`}>
            <legend className={styles.groupTitle}>{labelFor(name)}</legend>
            <div className={styles.imageRow}>
                <div className={styles.preview}>
                    {/* A plain img on purpose: the preview must show freshly uploaded files straight away. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src ? <img src={src} alt="" /> : <span className={styles.hint}>No image</span>}
                </div>
                <div className={styles.fields}>
                    <div className={styles.uploadRow}>
                        <button type="button" className={styles.button} disabled={busy} onClick={() => inputRef.current?.click()}>
                            <UploadSimple size={18} aria-hidden="true" />
                            {busy ? "Uploading..." : "Upload new image"}
                        </button>
                        <span className={styles.hint}>
                            {width} x {height} px
                        </span>
                    </div>
                    <input
                        ref={inputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.avif,.svg"
                        className="visually-hidden"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void upload(file);
                        }}
                    />
                    {error ? (
                        <p className={styles.error} role="alert">
                            {error}
                        </p>
                    ) : null}
                    <ScalarField value={src} path={[...path, "src"]} name="src" onChange={onChange} />
                    {Object.entries(rest).map(([key, child]) => (
                        <Field key={key} value={child} path={[...path, key]} name={key} onChange={onChange} />
                    ))}
                    <details className={styles.more}>
                        <summary>Size in pixels</summary>
                        <div className={styles.pair}>
                            <ScalarField value={width} path={[...path, "width"]} name="width" onChange={onChange} />
                            <ScalarField value={height} path={[...path, "height"]} name="height" onChange={onChange} />
                        </div>
                    </details>
                </div>
            </div>
        </fieldset>
    );
}

function ListField({ value, path, name, onChange }: Omit<FieldProps, "value"> & { value: Json[] }) {
    const example = value.length > 0 ? value[value.length - 1] : EMPTY_LIST_TEMPLATES[name];
    const simple = value.every((item) => typeof item === "string");

    function move(from: number, to: number) {
        const next = value.slice();
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        onChange(path, next);
    }
    function remove(index: number) {
        if (!simple && !window.confirm(`Remove "${summaryOf(value[index], index)}"?`)) return;
        onChange(
            path,
            value.filter((_, i) => i !== index),
        );
    }
    function duplicate(index: number) {
        const copy: Json = structuredClone(value[index]);
        if (isObject(copy) && typeof copy.id === "string") copy.id = `${copy.id}-copy-${Date.now().toString(36)}`;
        const next = value.slice();
        next.splice(index + 1, 0, copy);
        onChange(path, next);
    }

    function tools(index: number) {
        return (
            <div className={styles.tools}>
                <button type="button" className={styles.icon} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label="Move up" title="Move up">
                    <ArrowUp size={18} />
                </button>
                <button
                    type="button"
                    className={styles.icon}
                    disabled={index === value.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label="Move down"
                    title="Move down"
                >
                    <ArrowDown size={18} />
                </button>
                {!simple ? (
                    <button type="button" className={styles.icon} onClick={() => duplicate(index)} aria-label="Duplicate" title="Duplicate">
                        <Copy size={18} />
                    </button>
                ) : null}
                <button type="button" className={`${styles.icon} ${styles.danger}`} onClick={() => remove(index)} aria-label="Remove" title="Remove">
                    <Trash size={18} />
                </button>
            </div>
        );
    }

    return (
        <fieldset className={`${styles.group} ${styles.list}`}>
            <legend className={styles.groupTitle}>
                {labelFor(name)} <span className={styles.count}>{value.length}</span>
            </legend>

            {simple ? (
                <ul className={styles.simpleList}>
                    {value.map((item, i) => (
                        <li key={i} className={styles.simpleItem}>
                            <input
                                type="text"
                                className={styles.input}
                                value={item as string}
                                aria-label={`${labelFor(name)} ${i + 1}`}
                                onChange={(e) => onChange([...path, i], e.target.value)}
                            />
                            {tools(i)}
                        </li>
                    ))}
                </ul>
            ) : (
                <ol className={styles.items}>
                    {value.map((item, i) => (
                        <li key={i}>
                            <details className={styles.item}>
                                <summary className={styles.itemHead}>
                                    <span className={styles.itemIndex}>{i + 1}</span>
                                    <span className={styles.itemTitle}>{summaryOf(item, i)}</span>
                                </summary>
                                <div className={styles.itemBody}>
                                    {tools(i)}
                                    {isObject(item) && !isImage(item) ? (
                                        <ObjectFields value={item} path={[...path, i]} onChange={onChange} />
                                    ) : (
                                        <Field value={item} path={[...path, i]} name={`${labelFor(name)} ${i + 1}`} onChange={onChange} />
                                    )}
                                </div>
                            </details>
                        </li>
                    ))}
                </ol>
            )}

            {example !== undefined ? (
                <button type="button" className={styles.add} onClick={() => onChange(path, [...value, blankLike(example)])}>
                    <Plus size={18} aria-hidden="true" />
                    Add {simple ? "item" : "an item"}
                </button>
            ) : (
                <p className={styles.hint}>This list is empty, so the editor doesn&apos;t know what an item looks like. Add the first one in data/content.json.</p>
            )}
        </fieldset>
    );
}
