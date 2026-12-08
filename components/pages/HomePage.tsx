import { Nav } from "@/components/Nav/Nav";
import { Preloader } from "@/components/Preloader/Preloader";
import { Hero } from "@/components/Hero/Hero";
import { Glance } from "@/components/Glance/Glance";
import { Contribute } from "@/components/Contribute/Contribute";
import { ProblemPicker } from "@/components/ProblemPicker/ProblemPicker";
import { CaseStudies } from "@/components/CaseStudies/CaseStudies";
import { Workflow } from "@/components/Workflow/Workflow";
import { Together } from "@/components/Together/Together";
import { Experience } from "@/components/Experience/Experience";
import { Contact } from "@/components/Contact/Contact";
import { Footer } from "@/components/Footer/Footer";
import { Assistant } from "@/components/Assistant/Assistant";
import { HighlightObserver } from "@/components/ui/HighlightObserver";
import { getContent, localePrefix, type Locale } from "@/data/content";

/** The one-page home page, in any language. Used by / and by /es, /de, /fr and /ja. */
export function HomePage({ locale }: { locale: Locale }) {
    const c = getContent(locale);
    const { site, glance, experience } = c;
    const prefix = localePrefix(locale);

    const personJsonLd = {
        "@context": "https://schema.org",
        "@type": "Person",
        name: site.fullName,
        alternateName: site.name,
        jobTitle: glance.rows[0]?.value ?? site.role,
        url: site.url + prefix,
        email: site.email,
        sameAs: site.socials.map((s) => s.href),
        knowsAbout: experience.skills.flatMap((g) => g.items),
        knowsLanguage: "en",
    };

    return (
        <>
            <Preloader c={c} />
            <Nav c={c} locale={locale} page="home" />
            <main id="main" tabIndex={-1}>
                <Hero c={c} />
                <Glance c={c} />
                <Contribute c={c} />
                <ProblemPicker c={c} />
                <CaseStudies c={c} prefix={prefix} />
                <Workflow c={c} />
                <Together c={c} />
                <Experience c={c} />
                <Contact c={c} />
            </main>
            <Footer c={c} />
            <Assistant c={c} locale={locale} />
            <HighlightObserver />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        </>
    );
}
