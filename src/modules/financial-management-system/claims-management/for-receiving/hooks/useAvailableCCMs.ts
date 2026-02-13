"use client";

import * as React from "react";
import type { CCMRow } from "../utils/types";
import { fetchAvailableCCMs } from "../providers/receivingApi";

type Args = {
    open: boolean;
    supplierId: number | null;
    q: string;
    excludeIds: number[];
};

export function useAvailableCCMs({ open, supplierId, q, excludeIds }: Args) {
    const [rows, setRows] = React.useState<CCMRow[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string>("");

    // debounce search so it doesn't hammer API per keystroke
    const [dq, setDq] = React.useState(q);
    React.useEffect(() => {
        const t = window.setTimeout(() => setDq(q), 250);
        return () => window.clearTimeout(t);
    }, [q]);

    const reload = React.useCallback(() => {
        if (!open || !supplierId) return () => {};

        const ac = new AbortController();

        (async () => {
            try {
                setLoading(true);
                setError("");

                const data = await fetchAvailableCCMs({
                    supplierId,
                    q: dq,
                    excludeIds,
                    // NOTE: provider currently doesn't accept signal; if you want full abort support,
                    // I can patch receivingApi.fetchAvailableCCMs to accept signal and pass it here.
                });

                if (!ac.signal.aborted) setRows(data);
            } catch (e: any) {
                if (!ac.signal.aborted) {
                    setError(String(e?.message ?? e));
                    setRows([]);
                }
            } finally {
                if (!ac.signal.aborted) setLoading(false);
            }
        })();

        return () => ac.abort();
    }, [open, supplierId, dq, excludeIds]);

    React.useEffect(() => reload(), [reload]);

    return { rows, loading, error, reload: () => reload() };
}
