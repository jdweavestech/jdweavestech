import type { Content } from "@/data/content";
import { ContactButton } from "@/components/ui/ContactButton";
import { Reveal } from "@/components/ui/Reveal";
import styles from "./Together.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich } from "@/components/ui/Rich";

/** Offers set like a menu. No prices: visitors are invited to send a message for a quote. */
export function Together({ c }: { c: Content }) {
    const { together } = c;
    return (
        <Reveal as="section" id="together" className={`field-light section ${styles.section}`} aria-labelledby="together-heading">
            <Backdrop variant="dots" />
            <div className={`container ${styles.grid}`}>
                <div className={styles.head} data-reveal-group>
                    <h2 id="together-heading" className="heading-section" data-reveal>
                        <Rich text={together.heading} variant="accent" />
                    </h2>
                    <p className="lead soft" data-reveal>
                        {together.intro}
                    </p>
                    <p className={styles.note} data-reveal>
                        <Rich text={together.pricingNote} />
                    </p>
                </div>

                <div className={styles.groups}>
                    {together.groups.map((group) => (
                        <div key={group.id} className={styles.group} data-reveal-group>
                            <h3 className={styles.groupTitle} data-reveal>
                                {group.title}
                            </h3>
                            <p className={`soft ${styles.groupIntro}`} data-reveal>
                                {group.intro}
                            </p>
                            <ul className={styles.offers}>
                                {group.offers.map((offer) => (
                                    <li key={offer.name} className={styles.offer} data-reveal>
                                        <div className={styles.offerLine}>
                                            <span className={styles.offerName}>{offer.name}</span>
                                            <span className={styles.offerDetail}>{offer.detail}</span>
                                        </div>
                                        <p className={`soft ${styles.offerText}`}>{offer.description}</p>
                                    </li>
                                ))}
                            </ul>
                            <div className={styles.action} data-reveal>
                                <ContactButton audience={group.action.audience} label={group.action.label} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </Reveal>
    );
}
