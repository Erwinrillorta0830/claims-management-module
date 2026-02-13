// src/modules/supply-chain-management/product-pricing-management/product-pricing/providers/pricingApi.ts
import type { Brand, Category, PriceRow, PriceType, ProductRow, Unit, UpsertLine } from "../types";
import { http } from "./fetchProvider";

export async function getPriceTypes() {
    return http<{ data: PriceType[] }>("/api/product-pricing/price-types");
}

export async function getLookups(params?: {
    supplier_ids?: string; // comma-separated
    supplier_scope?: "ALL" | "LINKED_ONLY";
}) {
    const sp = new URLSearchParams();
    if (params?.supplier_ids) sp.set("supplier_ids", String(params.supplier_ids));
    if (params?.supplier_scope) sp.set("supplier_scope", String(params.supplier_scope));

    const qs = sp.toString();
    return http<{ data: { categories: Category[]; brands: Brand[]; units: Unit[]; suppliers?: any[] } }>(
        `/api/product-pricing/lookups${qs ? `?${qs}` : ""}`,
    );
}

export async function getProducts(params: {
    q?: string;
    category_id?: string;
    category_ids?: string; // ✅ multi
    brand_id?: string;
    brand_ids?: string; // ✅ multi
    unit_id?: string;
    unit_ids?: string; // ✅ multi
    supplier_id?: string;
    supplier_ids?: string; // ✅ multi
    supplier_scope?: "ALL" | "LINKED_ONLY"; // ✅ new
    active_only?: "0" | "1";
    missing_tier?: "0" | "1";
    page?: string;
    page_size?: string;
}) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v === undefined || v === null) continue;
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null") continue;
        sp.set(k, s);
    }
    return http<{ data: ProductRow[]; meta: any }>(`/api/product-pricing/products?${sp.toString()}`);
}

export async function getPrintProducts(params: {
    q?: string;
    category_id?: string;
    category_ids?: string;
    brand_id?: string;
    brand_ids?: string;
    unit_id?: string;
    unit_ids?: string;
    supplier_id?: string;
    supplier_ids?: string;
    supplier_scope?: "ALL" | "LINKED_ONLY";
    active_only?: "0" | "1";
    missing_tier?: "0" | "1";
}) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v === undefined || v === null) continue;
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null") continue;
        sp.set(k, s);
    }
    return http<{ data: ProductRow[] }>(`/api/product-pricing/print/products?${sp.toString()}`);
}

// ✅ THIS IS THE ONE YOUR hook expects
export async function getPricesForProducts(productIds: number[]) {
    const sp = new URLSearchParams({ product_ids: productIds.join(",") });
    return http<{ data: PriceRow[] }>(`/api/product-pricing/prices?${sp.toString()}`);
}

/**
 * NOTE: keep this for admin-only direct updates if needed.
 */
export async function upsertPrices(lines: UpsertLine[]) {
    return http<{ ok: boolean; affected: number }>(`/api/product-pricing/prices-upsert`, {
        method: "POST",
        body: JSON.stringify({ lines }),
    });
}

/**
 * Request-driven saving: submit PENDING price change requests in bulk
 */
export async function createPriceChangeRequests(items: {
    product_id: number;
    price_type_id: number;
    proposed_price: number;
}[]) {
    return http<{
        created: number;
        skipped_duplicates?: number;
        skipped_existing_pending?: number;
    }>(`/api/product-pricing/price-change-requests/bulk`, {
        method: "POST",
        body: JSON.stringify({ items }),
    });
}
