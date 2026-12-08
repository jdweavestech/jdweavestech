"use client";

import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import styles from "./Backdrop.module.css";

export type BackdropVariant = "columns" | "dots" | "squares" | "rules" | "plain";

type Props = {
    variant: BackdropVariant;
    /** Small "+" registration marks at the section's four corners, like a technical drawing. */
    marks?: boolean;
};

/**
 * Faint drafting-table graphics behind a section. Purely decorative: aria-hidden, no pointer
 * events, painted under the content.
 * - "columns" traces the page grid and draws its lines in when the section scrolls into view.
 * - "plain" shows only the corner registration marks.
 *
 * Place it as the first child of a section; globals.css lifts the section's other children above it.
 */
export function Backdrop({ variant, marks = true }: Props) {
    const scope = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MQ.motion, () => {
                if (variant === "columns") {
                    gsap.from("[data-col]", {
                        scaleY: 0,
                        transformOrigin: "top center",
                        duration: 1.4,
                        ease: "power3.out",
                        stagger: 0.07,
                        scrollTrigger: { trigger: scope.current, start: "top 85%", once: true },
                    });
                }
            });
            return () => mm.revert();
        },
        { scope },
    );

    return (
        <div ref={scope} className={styles.backdrop} data-backdrop aria-hidden="true">
            <div className={`container ${styles.frame}`}>
                {variant === "columns" ? (
                    <div className={styles.columns}>
                        {Array.from({ length: 7 }, (_, i) => (
                            <span key={i} data-col />
                        ))}
                    </div>
                ) : null}
                {variant === "dots" || variant === "squares" || variant === "rules" ? <div className={styles[variant]} /> : null}

                {marks ? (
                    <>
                        <span className={`${styles.mark} ${styles.topLeft}`} />
                        <span className={`${styles.mark} ${styles.topRight}`} />
                        <span className={`${styles.mark} ${styles.bottomLeft}`} />
                        <span className={`${styles.mark} ${styles.bottomRight}`} />
                    </>
                ) : null}
            </div>
        </div>
    );
}
