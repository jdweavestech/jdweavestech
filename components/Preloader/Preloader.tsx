import type { CSSProperties } from "react";
import type { Content } from "@/data/content";
import styles from "./Preloader.module.css";

/**
 * "Triage" intro, built in CSS only so it never waits for JavaScript.
 *
 * Three everyday problems stack up in large type and are struck through in blue one by one,
 * as if solved. Then the invitation "Bring me a problem." lands, and the screen splits open
 * like shutters to reveal the page. About 2.2 seconds in total.
 *
 * - Shown on every page load; skipped entirely with reduced motion (an inline script in
 *   app/layout.tsx adds `has-preloader` or `no-preloader` to <html> before first paint).
 * - pointer-events: none, so it never blocks a click; aria-hidden, so screen readers skip it.
 * - The page renders underneath it straight away, which keeps Largest Contentful Paint fast.
 */
export function Preloader({ c }: { c: Content }) {
    const { preloader, site } = c;
    return (
        <div className={styles.preloader} aria-hidden="true">
            <div className={`${styles.shutter} ${styles.shutterTop}`} />
            <div className={`${styles.shutter} ${styles.shutterBottom}`} />

            <div className={styles.content}>
                <p className={styles.brand}>{site.name}</p>

                <div className={styles.stack}>
                    <ul className={styles.problems}>
                        {preloader.problems.map((problem, i) => (
                            <li key={problem} className={styles.problem} style={{ "--i": i } as CSSProperties}>
                                <span className={styles.problemText}>{problem}</span>
                                <span className={styles.strike} />
                            </li>
                        ))}
                    </ul>
                    <p className={styles.line}>{preloader.line}</p>
                </div>
            </div>
        </div>
    );
}
