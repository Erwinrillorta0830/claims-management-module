import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const PCR = "price_change_requests";
const PRODUCTS = "products";
const PRICE_TYPES = "price_types";
const PPT = "product_per_price_type";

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

function norm(v: string | null) {
    const s = String(v ?? "").trim();
    if (!s || s === "undefined" || s === "null") return "";
    return s;
}

export async function GET(req: NextRequest) {
    try {
        mustBase();
        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(req.url);

        const status = norm(searchParams.get("status")); // PENDING|APPROVED|REJECTED|CANCELLED|"" (all)
        const q = norm(searchParams.get("q"));
        const product_id = norm(searchParams.get("product_id"));
        const price_type_id = norm(searchParams.get("price_type_id"));
        const requested_by = norm(searchParams.get("requested_by"));

        const page = Math.max(1, Number(searchParams.get("page") ?? 1));
        const page_size = Math.min(100, Math.max(10, Number(searchParams.get("page_size") ?? 50)));
        const offset = (page - 1) * page_size;

        const params = new URLSearchParams();
        params.set("limit", String(page_size));
        params.set("offset", String(offset));
        params.set("meta", "total_count");
        params.set("sort", "-requested_at");

        // NOTE: these relational fields require relations in Directus; if not present, reduce fields.
        params.set(
            "fields",
            [
                "request_id",
                "product_id",
                "price_type_id",
                "proposed_price",
                "status",
                "requested_by",
                "requested_at",
                "approved_by",
                "approved_at",
                "rejected_by",
                "rejected_at",
                "reject_reason",

                "product_id.product_id",
                "product_id.product_code",
                "product_id.product_name",

                "price_type_id.price_type_id",
                "price_type_id.price_type_name",
            ].join(","),
        );

        // filter[_and]
        let andIdx = 0;
        const addAnd = (suffix: string, value: string) => {
            params.set(`filter[_and][${andIdx}]${suffix}`, value);
            andIdx += 1;
        };

        if (status) addAnd("[status][_eq]", status);
        if (product_id) addAnd("[product_id][_eq]", product_id);
        if (price_type_id) addAnd("[price_type_id][_eq]", price_type_id);
        if (requested_by) addAnd("[requested_by][_eq]", requested_by);

        if (q) {
            // search product name/code (relational)
            addAnd("[_or][0][product_id][product_name][_contains]", q);
            params.set(`filter[_and][${andIdx - 1}][_or][1][product_id][product_code][_contains]`, q);
            // allow request_id search
            params.set(`filter[_and][${andIdx - 1}][_or][2][request_id][_eq]`, q);
        }

        const url = `${mustBase()}/items/${PCR}?${params.toString()}`;
        const json = await fetchDirectus<{ data: any[]; meta?: any }>(url, {
            headers: directusHeaders(),
        });

        return NextResponse.json({
            data: json.data ?? [],
            meta: json.meta ?? null,
        });
    } catch (err: any) {
        const msg = String(err?.message ?? err);
        // unwrap our JSON error string if present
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

export async function POST(req: NextRequest) {
    try {
        mustBase();
        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = (await req.json()) as Partial<{
            product_id: number;
            price_type_id: number;
            proposed_price: number;
        }>;

        const product_id = Number(body.product_id);
        const price_type_id = Number(body.price_type_id);
        const proposed_price = Number(body.proposed_price);

        if (!Number.isFinite(product_id) || product_id <= 0) {
            return NextResponse.json({ error: "product_id is required" }, { status: 400 });
        }
        if (!Number.isFinite(price_type_id) || price_type_id <= 0) {
            return NextResponse.json({ error: "price_type_id is required" }, { status: 400 });
        }
        if (!Number.isFinite(proposed_price)) {
            return NextResponse.json({ error: "proposed_price is required" }, { status: 400 });
        }

        // ✅ Duplicate guard: only 1 pending per (product_id, price_type_id)
        const dupParams = new URLSearchParams();
        dupParams.set("limit", "1");
        dupParams.set("fields", "request_id");
        dupParams.set("filter[_and][0][product_id][_eq]", String(product_id));
        dupParams.set("filter[_and][1][price_type_id][_eq]", String(price_type_id));
        dupParams.set("filter[_and][2][status][_eq]", "PENDING");

        const dupUrl = `${mustBase()}/items/${PCR}?${dupParams.toString()}`;
        const dup = await fetchDirectus<{ data: any[] }>(dupUrl, { headers: directusHeaders() });

        if ((dup.data ?? []).length > 0) {
            return NextResponse.json(
                { error: "A PENDING request already exists for this product and price type." },
                { status: 400 },
            );
        }

        // Create PCR
        const createUrl = `${mustBase()}/items/${PCR}`;
        const created = await fetchDirectus<{ data: any }>(createUrl, {
            method: "POST",
            headers: directusHeaders(),
            body: JSON.stringify({
                product_id,
                price_type_id,
                proposed_price,
                status: "PENDING",
                requested_by: userId,
            }),
        });

        return NextResponse.json({ data: created.data }, { status: 201 });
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
