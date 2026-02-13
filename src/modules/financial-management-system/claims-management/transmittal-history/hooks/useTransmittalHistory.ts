"use client";

import * as React from "react";
import type { TransmittalHistoryRow } from "../types";
import { getTransmittalHistoryPaged } from "../providers/fetchProvider";

function isAbortError(e: any) {
    if (e?.name === "AbortError") return true;
    const msg = String(e?.message ?? e ?? "").toLowerCase();
    return msg.includes("aborted") || msg.includes("abort");
}

export function useTransmittalHistory(opts?: { page: number; limit: number }) {
    const [rows, setRows] = React.useState<TransmittalHistoryRow[]>([]);
    const [total, setTotal] = React.useState(0);

    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const [search, setSearch] = React.useState("");
    const [openId, setOpenId] = React.useState<number | null>(null);

    const page = Math.max(1, Number(opts?.page ?? 1));
    const limit = Math.min(100, Math.max(10, Number(opts?.limit ?? 20)));

    React.useEffect(() => {
        const ac = new AbortController();

        setLoading(true);
        setError(null);

        getTransmittalHistoryPaged(
            {
                q: search.trim(),
                page,
                limit,
            },
            ac.signal
        )
            .then((r) => {
                if (ac.signal.aborted) return;
                setRows(r.rows);
                setTotal(r.total);
            })
            .catch((e) => {
                if (ac.signal.aborted || isAbortError(e)) return;
                setError(String(e?.message ?? e));
            })
            .finally(() => {
                if (!ac.signal.aborted) setLoading(false);
            });

        return () => ac.abort();
    }, [search, page, limit]);

    return {
        loading,
        rows,      // ✅ rows = current page only
        total,     // ✅ total from backend (meta.filter_count)
        error,

        search,
        setSearch,

        openId,
        setOpenId,
    };
}
