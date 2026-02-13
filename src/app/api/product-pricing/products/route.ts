// src/app/api/product-pricing/products/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const PRODUCTS = "products";
const PRODUCT_PER_SUPPLIER = "product_per_supplier";
const SUPPLIERS = "suppliers";

function directusToken() {
    return process.env.DIRECTUS_STATIC_TOKEN || process.env.DIRECTUS_SERVICE_TOKEN || "";
}

function directusHeaders() {
    const token = directusToken();
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
}

async function fetchDirectusRaw(url: string, init?: RequestInit) {
    const res = await fetch(url, {
        cache: "no-store",
        ...init,
        headers: { ...(directusHeaders() as any), ...(init?.headers ?? {}) },
    });
    const text = await res.text().catch(() => "");
    return { ok: res.ok, status: res.status, text };
}

function decodeUserIdFromJwtCookie(req: NextRequest, cookieName = "vos_access_token") {
    const token = req.cookies.get(cookieName)?.value;
    if (!token) return null;

    const parts = token.split(".");
    if (parts.length < 2) return null;

    try {
        const payloadPart = parts[1];
        const pad = "=".repeat((4 - (payloadPart.length % 4)) % 4);
        const b64 = (payloadPart + pad).replace(/-/g, "+").replace(/_/g, "/");
        const jsonStr = Buffer.from(b64, "base64").toString("utf8");
        const payload = JSON.parse(jsonStr);

        const sub = payload?.sub;
        const userId = Number(sub);
        return Number.isFinite(userId) ? userId : null;
    } catch {
        return null;
    }
}

function toInt(v: string | null, fallback: number) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function norm(v: string | null) {
    const s = (v ?? "").trim();
    if (!s) return "";
    if (s === "undefined" || s === "null") return "";
    return s;
}

function splitCsv(v: string): string[] {
    return v
        .split(",")
        .map((x) => x.trim())
        .filter((x) => !!x && x !== "undefined" && x !== "null");
}

function uniqNums(arr: number[]) {
    return Array.from(new Set(arr.filter((n) => Number.isFinite(n) && n > 0)));
}

function chunk<T>(arr: T[], size: number) {
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
}

function pickId(v: any): number | null {
    if (v === null || v === undefined) return null;
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (typeof v === "string") {
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    }
    if (typeof v === "object") {
        const cands = [v.product_id, v.id, v?.data?.product_id, v?.data?.id];
        for (const c of cands) {
            const n = Number(c);
            if (Number.isFinite(n) && n > 0) return n;
        }
    }
    return null;
}

function normalizeProductRow(r: any) {
    if (!r || typeof r !== "object") return r;
    const pid = pickId((r as any).parent_id);
    return { ...r, parent_id: pid ?? null };
}

async function resolveSupplierId(input: string): Promise<string> {
    const asNum = Number(input);
    if (Number.isFinite(asNum) && asNum > 0) return String(asNum);

    const sp = new URLSearchParams();
    sp.set("limit", "5");
    sp.set("fields", "id,supplier_name,supplier_shortcut");
    sp.set("filter[_or][0][supplier_shortcut][_eq]", input);
    sp.set("filter[_or][1][supplier_name][_contains]", input);

    const url = `${DIRECTUS_URL}/items/${SUPPLIERS}?${sp.toString()}`;
    const { ok, status, text } = await fetchDirectusRaw(url);

    if (!ok) {
        throw new Error(
            JSON.stringify({
                message: "Directus request failed (suppliers resolve)",
                status,
                url,
                body: text,
            }),
        );
    }

    const json = JSON.parse(text) as { data?: any[] };
    const first = (json.data ?? [])[0];
    const id = pickId(first?.id);
    if (!id) return "";
    return String(id);
}

async function fetchSupplierProductIds(supplierIdRaw: string) {
    const supplierId = await resolveSupplierId(supplierIdRaw);
    if (!supplierId) return [];

    const sp = new URLSearchParams();
    sp.set("limit", "-1");
    sp.set("fields", "product_id,product_id.product_id");
    sp.set("filter[supplier_id][_eq]", supplierId);

    const url = `${DIRECTUS_URL}/items/${PRODUCT_PER_SUPPLIER}?${sp.toString()}`;
    const { ok, status, text } = await fetchDirectusRaw(url);

    if (!ok) {
        throw new Error(
            JSON.stringify({
                message: "Directus request failed (product_per_supplier)",
                status,
                url,
                body: text,
            }),
        );
    }

    const json = JSON.parse(text) as { data?: any[] };

    const ids = (json.data ?? [])
        .map((r) => {
            const direct = pickId(r?.product_id);
            if (direct) return direct;

            const nested = pickId(r?.product_id?.product_id);
            return nested ?? null;
        })
        .filter((n): n is number => Number.isFinite(n as any) && (n as any) > 0);

    return uniqNums(ids);
}

