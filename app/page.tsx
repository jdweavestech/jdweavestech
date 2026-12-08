import { Nav } from "@/components/Nav/Nav";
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
import { HighlightObserver } from "@/components/ui/HighlightObserver";
import { site, glance, experience } from "@/data/content";

export default function Home() {
    const personJsonLd = {
        "@context": "https://schema.org",
        "@type": "Person",
        name: site.fullName,
        alternateName: site.name,
        jobTitle: glance.rows[0]?.value ?? site.role,
        url: site.url,
        email: site.email,
        sameAs: site.socials.map((s) => s.href),
        knowsAbout: experience.skills.flatMap((g) => g.items),
    };

    return (
        <>
            <Nav />
            <main id="main" tabIndex={-1}>
                <Hero />
                <Glance />
                <Contribute />
                <ProblemPicker />
                <CaseStudies />
                <Workflow />
                <Together />
                <Experience />
                <Contact />
            </main>
            <Footer />
            <HighlightObserver />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />
        </>
    );
}
