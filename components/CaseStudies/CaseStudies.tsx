"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import type { Content } from "@/data/content";
import { Media } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { gsap, useGSAP, MQ, ScrollTrigger } from "@/lib/gsap";
import styles from "./CaseStudies.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich, plain } from "@/components/ui/Rich";

// The modal (and Swiper with it) only loads when someone opens a case study.
const CaseModal = dynamic(() => import("./CaseModal").then((m) => m.CaseModal), { ssr: false });

/** `prefix` is the language part of the address ("" or "/es"), for the link to the Projects page. */
export function CaseStudies({ c, prefix = "" }: { c: Content; prefix?: string }) {
    const { caseStudies } = c;
    const [preview, setPreview] = useState(0);
    const [openIndex, setOpenIndex] = useState<number | null>(null);
    const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const previewRef = useRef<HTMLDivElement>(null);
    const items = caseStudies.items;

    // Crossfade the desktop preview when the hovered row changes.
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MQ.motion, () => {
                gsap.fromTo(previewRef.current, { opacity: 0.3, y: 10 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" });
            });
        },
        { dependencies: [preview] },
    );

    // On desktop, the preview also follows scrolling: the row crossing the middle of the
    // screen becomes the preview (hover and keyboard focus still change it too).
    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MQ.desktop, () => {
                triggerRefs.current.slice(0, items.length).forEach((row, i) => {
                    if (!row) return;
                    ScrollTrigger.create({
                        trigger: row,
                        start: "top 55%",
                        end: "bottom 55%",
                        onToggle: (self) => {
                            if (self.isActive) setPreview(i);
                        },
                    });
                });
            });
            return () => mm.revert();
        },
        { dependencies: [items.length] },
    );

    // Called right after the dialog has closed, so the page is interactive again:
    // focus goes straight back to the row that opened it.
    const openRef = useRef<number | null>(null);
    const open = (index: number) => {
        openRef.current = index;
        setOpenIndex(index);
    };
    const close = useCallback(() => {
        const index = openRef.current;
        openRef.current = null;
        setOpenIndex(null);
        if (index !== null) triggerRefs.current[index]?.focus();
    }, []);

    // Clamp the index: the list can shrink while the page is open (editing in /admin).
    const current = items[Math.min(preview, items.length - 1)];
    const opened = openIndex !== null ? items[openIndex] : undefined;

    return (
        <Reveal as="section" id="work" className={`field-light section ${styles.section}`} aria-labelledby="work-heading">
            <Backdrop variant="columns" />
            <div className={`container ${styles.grid}`}>
                <div className={styles.listCol} data-reveal-group>
                    <h2 id="work-heading" className="heading-section" data-reveal>
                        <Rich text={caseStudies.heading} variant="accent" />
                    </h2>
                    <p className="lead soft" data-reveal>
                        <Rich text={caseStudies.intro} />
                    </p>

                    <ul className={styles.list}>
                        {items.map((item, i) => (
                            <li key={item.id} className={styles.item} data-reveal>
                                {item.images[0] ? (
                                    <div className={styles.inlineImage}>
                                        <Media image={item.images[0]} sizes="720px" />
                                    </div>
                                ) : null}
                                <button
                                    ref={(el) => {
                                        triggerRefs.current[i] = el;
                                    }}
                                    type="button"
                                    className={styles.row}
                                    aria-haspopup="dialog"
                                    data-active={i === preview}
                                    onMouseEnter={() => setPreview(i)}
                                    onFocus={() => setPreview(i)}
                                    onClick={() => open(i)}
                                >
                                    <span className={styles.rowTop}>
                                        <span className={styles.title}>{item.title}</span>
                                        {item.year ? <span className={`${styles.year} tabular`}>{item.year}</span> : null}
                                    </span>
                                    <span className={styles.kind}>
                                        {item.nda ? <span className={styles.nda}>{caseStudies.labels.nda}</span> : null}
                                        {item.kind}
                                    </span>
                                    <span className={styles.summary}>{item.summary}</span>
                                    <span className={styles.open}>
                                        {caseStudies.openLabel}
                                        <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>

                    {caseStudies.allProjects.label ? (
                        <a className={styles.allProjects} href={prefix + caseStudies.allProjects.href} data-reveal>
                            {caseStudies.allProjects.label}
                            <ArrowRight size={20} weight="bold" aria-hidden="true" />
                        </a>
                    ) : null}
                </div>

                <div className={styles.previewCol} aria-hidden="true">
                    <div className={styles.previewSticky}>
                        <div ref={previewRef} className={styles.preview}>
                            {current?.images[0] ? <Media image={current.images[0]} sizes="560px" /> : null}
                            <p className={`small ${styles.previewCaption}`}>
                                {current ? (current.result[0] ? `${current.title}: ${plain(current.result[0])}` : current.title) : null}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {opened ? <CaseModal study={opened} labels={caseStudies.labels} closeLabel={caseStudies.closeLabel} onClose={close} /> : null}
        </Reveal>
    );
}
