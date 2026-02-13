// src/app/api/claims/generate-transmitter/ccm-available/route.ts
import { NextResponse } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const CCM_COLLECTION = "customers_memo";

async function fetchDirectus<T>(url: string): Promise<T> {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as T;
}

export async function GET(req: Request) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "DIRECTUS_URL is not set" }, { status: 500 });
        }

        const { searchParams } = new URL(req.url);
        const supplierId = (searchParams.get("supplier_id") ?? "").trim();

        if (!supplierId || Number.isNaN(Number(supplierId))) {
            return NextResponse.json({ data: [] }, { status: 200 });
        }

        const params = new URLSearchParams();
        params.set("limit", "200");
        params.set("sort", "-created_at");
        params.set(
            "fields",
            [
                "id",
                "memo_number",
                "reason",
                "status",
                "amount",
                "supplier_id",
                "customer_id",
                "isPending",
                "isClaimed",
                "created_at",
            ].join(",")
        );

        // supplier filter
        params.set("filter[supplier_id][_eq]", supplierId);

        /**
         * ✅ Availability rule (robust for BIT(1) / boolean variability)
         * We only want rows where:
         * - isPending is NULL OR 0 OR false
         * - isClaimed is NULL OR 0 OR false
         *
         * This ensures claimed (1/true) and pending (1/true) never appear.
         */

        // isPending: NULL OR 0 OR false
        params.set("filter[_and][0][_or][0][isPending][_null]", "true");
        params.set("filter[_and][0][_or][1][isPending][_eq]", "0");
        params.set("filter[_and][0][_or][2][isPending][_eq]", "false");

        // isClaimed: NULL OR 0 OR false
        params.set("filter[_and][1][_or][0][isClaimed][_null]", "true");
        params.set("filter[_and][1][_or][1][isClaimed][_eq]", "0");
        params.set("filter[_and][1][_or][2][isClaimed][_eq]", "false");

        const url = `${DIRECTUS_URL}/items/${CCM_COLLECTION}?${params.toString()}`;
        const json = await fetchDirectus<{ data: any[] }>(url);

        return NextResponse.json({ data: json.data ?? [] }, { status: 200 });
    } catch (err: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(err?.message ?? err) },
            { status: 500 }
        );
    }
}
