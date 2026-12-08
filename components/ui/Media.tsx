import Image from "next/image";
import type { ImageAsset } from "@/data/content";

type MediaProps = {
    image: ImageAsset;
    sizes: string;
    priority?: boolean;
    className?: string;
};

/**
 * Wraps next/image. Real photos (JPG, PNG, WebP, AVIF) are resized and converted automatically.
 * The SVG placeholders are served as they are, because Next.js does not optimise SVG.
 */
export function Media({ image, sizes, priority = false, className }: MediaProps) {
    const isSvg = image.src.endsWith(".svg");
    return (
        <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes={sizes}
            priority={priority}
            unoptimized={isSvg}
            className={className}
        />
    );
}
