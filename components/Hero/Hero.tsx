"use client";

import { Fragment, useRef, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, CalendarCheck } from "@phosphor-icons/react";
import type { Content } from "@/data/content";
import { Button } from "@/components/ui/Button";
import { Media } from "@/components/ui/Media";
import { gsap, ScrollTrigger, useGSAP, MQ, EASE } from "@/lib/gsap";
import styles from "./Hero.module.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { Rich, segments } from "@/components/ui/Rich";

export function Hero({ c }: { c: Content }) {
    const { hero, site } = c;
    const scope = useRef<HTMLElement>(null);
    // Each word animates on its own; words inside ==markers== in content.ts turn blue.
    const words = segments(hero.headline).flatMap((seg) =>
        seg.text
            .split(" ")
            .filter(Boolean)
            .map((text) => ({ text, highlight: seg.highlight })),
    );

    useGSAP(
        () => {
            const mm = gsap.matchMedia();

            // Web fonts change heading heights. Once they have loaded, re-measure every scroll
            // trigger on the page so reveals and the pinned section start at the right place.
            let cancelled = false;
            document.fonts?.ready.then(() => {
                if (!cancelled) ScrollTrigger.refresh();
            });

            mm.add(MQ.motion, () => {
                // The headline and copy rise in with CSS from the very first paint (fast LCP, no
                // waiting for JavaScript). GSAP then reveals the portrait and the giant name,
                // after the preloader when it is showing.
                const html = document.documentElement;
                const waiting = html.classList.contains("has-preloader") && !html.classList.contains("preloader-exit");
                const tl = gsap.timeline({ defaults: { ease: EASE }, paused: true });
                tl.fromTo(
                    "[data-portrait]",
                    { clipPath: "inset(100% 0% 0% 0%)", autoAlpha: 1 },
                    { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "power4.inOut" },
                ).fromTo(
                    "[data-wordmark]",
                    { yPercent: 30, autoAlpha: 0 },
                    { yPercent: 0, autoAlpha: 1, duration: 1 },
                    "-=0.7",
                );

                // Start after the preloader begins to leave (its length depends on the connection).
                const start = () => gsap.delayedCall(waiting ? 0.3 : 0.35, () => tl.play());
                if (waiting) document.addEventListener("preloader:exit", start, { once: true });
                else start();

                // Signature move: the giant name settles as the first screen leaves.
                gsap.to("[data-wordmark-inner]", {
                    scale: 0.92,
                    ease: "none",
                    scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom top", scrub: true },
                });

                // The portrait drifts slightly slower than the page.
                gsap.to("[data-portrait-img]", {
                    yPercent: 8,
                    ease: "none",
                    scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom top", scrub: true },
                });

                return () => document.removeEventListener("preloader:exit", start);
            });

            mm.add(MQ.reduce, () => {
                gsap.set("[data-intro]", { autoAlpha: 1 });
            });

            return () => {
                cancelled = true;
                mm.revert();
            };
        },
        { scope },
    );

    return (
        <section id="top" ref={scope} className={`field-light ${styles.hero}`} aria-labelledby="hero-heading">
            <Backdrop variant="dots" />
            <div className={`container ${styles.inner}`}>
                <h1 id="hero-heading" className={`heading-display ${styles.headline}`}>
                    <span className={`${styles.kicker} ${styles.fade}`} style={{ "--d": "0ms" } as CSSProperties}>
                        {site.name} · {site.role}
                    </span>
                    {/* A space, so the H1 reads "…developer AI can…" to crawlers and screen readers. */}
                    {" "}
                    {words.map((word, i) => (
                        <Fragment key={`${word.text}-${i}`}>
                            <span
                                className={word.highlight ? `${styles.word} hl-accent` : styles.word}
                                style={{ "--i": i } as CSSProperties}
                            >
                                {word.text}
                            </span>
                            {i < words.length - 1 ? " " : null}
                        </Fragment>
                    ))}
                </h1>

                <div className={styles.copy}>
                    <p className={`lead ${styles.role} ${styles.fade}`} style={{ "--d": "420ms" } as CSSProperties}>
                        <Rich text={hero.roleLine} />
                    </p>
                    <p className={`small ${styles.status} ${styles.fade}`} style={{ "--d": "500ms" } as CSSProperties}>
                        <CalendarCheck size={20} weight="bold" aria-hidden="true" />
                        <span>{hero.status}</span>
                    </p>
                    <div className={`${styles.buttons} ${styles.fade}`} style={{ "--d": "580ms" } as CSSProperties}>
                        <Button href={hero.primary.href} iconDirection="down" icon={<ArrowDown weight="bold" />}>
                            {hero.primary.label}
                        </Button>
                        <Button href={hero.secondary.href} variant="secondary" icon={<ArrowRight weight="bold" />}>
                            {hero.secondary.label}
                        </Button>
                    </div>
                </div>

                <figure className={styles.portrait} data-portrait data-intro>
                    <div className={styles.portraitImg} data-portrait-img>
                        <Media image={hero.portrait} sizes="(min-width: 1200px) 300px, 240px" priority />
                    </div>
                </figure>
            </div>

            <div className={`container ${styles.wordmarkWrap}`} data-wordmark data-intro aria-hidden="true">
                <div className={styles.wordmarkInner} data-wordmark-inner>
                    <svg className={styles.wordmark} viewBox="0 0 1000 220" preserveAspectRatio="xMinYMax meet" focusable="false">
                        <text x="0" y="178" textLength="1000" lengthAdjust="spacing">
                            {site.wordmark}
                        </text>
                    </svg>
                </div>
            </div>
        </section>
    );
}
