import { NextResponse } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const DETAILS_COLLECTION = "claims_transmittal_details";
const CCM_COLLECTION = "customers_memo";

function directusHeaders() {
    const token = process.env.DIRECTUS_STATIC_TOKEN;
    if (!DIRECTUS_URL) throw new Error("DIRECTUS_URL is not configured");
    if (!token) throw new Error("DIRECTUS_SERVICE_TOKEN is not configured");
    return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

async function fetchDirectus<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...init });
    if (!res.ok) throw new Error(await res.text());

    // Directus DELETE often returns empty body; handle that.
    const text = await res.text();
    return (text ? (JSON.parse(text) as T) : ({} as T));
}

export async function POST(req: Request) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "DIRECTUS_URL is not set" }, { status: 500 });
        }

        const body = (await req.json()) as { detail_id?: number };
        const detail_id = Number(body.detail_id);

        if (!detail_id || Number.isNaN(detail_id)) {
            return NextResponse.json({ error: "detail_id is required" }, { status: 400 });
        }

        // 1) Fetch detail to know which customer_memo_id to release
        const detail = await fetchDirectus<{
            data?: any;
        }>(`${DIRECTUS_URL}/items/${DETAILS_COLLECTION}/${detail_id}?fields=id,customer_memo_id.id,customer_memo_id`, {
            method: "GET",
            headers: directusHeaders(),
        });

        const rawMemo = (detail as any)?.data?.customer_memo_id;
        const memoId =
            typeof rawMemo === "object"
                ? Number(rawMemo?.id ?? 0)
                : Number(rawMemo ?? 0);

        // 2) Delete the detail line
        await fetchDirectus(`${DIRECTUS_URL}/items/${DETAILS_COLLECTION}/${detail_id}`, {
            method: "DELETE",
            headers: directusHeaders(),
        });

        // 3) Release the CCM so it can be fetched again in Generate Transmittal
        //    (only if memoId is valid)
        if (memoId && Number.isFinite(memoId)) {
            await fetchDirectus(`${DIRECTUS_URL}/items/${CCM_COLLECTION}/${memoId}`, {
                method: "PATCH",
                headers: directusHeaders(),
                body: JSON.stringify({
                    isPending: 0,
                    isClaimed: 0,
                }),
            });
        }

        return NextResponse.json(
            { data: { ok: true, released_memo_id: memoId || null } },
            { status: 200 }
        );
    } catch (err: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(err?.message ?? err) },
            { status: 500 }
        );
    }
}
