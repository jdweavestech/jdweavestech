"use client";

import { useRef } from "react";
import type { Content } from "@/data/content";
import { gsap, useGSAP, MQ, EASE } from "@/lib/gsap";
import styles from "./Workflow.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

/**
 * The pinned section. On large screens with motion allowed, the section holds still while
 * the workflow slip prints one step at a time as you scroll. Everywhere else the steps simply
 * reveal in order. Everything is readable without JavaScript.
 */
export function Workflow({ c }: { c: Content }) {
    const { workflow } = c;
    const scope = useRef<HTMLElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();

            mm.add(`${MQ.motion} and (min-width: 1024px) and (min-height: 800px)`, () => {
                // The slip "prints": it starts as just its header and unrolls downward as you
                // scroll. Every step is fully drawn the whole time (no empty paper, no faded text);
                // only the visible length of the slip changes. Each step's number pops as it appears.
                const clip = scope.current?.querySelector<HTMLElement>("[data-slip]");
                const head = scope.current?.querySelector<HTMLElement>("[data-slip-head]");
                if (!clip || !head) return;
                const rows = gsap.utils.toArray<HTMLElement>("[data-step]");
                const hiddenBelowHead = () => {
                    const headBottom = head.getBoundingClientRect().bottom - clip.getBoundingClientRect().top + 12;
                    return Math.max(0, clip.offsetHeight - headBottom);
                };

                const tl = gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: {
                        trigger: gridRef.current,
                        start: "top top+=104",
                        end: () => `+=${rows.length * 220 + 160}`,
                        pin: true,
                        scrub: 0.5,
                        anticipatePin: 1,
                        invalidateOnRefresh: true,
                    },
                });

                tl.fromTo(
                    clip,
                    { clipPath: () => `inset(0px 0px ${hiddenBelowHead()}px 0px)` },
                    { clipPath: "inset(0px 0px 0px 0px)", duration: 1 },
                );
                const clipTop = clip.getBoundingClientRect().top;
                rows.forEach((row) => {
                    const at = (row.getBoundingClientRect().top - clipTop) / clip.offsetHeight;
                    tl.fromTo(
                        row.querySelector("[data-step-mark]"),
                        { scale: 0.3 },
                        { scale: 1, duration: 0.08, ease: "back.out(3)" },
                        Math.max(0, at - 0.06),
                    );
                });
            });

            mm.add(`${MQ.motion} and (max-width: 1023px), ${MQ.motion} and (max-height: 799px)`, () => {
                gsap.utils.toArray<HTMLElement>("[data-step], [data-result]").forEach((el) => {
                    gsap.from(el, {
                        y: 24,
                        opacity: 0,
                        duration: 0.7,
                        ease: EASE,
                        scrollTrigger: { trigger: el, start: "top 88%", once: true },
                    });
                });
            });

            mm.add(MQ.motion, () => {
                gsap.from("[data-head]", {
                    y: 28,
                    opacity: 0,
                    duration: 0.8,
                    ease: EASE,
                    stagger: 0.08,
                    scrollTrigger: { trigger: scope.current, start: "top 75%", once: true },
                });
            });

            return () => mm.revert();
        },
        { scope },
    );

    return (
        <section id="workflow" ref={scope} className={`field-dark ${styles.section}`} aria-labelledby="workflow-heading">
            <Backdrop variant="plain" />
            <div ref={gridRef} className={`container ${styles.grid}`}>
                <div className={styles.copy}>
                    <h2 id="workflow-heading" className="heading-section" data-head>
                        <Rich text={workflow.heading} variant="accent" />
                    </h2>
                    <p className="lead" data-head>
                        <Rich text={workflow.intro} />
                    </p>
                    <p className={`soft ${styles.note}`} data-head>
                        {workflow.note}
                    </p>
                    {workflow.tools.length ? (
                        <div className={styles.tools} data-head>
                            <h3 className={styles.toolsHeading}>{workflow.toolsHeading}</h3>
                            <dl className={styles.toolList}>
                                {workflow.tools.map((tool) => (
                                    <div key={tool.name} className={styles.tool}>
                                        <dt>{tool.name}</dt>
                                        <dd>{tool.use}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    ) : null}
                </div>

                <div className={styles.slipClip} data-slip>
                    <div className={`field-paper ${styles.slip}`}>
                        <div className={styles.slipHead} data-slip-head>
                            <span>{workflow.slipTitle}</span>
                            <span>{workflow.leadLabel}</span>
                        </div>
                        <ol className={styles.steps}>
                            {workflow.steps.map((step) => (
                                <li key={step.id} className={styles.step} data-step>
                                    <span className={styles.mark} data-step-mark aria-hidden="true" />
                                    <div className={styles.stepMain}>
                                        <div className={styles.stepLine}>
                                            <h3 className={styles.stepName}>{step.name}</h3>
                                            <span className={styles.leader} aria-hidden="true" />
                                            <span className={styles.lead}>
                                                <span className="visually-hidden">{workflow.leadLabel}: </span>
                                                {step.lead}
                                            </span>
                                        </div>
                                        <p className={styles.detail}>{step.detail}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <p className={styles.result} data-result>
                            <span>{workflow.resultLabel}</span>
                            <strong>{workflow.result}</strong>
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
