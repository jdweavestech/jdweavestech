import type { Metadata } from "next";
import { ProjectsPage } from "@/components/pages/ProjectsPage";
import { pageMetadata } from "@/lib/i18n";

export const metadata: Metadata = pageMetadata("/projects", "en");

export default function Projects() {
    return <ProjectsPage locale="en" />;
}
