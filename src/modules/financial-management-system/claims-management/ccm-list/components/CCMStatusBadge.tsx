"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";

export function CCMStatusBadge({ status }: { status?: string | null }) {
    const s = (status ?? "").toUpperCase();

    // Keep it simple: mapped tones
    if (s === "APPLIED") return <Badge>APPLIED</Badge>;
    if (s === "POSTED") return <Badge variant="secondary">POSTED</Badge>;
    if (s === "PENDING") return <Badge variant="outline">PENDING</Badge>;
    if (!s) return <Badge variant="outline">—</Badge>;

    return <Badge variant="outline">{s}</Badge>;
}
