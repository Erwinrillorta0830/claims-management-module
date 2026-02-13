//src/app/api/claims/for-receiving/transmittal-send-to-payment/route.ts
import { NextResponse } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const TRANSMITTAL_COLLECTION = "claims_transmittal";
const SUPPLIERS_COLLECTION = "suppliers";
const REPS_COLLECTION = "suppliers_representative";

async function fetchDirectus<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...init });
    if (!res.ok) throw new Error(await res.text());
    return (await res.json()) as T;
}

export async function GET(req: Request) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "DIRECTUS_URL is not set" }, { status: 500 });
        }

        const { searchParams } = new URL(req.url);
        const q = (searchParams.get("q") ?? "").trim();
        const supplierId = (searchParams.get("supplier_id") ?? "").trim();

        const params = new URLSearchParams();
        params.set("limit", "200");
        params.set("sort", "-created_at");
        params.set(
            "fields",
            [
                "id",
                "transmittal_no",
                "supplier_id",
                "supplier_representative_id",
                "total_amount",
                "status",
                "created_at",
            ].join(",")
        );

        // ✅ status filter
        params.set("filter[status][_eq]", "FOR RECEIVING");

        // optional supplier filter
        if (supplierId && !Number.isNaN(Number(supplierId))) {
            params.set("filter[supplier_id][_eq]", supplierId);
        }

        // optional search
        if (q) {
            params.set("filter[_or][0][transmittal_no][_icontains]", q);
            params.set("filter[_or][1][status][_icontains]", q);
        }

        const url = `${DIRECTUS_URL}/items/${TRANSMITTAL_COLLECTION}?${params.toString()}`;
        const json = await fetchDirectus<{ data: any[] }>(url);
        const rows = json.data ?? [];

        // enrich supplier + rep names in 2 batch fetches
        const supplierIds = Array.from(new Set(rows.map((r) => Number(r.supplier_id)).filter(Boolean)));
        const repIds = Array.from(new Set(rows.map((r) => Number(r.supplier_representative_id)).filter(Boolean)));

        const supplierMap = new Map<number, any>();
        const repMap = new Map<number, any>();

        if (supplierIds.length) {
            const sp = new URLSearchParams();
            sp.set("limit", String(Math.max(20, supplierIds.length)));
            sp.set("fields", "id,supplier_name,supplier_shortcut");
            sp.set("filter[id][_in]", supplierIds.join(","));
            const supUrl = `${DIRECTUS_URL}/items/${SUPPLIERS_COLLECTION}?${sp.toString()}`;
            const supJson = await fetchDirectus<{ data: any[] }>(supUrl);
            (supJson.data ?? []).forEach((s) => supplierMap.set(Number(s.id), s));
        }

        if (repIds.length) {
            const rp = new URLSearchParams();
            rp.set("limit", String(Math.max(20, repIds.length)));
            rp.set("fields", "id,first_name,last_name,middle_name,suffix,email,contact_number,supplier_id");
            rp.set("filter[id][_in]", repIds.join(","));
            const repUrl = `${DIRECTUS_URL}/items/${REPS_COLLECTION}?${rp.toString()}`;
            const repJson = await fetchDirectus<{ data: any[] }>(repUrl);
            (repJson.data ?? []).forEach((r) => repMap.set(Number(r.id), r));
        }

        const enriched = rows.map((t) => {
            const s = supplierMap.get(Number(t.supplier_id));
            const r = repMap.get(Number(t.supplier_representative_id));

            const supplierLabel = s
                ? s.supplier_shortcut
                    ? `${s.supplier_name} (${s.supplier_shortcut})`
                    : String(s.supplier_name)
                : `Supplier #${t.supplier_id ?? "—"}`;

            const repLabel = r
                ? [r.last_name, r.first_name, r.middle_name, r.suffix].filter(Boolean).join(", ")
                : `Rep #${t.supplier_representative_id ?? "—"}`;

            return {
                ...t,
                supplier_name: supplierLabel,
                representative_name: repLabel,
            };
        });

        return NextResponse.json({ data: enriched }, { status: 200 });
    } catch (err: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(err?.message ?? err) },
            { status: 500 }
        );
    }
}
