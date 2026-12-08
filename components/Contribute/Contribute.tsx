"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { Content } from "@/data/content";
import { Media } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { gsap, useGSAP, MQ, EASE } from "@/lib/gsap";
import styles from "./Contribute.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich, plain } from "@/components/ui/Rich";

export function Contribute({ c }: { c: Content }) {
    const { contribute } = c;
    const [active, setActive] = useState(0);
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const scope = useRef<HTMLDivElement>(null);
    const firstRun = useRef(true);
    const items = contribute.items;
    const item = items[active];

    // Animate only when the visitor switches tabs, not on first render.
    useGSAP(
        () => {
            if (firstRun.current) {
                firstRun.current = false;
                return;
            }
            const mm = gsap.matchMedia();
            mm.add(MQ.motion, () => {
                gsap.fromTo("[data-swap]", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: EASE, stagger: 0.05 });
                gsap.fromTo("[data-plate]", { scale: 1.04, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.6, ease: EASE });
            });
        },
        { scope, dependencies: [active] },
    );

    function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
        const last = items.length - 1;
        let next: number | null = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index === last ? 0 : index + 1;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index === 0 ? last : index - 1;
        if (e.key === "Home") next = 0;
        if (e.key === "End") next = last;
        if (next === null) return;
        e.preventDefault();
        setActive(next);
        tabRefs.current[next]?.focus();
    }

    return (
        <Reveal as="section" id="contribute" className={`field-light section ${styles.section}`} aria-labelledby="contribute-heading">
            <Backdrop variant="squares" />
            <div ref={scope} className={`container ${styles.grid}`} data-reveal-group>
                <div className={styles.plateWrap} data-reveal>
                    <div className={styles.plate} data-plate>
                        <Media image={item.image} sizes="(min-width: 1200px) 600px, 720px" />
                    </div>
                </div>

                <div className={styles.content}>
                    <div className={styles.head}>
                        <h2 id="contribute-heading" className="heading-section" data-reveal>
                            <Rich text={contribute.heading} variant="accent" />
                        </h2>
                        <p className="lead soft" data-reveal>
                            <Rich text={contribute.intro} />
                        </p>
                    </div>

                    <div role="tablist" aria-label={plain(contribute.heading)} className={styles.tabs} data-reveal>
                        {items.map((it, i) => (
                            <button
                                key={it.id}
                                ref={(el) => {
                                    tabRefs.current[i] = el;
                                }}
                                role="tab"
                                type="button"
                                id={`contribute-tab-${it.id}`}
                                aria-selected={i === active}
                                aria-controls="contribute-panel"
                                tabIndex={i === active ? 0 : -1}
                                className={styles.tab}
                                onClick={() => setActive(i)}
                                onKeyDown={(e) => onKeyDown(e, i)}
                            >
                                {it.tab}
                            </button>
                        ))}
                    </div>

                    <div
                        id="contribute-panel"
                        role="tabpanel"
                        aria-labelledby={`contribute-tab-${item.id}`}
                        tabIndex={0}
                        className={styles.panel}
                        data-reveal
                    >
                        <h3 className={styles.title} data-swap>
                            <Rich text={item.title} variant="accent" />
                        </h3>
                        <p className={styles.body} data-swap>
                            {item.body}
                        </p>
                        <div className={styles.example} data-swap>
                            <p className={`small ${styles.exampleLabel}`}>{item.exampleLabel}</p>
                            <p>{item.example}</p>
                        </div>
                    </div>
                </div>
            </div>
        </Reveal>
    );
}
