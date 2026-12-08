import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import type { Content } from "@/data/content";
import { Reveal } from "@/components/ui/Reveal";
import styles from "./Experience.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

export function Experience({ c }: { c: Content }) {
    const { experience, site } = c;
    return (
        <Reveal as="section" id="experience" className={`field-dark section ${styles.section}`} aria-labelledby="experience-heading">
            <Backdrop variant="plain" />
            <div className="container">
                <div className={styles.head} data-reveal-group>
                    <h2 id="experience-heading" className="heading-section" data-reveal>
                        <Rich text={experience.heading} variant="accent" />
                    </h2>
                    <p className="lead soft" data-reveal>
                        {experience.intro}{" "}
                        <a className={styles.resume} href={site.resume.href} download>
                            {site.resume.downloadLabel}
                            <DownloadSimple size={18} weight="bold" aria-hidden="true" />
                        </a>
                    </p>
                </div>

                <ol className={styles.timeline} data-reveal-group>
                    {experience.timeline.map((entry) => (
                        <li key={entry.years} className={styles.entry} data-reveal>
                            <p className={`${styles.years} tabular`}>{entry.years}</p>
                            <div className={styles.body}>
                                <blockquote className={styles.lesson}>
                                    <p><Rich text={entry.lesson} variant="accent" /></p>
                                </blockquote>
                                <p className={styles.role}>
                                    {entry.role}, {entry.place}
                                </p>
                                <p className="soft">{entry.detail}</p>
                            </div>
                        </li>
                    ))}
                </ol>

                <div className={styles.skills} data-reveal-group>
                    <h3 className={styles.skillsHeading} data-reveal>
                        {experience.skillsHeading}
                    </h3>
                    <div className={styles.skillGrid}>
                        {experience.skills.map((group) => (
                            <div key={group.title} className={styles.skillGroup} data-reveal>
                                <h4 className={styles.skillTitle}>{group.title}</h4>
                                <ul className={styles.skillList}>
                                    {group.items.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Reveal>
    );
}
