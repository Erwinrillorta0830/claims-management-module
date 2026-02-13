"use client";

import * as React from "react";
import type { TransmittalRow } from "../utils/types";
import { fetchForReceivingTransmittals } from "../providers/receivingApi";

function isAbortError(e: any) {
    // Native fetch abort
    if (e?.name === "AbortError") return true;

    // Some wrappers throw generic Error with abort wording
    const msg = String(e?.message ?? e ?? "").toLowerCase();
    return msg.includes("aborted") || msg.includes("abort") || msg.includes("signal is aborted");
}

export function useTransmittals(filters: { q: string; supplierId: number | null }) {
    const [rows, setRows] = React.useState<TransmittalRow[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [tick, setTick] = React.useState(0);

    const reload = React.useCallback(() => setTick((x) => x + 1), []);

    React.useEffect(() => {
        const ac = new AbortController();
        setLoading(true);
        setError(null);

        fetchForReceivingTransmittals(
            { q: filters.q.trim(), supplier_id: filters.supplierId },
            ac.signal
        )
            .then((data) => {
                if (ac.signal.aborted) return;
                setRows(data);
            })
            .catch((e) => {
                // ✅ Ignore aborts (normal during navigation/rerender)
                if (ac.signal.aborted || isAbortError(e)) return;
                setError(String(e?.message ?? e));
            })
            .finally(() => {
                if (!ac.signal.aborted) setLoading(false);
            });

        return () => ac.abort();
    }, [filters.q, filters.supplierId, tick]);

    return { rows, loading, error, reload };
}
