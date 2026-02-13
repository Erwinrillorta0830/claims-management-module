import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const PCR = "price_change_requests";

function mustBase() {
    if (!DIRECTUS_URL) throw new Error("NEXT_PUBLIC_API_BASE_URL is not set.");
    return DIRECTUS_URL;
}

function directusToken() {
    return process.env.DIRECTUS_STATIC_TOKEN || process.env.DIRECTUS_SERVICE_TOKEN || "";
}

function directusHeaders() {
    const token = directusToken();
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
}

async function fetchDirectus<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...init });
    const text = await res.text().catch(() => "");
    if (!res.ok) {
        throw new Error(
            JSON.stringify({
                message: "Directus request failed",
                status: res.status,
                url,
                body: text,
            }),
        );
    }
    return (text ? (JSON.parse(text) as T) : ({} as T));
}

/** Decode JWT payload (NO VERIFY) and extract numeric userId from `sub`. */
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
        const userId = Number(payload?.sub);
        return Number.isFinite(userId) ? userId : null;
    } catch {
        return null;
    }
}

function toKey(product_id: number, price_type_id: number) {
    return `${product_id}:${price_type_id}`;
}

export async function POST(req: NextRequest) {
    try {
        mustBase();
        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = (await req.json()) as Partial<{
            items: { product_id: number; price_type_id: number; proposed_price: number }[];
        }>;

        const rawItems = Array.isArray(body.items) ? body.items : [];

        if (rawItems.length === 0) {
            return NextResponse.json({ error: "items must be a non-empty array" }, { status: 400 });
        }

        // 1) Validate + normalize + dedupe payload
        const seen = new Set<string>();
        const items: { product_id: number; price_type_id: number; proposed_price: number }[] = [];
        let skipped_duplicates = 0;

        for (const it of rawItems) {
            const product_id = Number((it as any)?.product_id);
            const price_type_id = Number((it as any)?.price_type_id);
            const proposed_price = Number((it as any)?.proposed_price);

            if (!Number.isFinite(product_id) || product_id <= 0) continue;
            if (!Number.isFinite(price_type_id) || price_type_id <= 0) continue;
            if (!Number.isFinite(proposed_price)) continue;

            const key = toKey(product_id, price_type_id);
            if (seen.has(key)) {
                skipped_duplicates += 1;
                continue;
            }
            seen.add(key);

            items.push({ product_id, price_type_id, proposed_price });
        }

        if (items.length === 0) {
            return NextResponse.json({ error: "No valid items to process" }, { status: 400 });
        }

        // 2) For each item, run existing-pending guard (same as your single POST)
        // Note: This is N calls to Directus; acceptable for typical dirty count.
        // If you later need faster, we can batch-check via OR filters.
        const toCreate: any[] = [];
        let skipped_existing_pending = 0;

        for (const it of items) {
            const dupParams = new URLSearchParams();
            dupParams.set("limit", "1");
            dupParams.set("fields", "request_id");
            dupParams.set("filter[_and][0][product_id][_eq]", String(it.product_id));
            dupParams.set("filter[_and][1][price_type_id][_eq]", String(it.price_type_id));
            dupParams.set("filter[_and][2][status][_eq]", "PENDING");

            const dupUrl = `${mustBase()}/items/${PCR}?${dupParams.toString()}`;
            const dup = await fetchDirectus<{ data: any[] }>(dupUrl, { headers: directusHeaders() });

            if ((dup.data ?? []).length > 0) {
                skipped_existing_pending += 1;
                continue;
            }

            toCreate.push({
                product_id: it.product_id,
                price_type_id: it.price_type_id,
                proposed_price: it.proposed_price,
                status: "PENDING",
                requested_by: userId,
            });
        }

        if (toCreate.length === 0) {
            return NextResponse.json(
                {
                    created: 0,
                    skipped_duplicates,
                    skipped_existing_pending,
                },
                { status: 200 },
            );
        }

        // 3) Create in bulk (Directus supports array POST for /items/{collection})
        const createUrl = `${mustBase()}/items/${PCR}`;
        const created = await fetchDirectus<{ data: any[] }>(createUrl, {
            method: "POST",
            headers: directusHeaders(),
            body: JSON.stringify(toCreate),
        });

        return NextResponse.json(
            {
                created: (created.data ?? []).length,
                skipped_duplicates,
                skipped_existing_pending,
            },
            { status: 201 },
        );
    } catch (err: any) {
        const msg = String(err?.message ?? err);
        try {
            const j = JSON.parse(msg);
            return NextResponse.json(
                { error: "Directus request failed", directus_status: j.status, directus_url: j.url, directus_body: j.body },
                { status: 500 },
            );
        } catch {
            return NextResponse.json({ error: "Unexpected error", details: msg }, { status: 500 });
        }
    }
}
