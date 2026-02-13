import type { ActionPayload, CreatePCRPayload, ListQuery, PriceChangeRequestRow, ListMeta } from "../types";

/** Existing consolidated lookups route */
const LOOKUPS_ENDPOINT = "/api/product-pricing/lookups";

/** Existing products route (DO NOT CHANGE route.ts; we only consume it) */
const PRODUCT_SEARCH_ENDPOINT = "/api/product-pricing/products";

async function http<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
    const res = await fetch(input, { cache: "no-store", ...init });
    const text = await res.text().catch(() => "");
    if (!res.ok) {
        try {
            const j = JSON.parse(text);
            throw new Error(j?.error ?? j?.details ?? j?.message ?? "Request failed");
        } catch {
            throw new Error(text || "Request failed");
        }
    }
    return (text ? (JSON.parse(text) as T) : ({} as T));
}

export async function listRequests(query: ListQuery) {
    const sp = new URLSearchParams();
    if (query.status) sp.set("status", query.status);
    if (query.q) sp.set("q", query.q);
    if (query.product_id) sp.set("product_id", String(query.product_id));
    if (query.price_type_id) sp.set("price_type_id", String(query.price_type_id));
    if (query.requested_by) sp.set("requested_by", String(query.requested_by));
    sp.set("page", String(query.page ?? 1));
    sp.set("page_size", String(query.page_size ?? 50));

    return http<{ data: PriceChangeRequestRow[]; meta: ListMeta | null }>(
        `/api/product-pricing/price-change-requests?${sp.toString()}`,
    );
}

export async function createRequest(payload: CreatePCRPayload) {
    return http<{ data: PriceChangeRequestRow }>(`/api/product-pricing/price-change-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
}

export async function actionRequest(payload: ActionPayload) {
    return http<{ data: PriceChangeRequestRow }>(`/api/product-pricing/price-change-requests/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
}

/** Lookups */
export type CategoryOption = { category_id: number; category_name: string };
export type BrandOption = { brand_id: number; brand_name: string };
export type UnitOption = { unit_id: number; unit_name?: string | null; unit_shortcut?: string | null; order?: number | null };
export type SupplierOption = { id: number; supplier_name: string; supplier_shortcut?: string | null; isActive?: any };

export type LookupsResponse = {
    categories: CategoryOption[];
    brands: BrandOption[];
    units: UnitOption[];
    suppliers: SupplierOption[];
};

export async function getLookups(params?: {
    supplier_scope?: "ALL" | "LINKED_ONLY";
    supplier_ids?: string; // csv
    category_id?: number | null;
    brand_id?: number | null;
}) {
    const sp = new URLSearchParams();
    if (params?.supplier_scope) sp.set("supplier_scope", params.supplier_scope);
    if (params?.supplier_ids) sp.set("supplier_ids", params.supplier_ids);
    if (params?.category_id) sp.set("category_id", String(params.category_id));
    if (params?.brand_id) sp.set("brand_id", String(params.brand_id));

    const url = sp.toString() ? `${LOOKUPS_ENDPOINT}?${sp.toString()}` : LOOKUPS_ENDPOINT;

    // { data: { categories, brands, units, suppliers } }
    const res = await http<{ data: LookupsResponse }>(url);
    const d = res?.data ?? ({} as LookupsResponse);

    return {
        categories: Array.isArray(d.categories) ? d.categories : [],
        brands: Array.isArray(d.brands) ? d.brands : [],
        units: Array.isArray(d.units) ? d.units : [],
        suppliers: Array.isArray(d.suppliers) ? d.suppliers : [],
    };
}

/** Products */
export type ProductSearchRow = {
    product_id: number;
    product_name: string;
    unit_of_measurement?: number | null;

    // pricing fields from your route.ts
    price_per_unit?: number | null;
    priceA?: number | null;
    priceB?: number | null;
    priceC?: number | null;
    priceD?: number | null;
    priceE?: number | null;
};

export async function searchProducts(params: {
    q: string;
    limit?: number;
    category_id?: number | null;
    brand_id?: number | null;

    // ✅ support linked-only filtering
    supplier_scope?: "ALL" | "LINKED_ONLY";
    supplier_ids?: string; // csv
}) {
    const sp = new URLSearchParams();
    sp.set("q", params.q ?? "");
    sp.set("page", "1");
    sp.set("page_size", String(params.limit ?? 25));

    if (params.category_id) sp.set("category_id", String(params.category_id));
    if (params.brand_id) sp.set("brand_id", String(params.brand_id));

    if (params.supplier_scope) sp.set("supplier_scope", params.supplier_scope);
    if (params.supplier_ids) sp.set("supplier_ids", params.supplier_ids);

    const res = await fetch(`${PRODUCT_SEARCH_ENDPOINT}?${sp.toString()}`, { cache: "no-store" });
    const json = await res.json().catch(() => null);

    if (!res.ok) {
        const msg = json?.error ?? json?.details ?? json?.message ?? `Request failed (${res.status})`;
        throw new Error(msg);
    }

    const raw = json?.data ?? json;
    const list = Array.isArray(raw) ? raw : [];

    return list
        .map((r: any) => ({
            product_id: Number(r?.product_id ?? 0),
            product_name: String(r?.product_name ?? "—"),
            unit_of_measurement: r?.unit_of_measurement == null ? null : Number(r.unit_of_measurement),

            price_per_unit: r?.price_per_unit == null ? null : Number(r.price_per_unit),
            priceA: r?.priceA == null ? null : Number(r.priceA),
            priceB: r?.priceB == null ? null : Number(r.priceB),
            priceC: r?.priceC == null ? null : Number(r.priceC),
            priceD: r?.priceD == null ? null : Number(r.priceD),
            priceE: r?.priceE == null ? null : Number(r.priceE),
        }))
        .filter((r: ProductSearchRow) => Number.isFinite(r.product_id) && r.product_id > 0);
}
