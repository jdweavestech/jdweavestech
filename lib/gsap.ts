"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

// Register once, on the client only.
if (typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/** Shared media queries for gsap.matchMedia(). */
export const MQ = {
    motion: "(prefers-reduced-motion: no-preference)",
    reduce: "(prefers-reduced-motion: reduce)",
    desktop: "(min-width: 1024px)",
} as const;

export const EASE = "power3.out";

export { gsap, ScrollTrigger, useGSAP };