function applyCommonFilters(args: {
    params: URLSearchParams;
    q: string;
    categoryIds: string[];
    brandIds: string[];
    unitIds: string[];
    activeOnly: boolean;
    missingTier: boolean;
    productIdsIn?: number[];
}) {
    const { params, q, categoryIds, brandIds, unitIds, activeOnly, missingTier, productIdsIn } = args;

    let andIdx = 0;
    const addAnd = (suffix: string, value: string) => {
        params.set(`filter[_and][${andIdx}]${suffix}`, value);
        andIdx += 1;
    };

    if (activeOnly) addAnd("[isActive][_eq]", "1");

    if (categoryIds.length > 0) addAnd("[product_category][_in]", categoryIds.join(","));
    if (brandIds.length > 0) addAnd("[product_brand][_in]", brandIds.join(","));
    if (unitIds.length > 0) addAnd("[unit_of_measurement][_in]", unitIds.join(","));

    if (q) {
        addAnd("[_or][0][product_name][_contains]", q);
        params.set(`filter[_and][${andIdx - 1}][_or][1][product_code][_contains]`, q);
        params.set(`filter[_and][${andIdx - 1}][_or][2][barcode][_contains]`, q);
    }

    if (missingTier) {
        addAnd("[_or][0][priceA][_null]", "true");
        params.set(`filter[_and][${andIdx - 1}][_or][1][priceB][_null]`, "true");
        params.set(`filter[_and][${andIdx - 1}][_or][2][priceC][_null]`, "true");
        params.set(`filter[_and][${andIdx - 1}][_or][3][priceD][_null]`, "true");
        params.set(`filter[_and][${andIdx - 1}][_or][4][priceE][_null]`, "true");
    }

    if (productIdsIn && productIdsIn.length > 0) {
        addAnd("[product_id][_in]", productIdsIn.join(","));
    }
}

function groupKey(p: any): number {
    const pid = pickId(p?.parent_id);
    if (pid) return pid;
    const self = pickId(p?.product_id);
    return self ?? 0;
}

