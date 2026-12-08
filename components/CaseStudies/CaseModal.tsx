"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Swiper as SwiperInstance } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard } from "swiper/modules";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "@phosphor-icons/react";
import "swiper/css";
import "swiper/css/a11y";
import type { CaseStudy } from "@/data/content";
import { caseStudies } from "@/data/content";
import { Media } from "@/components/ui/Media";
import { gsap } from "@/lib/gsap";
import styles from "./CaseModal.module.css";
import { Rich } from "@/components/ui/Rich";

type Props = {
    study: CaseStudy;
    onClose: () => void;
};

/**
 * Accessible case study modal built on the native <dialog> element:
 * - showModal() makes the rest of the page inert, so focus stays inside
 * - Esc closes it (the cancel event), as do the close button and a click on the backdrop
 * - the parent returns focus to the row that opened it
 */
export function CaseModal({ study, onClose }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const closing = useRef(false);
    const labels = caseStudies.labels;
    const titleId = `case-title-${study.id}`;
    const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
    const [slide, setSlide] = useState(0);
    const total = study.images.length;

    const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Keep the latest onClose without re-running the open effect when the parent re-renders.
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    const requestClose = useCallback(() => {
        if (closing.current) return;
        closing.current = true;
        const dialog = dialogRef.current;
        const finish = () => {
            dialog?.close();
            onCloseRef.current();
        };
        if (reduceMotion() || !panelRef.current) {
            finish();
            return;
        }
        gsap.to(panelRef.current, { y: 32, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: finish });
    }, []);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        dialog.showModal();
        closeRef.current?.focus();
        document.body.classList.add("is-locked");

        // Opacity only (never visibility), so the focused close button stays focusable.
        if (!reduceMotion() && panelRef.current) {
            gsap.fromTo(panelRef.current, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" });
        }

        const onCancel = (e: Event) => {
            e.preventDefault();
            requestClose();
        };
        dialog.addEventListener("cancel", onCancel);

        return () => {
            dialog.removeEventListener("cancel", onCancel);
            document.body.classList.remove("is-locked");
            if (panelRef.current) gsap.killTweensOf(panelRef.current);
            if (dialog.open) dialog.close();
        };
    }, [requestClose]);

    return (
        <dialog
            ref={dialogRef}
            className={styles.dialog}
            aria-labelledby={titleId}
            onClick={(e) => {
                // A click on the dialog element itself is a click on the backdrop.
                if (e.target === dialogRef.current) requestClose();
            }}
        >
            <div ref={panelRef} className={`field-paper ${styles.panel}`}>
                <header className={styles.header}>
                    <div>
                        <p className={`small soft ${styles.kind}`}>
                            {study.nda ? <span className={styles.nda}>{labels.nda}</span> : null}
                            {study.year ? `${study.kind}, ${study.year}` : study.kind}
                        </p>
                        <h2 id={titleId} className={styles.title}>
                            {study.title}
                        </h2>
                    </div>
                    <button
                        ref={closeRef}
                        type="button"
                        className={styles.close}
                        onClick={requestClose}
                        aria-label={caseStudies.closeLabel}
                    >
                        <X size={24} weight="bold" aria-hidden="true" />
                    </button>
                </header>

                <section className={styles.gallery} aria-label={labels.gallery}>
                    {total > 1 ? (
                        <Swiper
                            modules={[A11y, Keyboard]}
                            keyboard={{ enabled: true, onlyInViewport: true }}
                            a11y={{ enabled: true }}
                            speed={reduceMotionSafe()}
                            spaceBetween={16}
                            slidesPerView={1}
                            onSwiper={setSwiper}
                            onSlideChange={(s) => setSlide(s.activeIndex)}
                        >
                            {study.images.map((image) => (
                                <SwiperSlide key={image.src}>
                                    <Media image={image} sizes="(min-width: 1200px) 1040px, 720px" />
                                </SwiperSlide>
                            ))}
                        </Swiper>
                    ) : total === 1 ? (
                        // One image needs no slider (Swiper also mis-sizes a lone slide).
                        <Media image={study.images[0]} sizes="(min-width: 1200px) 1040px, 720px" />
                    ) : null}
                    {total > 1 ? (
                        <div className={styles.galleryNav}>
                            <p className={`${styles.count} small tabular`} aria-live="polite">
                                {slide + 1} / {total}
                            </p>
                            <div className={styles.galleryButtons}>
                                <button
                                    type="button"
                                    className={styles.navButton}
                                    aria-label="Previous screenshot"
                                    disabled={slide === 0}
                                    onClick={() => swiper?.slidePrev()}
                                >
                                    <ArrowLeft size={20} weight="bold" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className={styles.navButton}
                                    aria-label="Next screenshot"
                                    disabled={slide === total - 1}
                                    onClick={() => swiper?.slideNext()}
                                >
                                    <ArrowRight size={20} weight="bold" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    ) : null}
                </section>

                {study.nda ? <p className={styles.ndaNote}>{labels.ndaNote}</p> : null}

                <dl className={styles.meta}>
                    <div>
                        <dt>{labels.role}</dt>
                        <dd>{study.role}</dd>
                    </div>
                    {study.duration ? (
                        <div>
                            <dt>{labels.duration}</dt>
                            <dd>{study.duration}</dd>
                        </div>
                    ) : null}
                    <div>
                        <dt>{labels.stack}</dt>
                        <dd>{study.stack.join(", ")}</dd>
                    </div>
                </dl>

                <div className={styles.story}>
                    <section>
                        <h3 className={styles.h3}>{labels.problem}</h3>
                        <p>{study.problem}</p>
                    </section>
                    <section>
                        <h3 className={styles.h3}>{labels.idea}</h3>
                        <p className={styles.idea}>{study.idea}</p>
                    </section>
                    <div className={study.aiDid.length > 0 ? styles.split : undefined}>
                        {study.aiDid.length > 0 ? (
                            <section className={styles.ai}>
                                <h3 className={styles.h3}>{labels.aiDid}</h3>
                                <ul className={styles.bullets}>
                                    {study.aiDid.map((line) => (
                                        <li key={line}>{line}</li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}
                        <section className={styles.me}>
                            <h3 className={styles.h3}>{labels.iDid}</h3>
                            <ul className={styles.bullets}>
                                {study.iDid.map((line) => (
                                    <li key={line}>{line}</li>
                                ))}
                            </ul>
                        </section>
                    </div>
                    <section>
                        <h3 className={styles.h3}>{labels.result}</h3>
                        <ul className={styles.results}>
                            {study.result.map((line) => (
                                <li key={line}>
                                    <Rich text={line} />
                                </li>
                            ))}
                        </ul>
                    </section>
                    {study.links.length > 0 ? (
                        <ul className={styles.links}>
                            {study.links.map((link) => (
                                <li key={link.label}>
                                    <a href={link.href} className={styles.link}>
                                        {link.label}
                                        <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            </div>
        </dialog>
    );
}

function reduceMotionSafe() {
    if (typeof window === "undefined") return 500;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500;
}
