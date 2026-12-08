import { Fragment } from "react";

/**
 * Highlighted text from content.ts.
 *
 * Wrap words in double equals signs to highlight them: "Pick ==your problem==".
 * - variant "accent" (headings): the words turn blue.
 * - variant "marker" (body text): a blue marker stroke draws in under the words when they
 *   scroll into view (see HighlightObserver and globals.css).
 */

const MARK = /==(.+?)==/g;

export type Segment = { text: string; highlight: boolean };

/** Splits a string into plain and highlighted segments. */
export function segments(text: string): Segment[] {
    const out: Segment[] = [];
    let last = 0;
    for (const match of text.matchAll(MARK)) {
        const index = match.index ?? 0;
        if (index > last) out.push({ text: text.slice(last, index), highlight: false });
        out.push({ text: match[1], highlight: true });
        last = index + match[0].length;
    }
    if (last < text.length) out.push({ text: text.slice(last), highlight: false });
    return out;
}

/** The text without highlight markers, for metadata, alt text and aria labels. */
export function plain(text: string): string {
    return text.replace(MARK, "$1");
}

type Props = {
    text: string;
    variant?: "accent" | "marker";
};

export function Rich({ text, variant = "marker" }: Props) {
    return (
        <>
            {segments(text).map((segment, i) =>
                segment.highlight ? (
                    <mark key={i} className={variant === "accent" ? "hl-accent" : "hl-marker"}>
                        {segment.text}
                    </mark>
                ) : (
                    <Fragment key={i}>{segment.text}</Fragment>
                ),
            )}
        </>
    );
}
