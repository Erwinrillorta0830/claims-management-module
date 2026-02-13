// src/modules/financial-management-system/claims-management/ccm-list/hooks/useCCMList.ts
"use client";

import * as React from "react";
import type { CCMListQuery, CCMRow } from "../utils/types";
import { fetchCCMList } from "../providers/ccmService";

type State = {
    rows: CCMRow[];
    total: number;
    loading: boolean;
    error: string | null;
};

function safeNumber(v: unknown, fallback = 0) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function safeStr(v: unknown) {
    const s =
        typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
    return s;
}

function normalizeRow(r: any): CCMRow {
    // Keep memo_number empty if missing so UI/dialog fallback works (#id)
    const memo = safeStr(r?.memo_number);

    // Keep status null if missing so dialog badge stays hidden when empty
    const statusRaw = safeStr(r?.status);
    const status: string | null = statusRaw ? statusRaw : null;

    const supplierId =
        typeof r?.supplier_id === "number"
            ? r.supplier_id
            : r?.supplier_id != null && !Number.isNaN(Number(r.supplier_id))
                ? Number(r.supplier_id)
                : null;

    const customerId =
        typeof r?.customer_id === "number"
            ? r.customer_id
            : r?.customer_id != null && !Number.isNaN(Number(r.customer_id))
                ? Number(r.customer_id)
                : null;

    return {
        ...r,
        memo_number: memo, // "" allowed
        status, // null allowed

        // normalize numeric money fields (still compatible with type: number|string|null)
        amount: safeNumber(r?.amount ?? 0),
        applied_amount: safeNumber(r?.applied_amount ?? 0),

        supplier_id: supplierId,
        supplier_name:
            r?.supplier_name ?? (supplierId ? `Supplier #${supplierId}` : null),

        customer_id: customerId,
        customer_name:
            r?.customer_name ?? (customerId ? `Customer #${customerId}` : null),
    } as CCMRow;
}

export function useCCMList(query: CCMListQuery) {
    const [state, setState] = React.useState<State>({
        rows: [],
        total: 0,
        loading: true,
        error: null,
    });

    const abortRef = React.useRef<AbortController | null>(null);

    // Deterministic paging (same backend pagination concept)
    const normalizedQuery = React.useMemo<CCMListQuery>(() => {
        const page = Math.max(1, Number(query.page ?? 1));
        const pageSize = Math.min(100, Math.max(5, Number(query.pageSize ?? 20)));
        return { ...query, page, pageSize };
    }, [
        query.q,
        query.status,
        query.supplier_id,
        query.customer_id,
        query.pending,
        query.claimed,
        query.page,
        query.pageSize,
    ]);

    const runFetch = React.useCallback(async () => {
        abortRef.current?.abort();
        const ac = new AbortController();
        abortRef.current = ac;

        setState((s) => ({ ...s, loading: true, error: null }));

        try {
            const res = await fetchCCMList(normalizedQuery, ac.signal);

            const total =
                safeNumber(res?.meta?.filter_count ?? res?.meta?.total_count ?? 0) || 0;

            const rowsRaw = Array.isArray(res?.data) ? res.data : [];
            const rows = rowsRaw.map(normalizeRow);

            if (ac.signal.aborted) return;

            setState({
                rows,
                total,
                loading: false,
                error: null,
            });
        } catch (e: any) {
            if (ac.signal.aborted) return;

            setState((s) => ({
                ...s,
                loading: false,
                error: e?.message ? String(e.message) : "Unknown error",
            }));
        }
    }, [normalizedQuery]);

    React.useEffect(() => {
        runFetch();
        return () => abortRef.current?.abort();
    }, [runFetch]);

    // Expose reload() like your other modules
    return { ...state, reload: runFetch };
}
