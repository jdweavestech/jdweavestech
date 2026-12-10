import type { Content } from "@/data/content";
import styles from "./Footer.module.css";

export function Footer({ c }: { c: Content }) {
    const { footer, site } = c;
    const year = new Date().getFullYear();
    return (
        <footer className={`field-dark ${styles.footer}`}>
            <div className="container">
                <p className={styles.name} aria-hidden="true">
                    <svg viewBox="0 0 1000 220" preserveAspectRatio="xMinYMax meet" focusable="false">
                        <text x="0" y="178" textLength="1000" lengthAdjust="spacing">
                            {site.wordmark}
                        </text>
                    </svg>
                </p>
                <div className={styles.line}>
                    <p>{footer.line}</p>
                    <ul className={styles.links}>
                        <li>
                            <a href={`mailto:${site.email}`}>{footer.emailLabel}</a>
                        </li>
                        {site.socials.map((s) => (
                            <li key={s.label}>
                                <a href={s.href} rel="noopener noreferrer" target="_blank">
                                    {s.label}
                                    <span className="visually-hidden"> {site.newTabLabel}</span>
                                </a>
                            </li>
                        ))}
                        <li>
                            <a href={site.resume.href} download>
                                {site.resume.label}
                            </a>
                        </li>
                    </ul>
                    <p className={`soft ${styles.end}`}>
                        &copy; {year} {footer.copyright}
                    </p>
                </div>
            </div>
        </footer>
    );
}
