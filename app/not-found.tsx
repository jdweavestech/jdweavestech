import type { Metadata } from "next";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { Nav } from "@/components/Nav/Nav";
import { Footer } from "@/components/Footer/Footer";
import { Backdrop } from "@/components/ui/Backdrop";
import { Button } from "@/components/ui/Button";
import { DEFAULT_LOCALE, getContent } from "@/data/content";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
    title: "Page not found",
    robots: { index: false, follow: true },
};

/** Where a lost visitor most likely wants to go. */
const SECTIONS = [
    { label: "Pick your problem", href: "/#problems" },
    { label: "Selected work", href: "/#work" },
    { label: "All projects", href: "/projects" },
    { label: "How I work with AI", href: "/#workflow" },
    { label: "Contact", href: "/#contact" },
];

/** Shown for any address that doesn't exist (a 404). */
export default function NotFound() {
    const c = getContent(DEFAULT_LOCALE);
    return (
        <>
            <Nav c={c} locale={DEFAULT_LOCALE} page="projects" />
            <main id="main" tabIndex={-1}>
                <section className={`field-light ${styles.section}`} aria-labelledby="not-found-heading">
                    <Backdrop variant="columns" />
                    <div className={`container ${styles.inner}`}>
                        <p className={`small soft tabular ${styles.code}`}>Error 404</p>
                        <h1 id="not-found-heading" className="heading-display">
                            Page not found
                        </h1>
                        <p className={`lead soft ${styles.lead}`}>
                            The page you were looking for doesn&apos;t exist or has moved. Head back to the homepage, or
                            jump straight to one of these sections.
                        </p>
                        <ul className={styles.links}>
                            {SECTIONS.map((s) => (
                                <li key={s.href}>
                                    <a href={s.href}>{s.label}</a>
                                </li>
                            ))}
                        </ul>
                        <Button href="/" icon={<ArrowRight weight="bold" />}>
                            Back to the homepage
                        </Button>
                    </div>
                </section>
            </main>
            <Footer c={c} />
        </>
    );
}
