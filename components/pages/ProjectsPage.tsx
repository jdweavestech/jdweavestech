import { Nav } from "@/components/Nav/Nav";
import { Projects } from "@/components/Projects/Projects";
import { Footer } from "@/components/Footer/Footer";
import { Assistant } from "@/components/Assistant/Assistant";
import { HighlightObserver } from "@/components/ui/HighlightObserver";
import { getContent, localePrefix, type Locale } from "@/data/content";

/** The Projects page, in any language. Used by /projects and by /es/projects and so on. */
export function ProjectsPage({ locale }: { locale: Locale }) {
    const c = getContent(locale);
    return (
        <>
            <Nav c={c} locale={locale} page="projects" />
            <main id="main" tabIndex={-1}>
                <Projects c={c} prefix={localePrefix(locale)} />
            </main>
            <Footer c={c} />
            <Assistant c={c} locale={locale} />
            <HighlightObserver />
        </>
    );
}
