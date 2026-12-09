import type { Metadata, Viewport } from "next";
import { Big_Shoulders, IBM_Plex_Sans } from "next/font/google";
import { site } from "@/data/content";
import { Cursor } from "@/components/ui/Cursor";
import "./globals.css";

const PRE_PAINT_SCRIPT = `(function () {
    var d = document.documentElement;
    d.classList.add("js");
    // The page's language comes from its address (/es, /de, /fr, /ja), English otherwise.
    var seg = location.pathname.split("/")[1];
    if (/^(es|de|fr|ja)$/.test(seg)) d.lang = seg;
    try {
        var c = navigator.connection || {};
        var slowOrSaving = c.saveData || /(^|-)2g$/.test(c.effectiveType || "");
        // Only a plain visit to a home page (/ or /es and so on) gets the intro. Other pages
        // (projects, the editor) and links to a section such as /#work skip it.
        var parts = location.pathname.split("/").filter(Boolean);
        var isHome = parts.length === 0 || (parts.length === 1 && /^(es|de|fr|ja)$/.test(parts[0]));
        var notHome = !isHome || location.hash !== "";
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || slowOrSaving || notHome) {
            d.classList.add("no-preloader");
            return;
        }
        d.classList.add("has-preloader");
        var start = performance.now();
        var MIN = 1150;
        var MAX = 2600;
        var done = false;
        function exit() {
            if (done) return;
            done = true;
            d.classList.add("preloader-exit");
            document.dispatchEvent(new Event("preloader:exit"));
        }
        function onLoad() {
            setTimeout(exit, Math.max(0, MIN - (performance.now() - start)));
        }
        if (document.readyState === "complete") onLoad();
        else window.addEventListener("load", onLoad);
        setTimeout(exit, MAX);
    } catch (e) {
        d.classList.add("no-preloader");
    }
})();`;

// Display: Big Shoulders, a condensed industrial grotesque. One static weight keeps the file small.
const bigShoulders = Big_Shoulders({
    subsets: ["latin"],
    weight: ["800"],
    variable: "--font-big-shoulders",
    display: "swap",
    // Google has no metric overrides for this face, so next/font can't make a matching fallback.
    // "Big Shoulders Fallback" (globals.css) is bold Arial scaled to the same width, so headings
    // wrap the same before and after the font loads and nothing below them shifts.
    adjustFontFallback: false,
    fallback: ["Big Shoulders Fallback", "Arial Narrow", "Arial", "sans-serif"],
});

// Text: IBM Plex Sans, a technical but warm text face. Two static weights.
const plex = IBM_Plex_Sans({
    subsets: ["latin"],
    weight: ["400", "600"],
    variable: "--font-plex",
    display: "swap",
});

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    // Each page sets its own title, description and language links (see lib/i18n.ts).
    title: site.title,
    description: site.description,
    robots: { index: true, follow: true },
};

export const viewport: Viewport = {
    themeColor: "#e9e8e3",
    width: "device-width",
    initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${bigShoulders.variable} ${plex.variable}`} suppressHydrationWarning>
            <head>
                {/*
                 * Runs before first paint: marks that JavaScript runs, and decides whether the
                 * preloader shows and when it leaves: it waits for the page to load (at least 1.15 s,
                 * at most 2.6 s), so fast connections get a short intro. Skipped for reduced motion,
                 * Save-Data and 2G.
                 */}
                <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
            </head>
            <body>
                {children}
                <Cursor />
            </body>
        </html>
    );
}
