import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    // Pins the project root (a stray lockfile in a parent folder would otherwise confuse Turbopack).
    turbopack: { root: path.join(__dirname) },
    images: {
        formats: ["image/avif", "image/webp"],
        // Resized images stay cached for 30 days (Next.js's default is 4 hours).
        minimumCacheTTL: 60 * 60 * 24 * 30,
    },
    experimental: {
        optimizePackageImports: ["@phosphor-icons/react"],
        // The stylesheets are small, so they go straight into the HTML instead of being
        // separate render-blocking requests.
        inlineCss: true,
    },
    // Files in public/ keep their names when replaced, so they get a week in the browser cache
    // (then a quiet background refresh), rather than a year that would serve a stale copy.
    async headers() {
        const week = "public, max-age=604800, stale-while-revalidate=86400";
        return [
            { source: "/images/:path*", headers: [{ key: "Cache-Control", value: week }] },
            { source: "/resume/:path*", headers: [{ key: "Cache-Control", value: week }] },
        ];
    },
};

export default nextConfig;