export async function GET(req: NextRequest) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "NEXT_PUBLIC_API_BASE_URL is not set" }, { status: 500 });
        }

        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(req.url);

        const q = norm(searchParams.get("q"));

        const categoryIds = (() => {
            const multi = norm(searchParams.get("category_ids"));
            if (multi) return splitCsv(multi);
            const single = norm(searchParams.get("category_id"));
            return single ? [single] : [];
        })();

        const brandIds = (() => {
            const multi = norm(searchParams.get("brand_ids"));
            if (multi) return splitCsv(multi);
            const single = norm(searchParams.get("brand_id"));
            return single ? [single] : [];
        })();

        const unitIds = (() => {
            const multi = norm(searchParams.get("unit_ids"));
            if (multi) return splitCsv(multi);
            const single = norm(searchParams.get("unit_id"));
            return single ? [single] : [];
        })();

        const supplierScope = (norm(searchParams.get("supplier_scope")) || "ALL") as "ALL" | "LINKED_ONLY";

        const supplierIdsRaw = (() => {
            const multi = norm(searchParams.get("supplier_ids"));
            if (multi) return splitCsv(multi);
            const single = norm(searchParams.get("supplier_id"));
            return single ? [single] : [];
        })();

        const activeOnly = norm(searchParams.get("active_only") || "1") === "1";
        const missingTier = norm(searchParams.get("missing_tier") || "0") === "1";

        const page = Math.max(1, toInt(searchParams.get("page"), 1));
        const groupPageSize = Math.min(200, Math.max(10, toInt(searchParams.get("page_size"), 50)));

        const fields = [
            "product_id",
            "parent_id",
            "product_code",
            "barcode",
            "product_name",
            "isActive",
            "product_category",
            "product_brand",
            "unit_of_measurement",
            "price_per_unit",
            "priceA",
            "priceB",
            "priceC",
            "priceD",
            "priceE",
        ].join(",");

        let supplierProductIds: number[] | null = null;
        if (supplierScope === "LINKED_ONLY" && supplierIdsRaw.length > 0) {
            const allSupplierProductIds: number[] = [];
            for (const sRaw of supplierIdsRaw) {
                const ids = await fetchSupplierProductIds(sRaw);
                allSupplierProductIds.push(...ids);
            }
            supplierProductIds = uniqNums(allSupplierProductIds);
            if (supplierProductIds.length === 0) {
                return NextResponse.json({
                    data: [],
                    meta: { page, pageSize: groupPageSize, total: 0, totalPages: 0, totalVariants: 0 },
                });
            }
        }

        const fetchAllMatching = async (): Promise<any[]> => {
            if (!supplierProductIds) {
                const params = new URLSearchParams();
                params.set("limit", "-1");
                params.set("fields", fields);
                params.set("sort", "product_name");

                applyCommonFilters({ params, q, categoryIds, brandIds, unitIds, activeOnly, missingTier });

                const directusUrl = `${DIRECTUS_URL}/items/${PRODUCTS}?${params.toString()}`;
                const { ok, status, text } = await fetchDirectusRaw(directusUrl);

                if (!ok) {
                    throw new Error(
                        JSON.stringify({
                            message: "Directus request failed (products all)",
                            status,
                            url: directusUrl,
                            body: text,
                        }),
                    );
                }

                const json = JSON.parse(text) as { data?: any[] };
                return (json.data ?? []).map(normalizeProductRow);
            }

            const idChunks = chunk(supplierProductIds, 150);
            const arrays = await Promise.all(
                idChunks.map(async (ids) => {
                    const params = new URLSearchParams();
                    params.set("limit", "-1");
                    params.set("fields", fields);
                    params.set("sort", "product_name");

                    applyCommonFilters({
                        params,
                        q,
                        categoryIds,
                        brandIds,
                        unitIds,
                        activeOnly,
                        missingTier,
                        productIdsIn: ids,
                    });

                    const directusUrl = `${DIRECTUS_URL}/items/${PRODUCTS}?${params.toString()}`;
                    const { ok, status, text } = await fetchDirectusRaw(directusUrl);

                    if (!ok) {
                        throw new Error(
                            JSON.stringify({
                                message: "Directus request failed (products chunk)",
                                status,
                                url: directusUrl,
                                body: text,
                            }),
                        );
                    }

                    const json = JSON.parse(text) as { data?: any[] };
                    return (json.data ?? []).map(normalizeProductRow);
                }),
            );

            const byId = new Map<number, any>();
            for (const arr of arrays) {
                for (const r of arr) {
                    const id = pickId(r?.product_id);
                    if (id) byId.set(id, r);
                }
            }
            return Array.from(byId.values());
        };

        const allVariants = await fetchAllMatching();

        const groups = new Map<number, any[]>();
        for (const p of allVariants) {
            const g = groupKey(p);
            if (!g) continue;
            if (!groups.has(g)) groups.set(g, []);
            groups.get(g)!.push(p);
        }

        const groupEntries = Array.from(groups.entries()).map(([gid, variants]) => {
            const display =
                variants.find((v) => Number(v.product_id) === Number(gid)) ??
                variants.find((v) => v.parent_id == null) ??
                variants[0];
            return { gid, display, variants };
        });

        groupEntries.sort((a, b) =>
            String(a.display?.product_name ?? "").localeCompare(String(b.display?.product_name ?? "")),
        );

        const totalVariants = allVariants.length;
        const totalGroups = groupEntries.length;
        const totalPages = totalGroups > 0 ? Math.ceil(totalGroups / groupPageSize) : 0;

        const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages || 1));
        const start = (safePage - 1) * groupPageSize;
        const pageGroups = groupEntries.slice(start, start + groupPageSize);

        // ✅ attach stable group id so frontend grouping can't drift
        const pageVariants: any[] = [];
        for (const g of pageGroups) {
            for (const v of g.variants) {
                pageVariants.push({ ...v, __group_id: g.gid });
            }
        }

        return NextResponse.json({
            data: pageVariants,
            meta: {
                page: safePage,
                pageSize: groupPageSize, // groups per page
                total: totalGroups,      // total groups
                totalPages,
                totalVariants,           // total variants (raw products)
            },
        });
    } catch (err: any) {
        const msg = String(err?.message ?? err);

        try {
            const j = JSON.parse(msg);
            return NextResponse.json(
                {
                    error: j.message ?? "Directus request failed",
                    directus_status: j.status,
                    directus_url: j.url,
                    directus_body: j.body,
                },
                { status: 500 },
            );
        } catch {
            return NextResponse.json({ error: "Unexpected error", details: msg }, { status: 500 });
        }
    }
}
