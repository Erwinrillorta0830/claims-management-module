import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const supplierId = searchParams.get("supplier_id");
        const q = (searchParams.get("q") ?? "").trim();
        const exclude = (searchParams.get("exclude_ids") ?? "")
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);

        if (!supplierId) return NextResponse.json({ data: [] }, { status: 200 });

        const params = new URLSearchParams();
        params.set(
            "fields",
            "id,memo_number,reason,amount,supplier_id,customer_id,customer_id.customer_name,isPending,isClaimed"
        );
        params.set("limit", "200");
        params.set("sort", "-id");
        params.set("filter[supplier_id][_eq]", supplierId);

        // ✅ AVAILABLE ONLY:
        // isPending != true AND isClaimed != true
        // (handles BIT(1) + Buffer-ish cases safely in Directus filter layer)
        params.set("filter[_and][0][isPending][_neq]", "true");
        params.set("filter[_and][1][isClaimed][_neq]", "true");

        // exclude already-selected ids
        if (exclude.length) params.set("filter[id][_nin]", exclude.join(","));

        // search within available set
        if (q) {
            params.set("filter[_and][2][_or][0][memo_number][_icontains]", q);
            params.set("filter[_and][2][_or][1][reason][_icontains]", q);
        }

        const { res, json } = await directusFetch(`/items/customers_memo?${params.toString()}`);

        if (!res.ok) {
            return NextResponse.json(
                { error: "Directus error", details: JSON.stringify(json) },
                { status: res.status }
            );
        }

        const data = (json?.data ?? []).map((row: any) => ({
            id: row.id,
            memo_number: row.memo_number ?? null,
            reason: row.reason ?? null,
            amount: row.amount ?? null,
            supplier_id: row.supplier_id ?? null,
            customer_id: typeof row.customer_id === "object" ? row.customer_id?.id : row.customer_id ?? null,
            customer_name: typeof row.customer_id === "object" ? row.customer_id?.customer_name ?? null : null,

            // keep for debugging/verification (optional for UI)
            isPending: row.isPending ?? null,
            isClaimed: row.isClaimed ?? null,
        }));

        return NextResponse.json({ data }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
