//src/app/api/claims/for-payments/transmittals/route.ts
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
        const status = (searchParams.get("status") ?? "").trim();

        const params = new URLSearchParams();
        params.set("limit", "200");
        params.set("sort", "-id");
        params.set(
            "fields",
            [
                "id",
                "transmittal_no",
                "status",
                "created_at",
                "total_amount",
                "supplier_id.id",
                "supplier_id.supplier_name",
                "supplier_representative_id.*",
            ].join(",")
        );

        if (status) {
            params.set("filter[status][_eq]", status);
        }

        const r = await fetch(`${DIRECTUS_URL}/items/claims_transmittal?${params.toString()}`, {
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
            const supplierObj = row.supplier_id;
            const repObj = row.supplier_representative_id;

            const supplier_id = typeof supplierObj === "object" ? supplierObj?.id : row.supplier_id ?? null;
            const supplier_name =
                typeof supplierObj === "object" ? supplierObj?.supplier_name ?? null : null;

            const supplier_representative_id =
                typeof repObj === "object" ? repObj?.id : row.supplier_representative_id ?? null;

            const representative_name =
                typeof repObj === "object"
                    ? repObj?.representative_name ??
                    repObj?.name ??
                    repObj?.full_name ??
                    null
                    : null;

            return {
                id: row.id,
                transmittal_no: row.transmittal_no ?? null,
                status: row.status ?? null,
                created_at: row.created_at ?? null,
                total_amount: row.total_amount ?? null,
                supplier_id,
                supplier_name,
                supplier_representative_id,
                representative_name,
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
