"use client";

import { ArrowRight } from "@phosphor-icons/react";
import type { AudienceId } from "@/data/content";
import { requestContact } from "@/lib/events";
import { Button } from "./Button";

type Props = {
    audience: AudienceId;
    topic?: string;
    label: string;
    variant?: "primary" | "secondary";
};

/** Jumps to the contact form with the right audience already chosen. */
export function ContactButton({ audience, topic, label, variant = "primary" }: Props) {
    return (
        <Button variant={variant} icon={<ArrowRight weight="bold" />} onClick={() => requestContact({ audience, topic })}>
            {label}
        </Button>
    );
}
