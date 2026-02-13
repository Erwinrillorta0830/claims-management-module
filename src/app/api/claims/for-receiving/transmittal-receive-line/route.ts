import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

const TRANSMITTAL_COLLECTION = "claims_transmittal";
const DETAILS_COLLECTION = "claims_transmittal_details";
const CCM_COLLECTION = "customers_memo";

async function directusJson(path: string, init?: RequestInit) {
    const { res, json } = await directusFetch(path, init);
    if (!res.ok) {
        throw new Error(typeof json === "string" ? json : JSON.stringify(json ?? {}));
    }
    return json;
}

type ReceivePayload = {
    transmittal_id: number;
    detail_id: number;
    received_at?: string | null;
};

export async function POST(req: NextRequest) {
    try {
        const body = (await req.json()) as Partial<ReceivePayload>;
        const transmittal_id = Number(body.transmittal_id);
        const detail_id = Number(body.detail_id);

        if (!transmittal_id || Number.isNaN(transmittal_id)) {
            return NextResponse.json({ error: "transmittal_id is required" }, { status: 400 });
        }
        if (!detail_id || Number.isNaN(detail_id)) {
            return NextResponse.json({ error: "detail_id is required" }, { status: 400 });
        }

        const received_at = body.received_at ?? new Date().toISOString();

        // patch detail received_at
        await directusJson(`/items/${DETAILS_COLLECTION}/${detail_id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ received_at }),
        });

        // check remaining unreceived lines
        const p = new URLSearchParams();
        p.set("limit", "1");
        p.set("fields", "id");
        p.set("filter[claims_transmittal_id][_eq]", String(transmittal_id));
        p.set("filter[received_at][_null]", "true");

        const remainJson = await directusJson(`/items/${DETAILS_COLLECTION}?${p.toString()}`);
        const remaining = (remainJson?.data ?? []).length;

        // if none remaining, advance status
        if (remaining === 0) {
            await directusJson(`/items/${TRANSMITTAL_COLLECTION}/${transmittal_id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "FOR PAYMENT" }),
            });
        }

        return NextResponse.json({ data: { ok: true, remaining } }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const detail_id = Number(searchParams.get("detail_id"));

        if (!detail_id || Number.isNaN(detail_id)) {
            return NextResponse.json({ error: "detail_id is required" }, { status: 400 });
        }

        // ✅ 1) fetch the detail first to get customer_memo_id
        // We request both forms because Directus can return relation as:
        // - number (id)
        // - object { id: number }
        const detailJson = await directusJson(
            `/items/${DETAILS_COLLECTION}/${detail_id}?fields=id,customer_memo_id,customer_memo_id.id`
        );

        const row = (detailJson as any)?.data ?? null;
        const cmRaw = row?.customer_memo_id;

        const customerMemoId =
            typeof cmRaw === "object"
                ? Number(cmRaw?.id ?? 0)
                : Number(cmRaw ?? 0);

        // ✅ 2) delete the detail line
        await directusJson(`/items/${DETAILS_COLLECTION}/${detail_id}`, {
            method: "DELETE",
        });

        // ✅ 3) release CCM (so it becomes available again)
        if (customerMemoId && Number.isFinite(customerMemoId)) {
            await directusJson(`/items/${CCM_COLLECTION}/${customerMemoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    isPending: 0,
                    isClaimed: 0,
                }),
            });
        }

        return NextResponse.json(
            { data: { ok: true, released_memo_id: customerMemoId || null } },
            { status: 200 }
        );
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
