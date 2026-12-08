import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    // Pins the project root (a stray lockfile in a parent folder would otherwise confuse Turbopack).
    turbopack: { root: path.join(__dirname) },
    images: {
        formats: ["image/avif", "image/webp"],
    },
    experimental: {
        optimizePackageImports: ["@phosphor-icons/react"],
    },
};

export default nextConfig;
