import { ImageResponse } from "next/og";
import { content } from "@/data/content";

const { site, hero } = content;
import { plain } from "@/components/ui/Rich";

export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview image, generated at build time from content.ts. */
export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "64px",
                    background: "#171717",
                    color: "#e9e8e3",
                    fontFamily: "sans-serif",
                }}
            >
                <div style={{ fontSize: 30, display: "flex" }}>{site.name}, web developer</div>
                <div style={{ fontSize: 76, lineHeight: 1.02, letterSpacing: -2, fontWeight: 700, display: "flex" }}>
                    {plain(hero.headline)}
                </div>
                <div style={{ fontSize: 28, color: "#5585ff", display: "flex" }}>Bring me a problem.</div>
            </div>
        ),
        size,
    );
}
