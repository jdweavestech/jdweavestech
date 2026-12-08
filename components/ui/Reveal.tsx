"use client";

import { useRef, type ElementType, type ReactNode, type ComponentPropsWithoutRef } from "react";
import { gsap, useGSAP, MQ, EASE } from "@/lib/gsap";

type RevealProps<T extends ElementType> = {
    as?: T;
    children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children">;

/**
 * Staggers every descendant marked with data-reveal into view, once, as the block enters.
 * Content is visible without JavaScript and with reduced motion; useGSAP reverts everything
 * (tweens and ScrollTriggers) when the component unmounts.
 */
export function Reveal<T extends ElementType = "div">({ as, children, ...rest }: RevealProps<T>) {
    const Tag = (as ?? "div") as ElementType;
    const scope = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            const mm = gsap.matchMedia();
            mm.add(MQ.motion, () => {
                const groups = gsap.utils.toArray<HTMLElement>("[data-reveal-group]", scope.current);
                const targets = groups.length ? groups : [scope.current as HTMLElement];
                targets.forEach((group) => {
                    const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", group);
                    if (!items.length) return;
                    gsap.from(items, {
                        y: 28,
                        opacity: 0,
                        duration: 0.8,
                        ease: EASE,
                        stagger: 0.08,
                        scrollTrigger: { trigger: group, start: "top 82%", once: true },
                    });
                });
            });
            return () => mm.revert();
        },
        { scope },
    );

    return (
        <Tag ref={scope} {...rest}>
            {children}
        </Tag>
    );
}
