import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import type { Content } from "@/data/content";
import { Media } from "@/components/ui/Media";
import { Reveal } from "@/components/ui/Reveal";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";
import styles from "./Projects.module.css";

/** The /projects page: every project as a card. Edit it in /admin under "Projects page". */
export function Projects({ c, prefix = "" }: { c: Content; prefix?: string }) {
    const { projects } = c;
    const items = projects.items;
    return (
        <Reveal as="section" id="top" className={`field-light ${styles.section}`} aria-labelledby="projects-heading">
            <Backdrop variant="columns" />
            <div className="container">
                <div className={styles.head} data-reveal-group>
                    <a className={styles.back} href={`${prefix}/#work`} data-reveal>
                        <ArrowLeft size={18} weight="bold" aria-hidden="true" />
                        {projects.backLabel}
                    </a>
                    <h1 id="projects-heading" className="heading-display" data-reveal>
                        <Rich text={projects.heading} variant="accent" />
                    </h1>
                    <p className={`lead soft ${styles.intro}`} data-reveal>
                        <Rich text={projects.intro} />
                    </p>
                </div>

                {items.length > 0 ? (
                    <ul className={styles.grid} data-reveal-group>
                        {items.map((item, i) => (
                            <li key={item.id} className={styles.card} data-reveal>
                                <div className={styles.image}>
                                    <Media image={item.image} sizes="(min-width: 1200px) 420px, (min-width: 768px) 50vw, 100vw" priority={i < 2} />
                                </div>
                                <div className={styles.body}>
                                    <p className={`small soft ${styles.kind}`}>
                                        {item.kind}
                                        {item.year ? <span className="tabular">{item.year}</span> : null}
                                    </p>
                                    <h2 className={styles.title}>{item.title}</h2>
                                    <p className={styles.description}>
                                        <Rich text={item.description} />
                                    </p>
                                    {item.stack.length > 0 ? (
                                        <ul className={styles.stack} aria-label="Built with">
                                            {item.stack.map((tool) => (
                                                <li key={tool}>{tool}</li>
                                            ))}
                                        </ul>
                                    ) : null}
                                    {item.links.length > 0 ? (
                                        <ul className={styles.links}>
                                            {item.links.map((link) => (
                                                <li key={link.href}>
                                                    <a href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
                                                        {link.label}
                                                        <span className="visually-hidden">: {item.title} {c.site.newTabLabel}</span>
                                                        <ArrowUpRight size={18} weight="bold" aria-hidden="true" />
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className={`soft ${styles.empty}`}>{projects.emptyText}</p>
                )}
            </div>
        </Reveal>
    );
}
