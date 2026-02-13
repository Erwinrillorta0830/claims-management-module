// src/modules/financial-management-system/claims-management/generate-transmittals/providers/transmittalApi.ts
import type { CCMRow, CreateTransmittalResult, PickItem } from "../utils/types";

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    const res = await fetch(url, { method: "GET", cache: "no-store", signal });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as T;
}

async function postJson<T>(url: string, body: any): Promise<T> {
    const res = await fetch(url, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as T;
}

export async function searchSuppliers(
    q: string,
    signal?: AbortSignal
): Promise<PickItem[]> {
    const url = `/api/claims/generate-transmitter/suppliers-search?q=${encodeURIComponent(q)}`;
    const json = await getJson<{ data: any[] }>(url, signal);

    return (json.data ?? []).map((s: any) => {
        const label = s.supplier_shortcut
            ? `${s.supplier_name} (${s.supplier_shortcut})`
            : String(s.supplier_name ?? "");
        return { id: Number(s.id), label };
    });
}

function safeName(v: any) {
    return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
}

export async function searchSupplierRepresentatives(
    supplierId: number,
    q: string,
    signal?: AbortSignal
): Promise<PickItem[]> {
    const term = String(q ?? "").trim();

    const base =
        `/api/claims/generate-transmitter/supplier-representatives` +
        `?supplier_id=${encodeURIComponent(String(supplierId))}`;

    // attach q only when typed
    const url = term.length > 0 ? `${base}&q=${encodeURIComponent(term)}` : base;

    const json = await getJson<{ data: any[] }>(url, signal);

    return (json.data ?? []).map((r: any) => {
        const first = safeName(r.first_name);
        const last = safeName(r.last_name);
        const label = `${first} ${last}`.trim() || `Rep #${Number(r.id)}`;
        return { id: Number(r.id), label };
    });
}

export async function fetchAvailableCCMsBySupplier(
    supplierId: number,
    signal?: AbortSignal
) {
    const url = `/api/claims/generate-transmitter/ccm-available?supplier_id=${encodeURIComponent(
        String(supplierId)
    )}`;
    const json = await getJson<{ data: CCMRow[] }>(url, signal);
    return json.data ?? [];
}

export async function createTransmittal(payload: {
    supplier_id: number;
    supplier_representative_id: number;
    customer_memo_ids: number[];
}) {
    const json = await postJson<{ data: CreateTransmittalResult }>(
        "/api/claims/generate-transmitter/transmittals",
        payload
    );
    return json.data;
}
