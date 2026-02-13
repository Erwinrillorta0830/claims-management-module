// src/modules/claims-management/transmittal-history/providers/fetchProvider.ts
import type { TransmittalHistoryRow } from "../types";

type ApiHistoryResponse = {
    data: any[];
    meta?: any;
    total?: number;
    page?: number;
    limit?: number;
};

export type TransmittalHistoryPagedResult = {
    rows: TransmittalHistoryRow[];
    total: number;
};

function safeNumber(v: unknown, fallback = 0) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function mapApiToRow(t: any): TransmittalHistoryRow {
    const details = Array.isArray(t?.details)
        ? t.details.map((d: any) => ({
            id: d?.id,
            customer_memo_id: d?.customer_memo_id,
            memo_number: d?.memo_number ?? "—",
            reason: d?.reason ?? null,
            amount: safeNumber(d?.amount ?? 0),
            received_at: d?.received_at ?? null,
            remarks: d?.remarks ?? null,
        }))
        : [];

    const computedTotal =
        details.length > 0
            ? details.reduce((sum: number, x: any) => sum + safeNumber(x.amount), 0)
            : safeNumber(t?.total_amount);

    const status =
        String(t?.status ?? t?.transmittal_status ?? t?.claims_transmittal_status ?? "")
            .trim() || "—";

    return {
        id: t?.id,
        transmittal_no: t?.transmittal_no,
        supplier_id: t?.supplier_id,
        supplier_name: t?.supplier_name ?? `Supplier #${t?.supplier_id ?? "—"}`,
        supplier_representative_id: t?.supplier_representative_id,
        representative_name:
            t?.representative_name ?? `Representative #${t?.supplier_representative_id ?? "—"}`,
        created_at: t?.created_at,
        status, // ✅ IMPORTANT
        total_amount: computedTotal,
        ccm_count: typeof t?.ccm_count === "number" ? t.ccm_count : details.length,
        details,
    };
}

/**
 * Uses your BFF route:
 * GET /api/claims/transmittal-history?q=&status=&date_from=&date_to=&page=&limit=
 *
 * NOTE: If your actual route is /api/fm/claims/transmittal-history,
 * change API_BASE below.
 */
const API_BASE = "/api/claims/transmittal-history";
// const API_BASE = "/api/fm/claims/transmittal-history";

async function fetchHistory(
    params?: {
        q?: string;
        status?: string;
        date_from?: string;
        date_to?: string;
        page?: number;
        limit?: number;
    },
    signal?: AbortSignal
): Promise<ApiHistoryResponse> {
    const sp = new URLSearchParams();

    if (params?.q) sp.set("q", params.q);
    if (params?.status) sp.set("status", params.status);
    if (params?.date_from) sp.set("date_from", params.date_from);
    if (params?.date_to) sp.set("date_to", params.date_to);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.limit) sp.set("limit", String(params.limit));

    const url = `${API_BASE}${sp.toString() ? `?${sp.toString()}` : ""}`;

    const res = await fetch(url, { method: "GET", cache: "no-store", signal });

    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Failed to load transmittal history (HTTP ${res.status}). ${text}`);
    }

    return (await res.json().catch(() => ({}))) as ApiHistoryResponse;
}

/**
 * ✅ NEW: Backend pagination result with total
 */
export async function getTransmittalHistoryPaged(
    params?: {
        q?: string;
        status?: string;
        date_from?: string;
        date_to?: string;
        page?: number;
        limit?: number;
    },
    signal?: AbortSignal
): Promise<TransmittalHistoryPagedResult> {
    const json = await fetchHistory(params, signal);

    const rawRows = Array.isArray(json?.data) ? json.data : [];
    const rows = rawRows.map(mapApiToRow);

    // Prefer explicit "total" if your API returns it, else use Directus meta.filter_count
    const total = safeNumber(json?.total, safeNumber(json?.meta?.filter_count, 0));

    return { rows, total };
}

/**
 * ✅ Backward-compatible: old signature (returns rows only)
 */
export async function getTransmittalHistory(
    params?: {
        q?: string;
        status?: string;
        date_from?: string;
        date_to?: string;
        page?: number;
        limit?: number;
    },
    signal?: AbortSignal
): Promise<TransmittalHistoryRow[]> {
    const r = await getTransmittalHistoryPaged(params, signal);
    return r.rows;
}
