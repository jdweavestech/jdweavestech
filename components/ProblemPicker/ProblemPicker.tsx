"use client";

import { useRef, useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import type { Content } from "@/data/content";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { requestContact } from "@/lib/events";
import { gsap, useGSAP, MQ, EASE } from "@/lib/gsap";
import styles from "./ProblemPicker.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

/**
 * The signature interaction: pick a problem and a work ticket prints with the approach,
 * the first step and the success measure. Built on native radio buttons, so arrow keys,
 * screen readers and no-JS fallbacks behave as expected.
 */
export function ProblemPicker({ c }: { c: Content }) {
    const { problems } = c;
    const [groupId, setGroupId] = useState(problems.groups[0].id);
    const group = problems.groups.find((g) => g.id === groupId) ?? problems.groups[0];
    const [problemId, setProblemId] = useState(group.problems[0].id);
    const problem = group.problems.find((p) => p.id === problemId) ?? group.problems[0];

    const ticketRef = useRef<HTMLDivElement>(null);
    const firstRun = useRef(true);

    // The ticket "prints": it unrolls from the top, then its lines settle in order.
    useGSAP(
        () => {
            if (firstRun.current) {
                firstRun.current = false;
                return;
            }
            const mm = gsap.matchMedia();
            mm.add(MQ.motion, () => {
                const tl = gsap.timeline({ defaults: { ease: EASE } });
                tl.fromTo(
                    ticketRef.current,
                    { clipPath: "inset(0% 0% 100% 0%)" },
                    { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power2.out", clearProps: "clipPath" },
                ).fromTo("[data-line]", { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06 }, "-=0.45");
            });
        },
        { scope: ticketRef, dependencies: [problem.id] },
    );

    function changeGroup(id: string) {
        const next = problems.groups.find((g) => g.id === id);
        if (!next) return;
        setGroupId(next.id);
        setProblemId(next.problems[0].id);
    }

    return (
        <Reveal as="section" id="problems" className={`field-dark section ${styles.section}`} aria-labelledby="problems-heading">
            <Backdrop variant="plain" />
            <div className={`container ${styles.grid}`} data-reveal-group>
                <div className={styles.picker}>
                    <h2 id="problems-heading" className="heading-section" data-reveal>
                        <Rich text={problems.heading} variant="accent" />
                    </h2>
                    <p className="lead soft" data-reveal>
                        <Rich text={problems.intro} />
                    </p>

                    <fieldset className={styles.switch} data-reveal>
                        <legend className={styles.switchLegend}>{problems.groupLabel}</legend>
                        {problems.groups.map((g) => (
                            <label key={g.id} className={styles.switchOption}>
                                <input
                                    type="radio"
                                    name="problem-group"
                                    value={g.id}
                                    checked={g.id === group.id}
                                    onChange={() => changeGroup(g.id)}
                                    className={styles.switchInput}
                                />
                                <span>{g.label}</span>
                            </label>
                        ))}
                    </fieldset>
                    <p className={`small soft ${styles.groupIntro}`} data-reveal>
                        {group.intro}
                    </p>

                    <fieldset className={styles.list} data-reveal>
                        <legend className="visually-hidden">{problems.listLabel}</legend>
                        {group.problems.map((p) => (
                            <label key={p.id} className={styles.option}>
                                <input
                                    type="radio"
                                    name="problem"
                                    value={p.id}
                                    checked={p.id === problem.id}
                                    onChange={() => setProblemId(p.id)}
                                    className={styles.optionInput}
                                />
                                <span className={styles.optionMark} aria-hidden="true" />
                                <span className={styles.optionText}>{p.title}</span>
                            </label>
                        ))}
                    </fieldset>
                </div>

                <div className={styles.ticketWrap} data-reveal>
                    <div ref={ticketRef} className={`field-paper ${styles.ticket}`} aria-live="polite">
                        <div className={styles.ticketHead} data-line>
                            <span>{problems.ticketTitle}</span>
                            <span>{group.label}</span>
                        </div>
                        <h3 className={styles.ticketTitle} data-line>
                            <span className="visually-hidden">{problems.ticketFor}: </span>
                            {problem.title}
                        </h3>
                        <dl className={styles.ticketBody}>
                            <div className={styles.ticketRow} data-line>
                                <dt>{problems.approachLabel}</dt>
                                <dd>{problem.approach}</dd>
                            </div>
                            <div className={styles.ticketRow} data-line>
                                <dt>{problems.firstStepLabel}</dt>
                                <dd>{problem.firstStep}</dd>
                            </div>
                            <div className={styles.ticketRow} data-line>
                                <dt>{problems.measureLabel}</dt>
                                <dd className={styles.measure}>{problem.measure}</dd>
                            </div>
                        </dl>
                        <div className={styles.ticketAction} data-line>
                            <Button
                                icon={<ArrowRight weight="bold" />}
                                onClick={() =>
                                    requestContact({
                                        audience: group.id === "business" ? "client" : "company",
                                        topic: problem.title,
                                    })
                                }
                            >
                                {problems.action}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </Reveal>
    );
}
