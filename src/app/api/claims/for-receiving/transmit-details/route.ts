// src/app/api/claims/for-receiving/transmit-details/route.ts
import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

const DETAILS_COLLECTION = "claims_transmittal_details";
const CCM_COLLECTION = "customers_memo";
const HEADER_COLLECTION = "claims_transmittal";

async function directusJson(path: string, init?: RequestInit) {
    const { res, json } = await directusFetch(path, init);
    if (!res.ok) {
        throw new Error(typeof json === "string" ? json : JSON.stringify(json ?? {}));
    }
    return json;
}

function safeNum(v: any, fallback = 0) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const transmittalId = Number(searchParams.get("transmittal_id"));

        if (!transmittalId || Number.isNaN(transmittalId)) {
            return NextResponse.json({ data: [] }, { status: 200 });
        }

        // 1) fetch details
        const p = new URLSearchParams();
        p.set("limit", "500");
        p.set("sort", "id");
        p.set(
            "fields",
            "id,claims_transmittal_id,customer_memo_id,amount,remarks,received_at,created_at"
        );
        p.set("filter[claims_transmittal_id][_eq]", String(transmittalId));

        const detailsJson = await directusJson(`/items/${DETAILS_COLLECTION}?${p.toString()}`);
        const rows = (detailsJson?.data ?? []) as any[];

        // 2) batch fetch memos for memo_number/reason
        const memoIds = Array.from(
            new Set(rows.map((r) => Number(r.customer_memo_id)).filter(Boolean))
        );

        const memoMap = new Map<number, any>();
        if (memoIds.length) {
            const mp = new URLSearchParams();
            mp.set("limit", String(Math.max(50, memoIds.length)));
            mp.set("fields", "id,memo_number,reason,status,amount");
            mp.set("filter[id][_in]", memoIds.join(","));

            const memoJson = await directusJson(`/items/${CCM_COLLECTION}?${mp.toString()}`);
            (memoJson?.data ?? []).forEach((m: any) => memoMap.set(Number(m.id), m));
        }

        const merged = rows.map((d) => {
            const memo = memoMap.get(Number(d.customer_memo_id));
            return {
                ...d,
                memo_number: memo?.memo_number ?? null,
                reason: memo?.reason ?? null,
                memo_status: memo?.status ?? null,
                memo_amount: memo?.amount ?? null,
            };
        });

        return NextResponse.json({ data: merged }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const transmittalId = Number(body?.claims_transmittal_id);
        const memoIds: number[] = Array.isArray(body?.customer_memo_ids)
            ? body.customer_memo_ids
                .map((n: any) => Number(n))
                .filter((n: number) => Number.isFinite(n) && n > 0)
            : [];

        if (!transmittalId || memoIds.length === 0) {
            return NextResponse.json(
                { error: "claims_transmittal_id and customer_memo_ids are required" },
                { status: 400 }
            );
        }

        // fetch CCMs to get amounts
        const mp = new URLSearchParams();
        mp.set("limit", String(Math.max(50, memoIds.length)));
        mp.set("fields", "id,amount");
        mp.set("filter[id][_in]", memoIds.join(","));

        const ccmsJson = await directusJson(`/items/${CCM_COLLECTION}?${mp.toString()}`);
        const list = (ccmsJson?.data ?? []) as Array<{ id: number; amount: any }>;
        const byId = new Map<number, any>(list.map((x) => [Number(x.id), x.amount]));

        // create details (bulk)
        const payload = memoIds.map((memoId) => ({
            claims_transmittal_id: transmittalId,
            customer_memo_id: memoId,
            amount: safeNum(byId.get(memoId), 0),
            remarks: null,
            received_at: null,
        }));

        /**
         * ✅ IMPORTANT:
         * Your `directusFetch` wrapper likely already wraps the body as { data: ... }.
         * So we send the plain array payload here (same as your original working code).
         */
        await directusJson(`/items/${DETAILS_COLLECTION}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        // ✅ NEW: mark selected CCMs as Pending (reserved)
        for (const memoId of memoIds) {
            await directusJson(`/items/${CCM_COLLECTION}/${memoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    isPending: 1,
                    isClaimed: 0,
                }),
            });
        }

        // recompute total and update header
        const aggParams = new URLSearchParams();
        aggParams.set("filter[claims_transmittal_id][_eq]", String(transmittalId));
        aggParams.set("aggregate[sum]", "amount");

        const aggJson = await directusJson(`/items/${DETAILS_COLLECTION}?${aggParams.toString()}`);
        const total = safeNum(aggJson?.data?.[0]?.sum?.amount, 0);

        await directusJson(`/items/${HEADER_COLLECTION}/${transmittalId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ total_amount: total }),
        });

        return NextResponse.json({ ok: true, total_amount: total }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
