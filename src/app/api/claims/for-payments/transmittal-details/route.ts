//src/app/api/claims/for-payments/transmittal-details/route.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function directusHeaders() {
    const token = process.env.DIRECTUS_STATIC_TOKEN;
    if (!DIRECTUS_URL) throw new Error("DIRECTUS_URL is not configured");
    if (!token) throw new Error("DIRECTUS_SERVICE_TOKEN is not configured");
    return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const transmittalId = Number(searchParams.get("transmittal_id"));

        if (!transmittalId) return NextResponse.json({ data: [] }, { status: 200 });

        const params = new URLSearchParams();
        params.set("limit", "500");
        params.set("sort", "id");
        params.set(
            "fields",
            [
                "id",
                "claims_transmittal_id",
                "customer_memo_id.id",
                "customer_memo_id.memo_number",
                "customer_memo_id.reason",
                "amount",
            ].join(",")
        );
        params.set("filter[claims_transmittal_id][_eq]", String(transmittalId));

        const r = await fetch(`${DIRECTUS_URL}/items/claims_transmittal_details?${params.toString()}`, {
            method: "GET",
            headers: directusHeaders(),
            cache: "no-store",
        });

        const json = await r.json().catch(() => ({}));
        if (!r.ok) {
            return NextResponse.json(
                { error: "Directus error", details: JSON.stringify(json) },
                { status: r.status }
            );
        }

        const data = (json?.data ?? []).map((row: any) => {
            const cm = row.customer_memo_id;
            return {
                id: row.id,
                claims_transmittal_id: row.claims_transmittal_id,
                customer_memo_id: typeof cm === "object" ? cm?.id : row.customer_memo_id,
                memo_number: typeof cm === "object" ? cm?.memo_number ?? null : null,
                reason: typeof cm === "object" ? cm?.reason ?? null : null,
                amount: row.amount ?? null,
            };
        });

        return NextResponse.json({ data }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
