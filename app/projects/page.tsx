import type { Metadata } from "next";
import { Nav } from "@/components/Nav/Nav";
import { Projects } from "@/components/Projects/Projects";
import { Footer } from "@/components/Footer/Footer";
import { HighlightObserver } from "@/components/ui/HighlightObserver";
import { projects, site } from "@/data/content";
import { plain } from "@/components/ui/Rich";

export const metadata: Metadata = {
    title: `${plain(projects.heading)} | ${site.name}`,
    description: plain(projects.intro),
    alternates: { canonical: "/projects" },
};

export default function ProjectsPage() {
    return (
        <>
            <Nav base="/" />
            <main id="main" tabIndex={-1}>
                <Projects />
            </main>
            <Footer />
            <HighlightObserver />
        </>
    );
}
