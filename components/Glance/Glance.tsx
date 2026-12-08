import { DownloadSimple, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import type { Content } from "@/data/content";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import styles from "./Glance.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

/** Recruiter-first summary: a spec sheet that can be read in ten seconds. */
export function Glance({ c }: { c: Content }) {
    const { glance, site } = c;
    return (
        <Reveal as="section" id="glance" className={`field-dark section ${styles.glance}`} aria-labelledby="glance-heading">
            <Backdrop variant="columns" />
            <div className={`container ${styles.grid}`} data-reveal-group>
                <div className={styles.intro}>
                    <h2 id="glance-heading" className="heading-section" data-reveal>
                        {glance.heading}
                    </h2>
                    <p className="lead" data-reveal>
                        <Rich text={glance.intro} />
                    </p>
                    <div className={styles.actions} data-reveal>
                        <Button href={site.resume.href} download iconDirection="down" icon={<DownloadSimple weight="bold" />}>
                            {site.resume.downloadLabel}
                        </Button>
                        <a className={styles.mail} href={`mailto:${site.email}`}>
                            <EnvelopeSimple size={20} aria-hidden="true" />
                            <span>
                                {glance.contactLabel}: {site.email}
                            </span>
                        </a>
                        <p className="small soft">{site.resume.fileNote}</p>
                    </div>
                </div>

                <div className={`field-paper ${styles.sheet}`} data-reveal>
                    <dl className={styles.list}>
                        {glance.rows.map((row) => (
                            <div key={row.label} className={styles.row}>
                                <dt className={styles.label}>{row.label}</dt>
                                <dd className={styles.value}>{row.value}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </Reveal>
    );
}
