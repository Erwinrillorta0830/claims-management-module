import { NextRequest, NextResponse } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const PRICE_TYPES = "price_types";
const PRICES = "product_per_price_type";
const PRODUCTS = "products";

type UpsertLine = {
    product_id: number;
    price_type_id: number;
    price: number | null;
    status?: string; // ignored for v1 but stored
};

async function fetchDirectus<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...init });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as T;
}

/**
 * Decode JWT payload (NO VERIFY) and extract numeric userId from `sub`.
 */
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

function tierToProductPatch(tierName: string, price: number | null) {
    const tier = String(tierName ?? "").trim().toUpperCase();

    if (tier === "A") return { priceA: price, price_per_unit: price };
    if (tier === "B") return { priceB: price };
    if (tier === "C") return { priceC: price };
    if (tier === "D") return { priceD: price };
    if (tier === "E") return { priceE: price };
    return null;
}

export async function POST(req: NextRequest) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "NEXT_PUBLIC_API_BASE_URL is not set" }, { status: 500 });
        }

        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized (missing/invalid token)" }, { status: 401 });
        }

        const body = (await req.json()) as { lines?: UpsertLine[] };
        const lines = Array.isArray(body?.lines) ? body.lines : [];
        if (!lines.length) return NextResponse.json({ ok: true, affected: 0 });

        // Validate
        for (const l of lines) {
            const pid = Number(l.product_id);
            const ptid = Number(l.price_type_id);
            if (!pid || Number.isNaN(pid) || !ptid || Number.isNaN(ptid)) {
                return NextResponse.json({ error: "Invalid product_id / price_type_id" }, { status: 400 });
            }
            if (l.price !== null && l.price !== undefined) {
                const p = Number(l.price);
                if (!Number.isFinite(p)) {
                    return NextResponse.json({ error: "Invalid price value" }, { status: 400 });
                }
                if (p < 0) {
                    return NextResponse.json({ error: "Price cannot be negative" }, { status: 400 });
                }
            }
        }

        // 1) Load price type map: price_type_id -> price_type_name (A..E)
        {
            const params = new URLSearchParams();
            params.set("limit", "-1");
            params.set("fields", "price_type_id,price_type_name");
            const url = `${DIRECTUS_URL}/items/${PRICE_TYPES}?${params.toString()}`;
            const json = await fetchDirectus<{ data: any[] }>(url);

            var idToTier = new Map<number, string>();
            for (const r of json.data ?? []) {
                const id = Number(r.price_type_id);
                const name = String(r.price_type_name ?? "").trim();
                if (Number.isFinite(id) && name) idToTier.set(id, name);
            }
        }

        // Ensure all price_type_id exist
        for (const l of lines) {
            if (!idToTier.has(Number(l.price_type_id))) {
                return NextResponse.json({ error: `price_type_id not found: ${l.price_type_id}` }, { status: 400 });
            }
        }

        // 2) Fetch existing price rows for these product_ids + price_type_ids
        const productIds = Array.from(new Set(lines.map((l) => Number(l.product_id))));
        const priceTypeIds = Array.from(new Set(lines.map((l) => Number(l.price_type_id))));

        const existingParams = new URLSearchParams();
        existingParams.set("limit", "-1");
        existingParams.set("fields", "id,product_id,price_type_id");
        existingParams.set("filter[product_id][_in]", productIds.join(","));
        existingParams.set("filter[price_type_id][_in]", priceTypeIds.join(","));

        const existingUrl = `${DIRECTUS_URL}/items/${PRICES}?${existingParams.toString()}`;
        const existingJson = await fetchDirectus<{ data: any[] }>(existingUrl);

        const existingKeyToId = new Map<string, number>();
        for (const r of existingJson.data ?? []) {
            const key = `${Number(r.product_id)}:${Number(r.price_type_id)}`;
            existingKeyToId.set(key, Number(r.id));
        }

        const toCreate: any[] = [];
        const toUpdate: Array<{ id: number; payload: any }> = [];

        for (const l of lines) {
            const pid = Number(l.product_id);
            const ptid = Number(l.price_type_id);
            const key = `${pid}:${ptid}`;

            const payload = {
                status: (l.status ?? "draft").trim() || "draft",
                product_id: pid,
                price_type_id: ptid,
                price: l.price === null || l.price === undefined ? null : Number(l.price),

                updated_by: userId,
            };

            const existingId = existingKeyToId.get(key);
            if (existingId) {
                toUpdate.push({ id: existingId, payload });
            } else {
                toCreate.push({ ...payload, created_by: userId });
            }
        }

        // 3) Write create batch
        let affected = 0;

        if (toCreate.length) {
            const createUrl = `${DIRECTUS_URL}/items/${PRICES}`;
            const res = await fetchDirectus<{ data: any[] }>(createUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(toCreate),
            });
            affected += (res.data ?? []).length;
        }

        // 4) Write updates (Directus PATCH per item)
        if (toUpdate.length) {
            await Promise.all(
                toUpdate.map(({ id, payload }) =>
                    fetchDirectus(`${DIRECTUS_URL}/items/${PRICES}/${id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                    }),
                ),
            );
            affected += toUpdate.length;
        }

        // 5) Sync to products table (A..E + price_per_unit mirrors A)
        // We only patch the tier touched by the upsert line.
        // (If you want to always recompute all tiers for the product, we can add that later.)
        const syncOps = lines.map((l) => {
            const pid = Number(l.product_id);
            const ptid = Number(l.price_type_id);
            const tierName = idToTier.get(ptid) ?? "";
            const patch = tierToProductPatch(tierName, l.price === null || l.price === undefined ? null : Number(l.price));
            if (!patch) return null;

            return fetchDirectus(`${DIRECTUS_URL}/items/${PRODUCTS}/${pid}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(patch),
            });
        }).filter(Boolean) as Promise<any>[];

        if (syncOps.length) await Promise.all(syncOps);

        return NextResponse.json({ ok: true, affected });
    } catch (err: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(err?.message ?? err) },
            { status: 500 },
        );
    }
}
