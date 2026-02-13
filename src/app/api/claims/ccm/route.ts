//src/app/api/claims/ccm/route.ts
import { NextResponse } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// ✅ Update these collection names if yours differ in Directus
const CCM_COLLECTION = "customers_memo";
const SUPPLIER_COLLECTION = "suppliers";
const CUSTOMER_COLLECTION = "customer";

function uniqNums(values: Array<number | null | undefined>) {
    return Array.from(
        new Set(values.filter((v): v is number => typeof v === "number" && Number.isFinite(v)))
    );
}

async function fetchDirectusItems<T>(
    collection: string,
    params: URLSearchParams
): Promise<{ data: T[]; meta?: any }> {
    if (!DIRECTUS_URL) throw new Error("DIRECTUS_URL is not set");

    const url = `${DIRECTUS_URL}/items/${collection}?${params.toString()}`;
    const res = await fetch(url, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Directus error (${collection}) ${res.status}: ${text}`);
    }

    return (await res.json()) as { data: T[]; meta?: any };
}

export async function GET(req: Request) {
    try {
        if (!DIRECTUS_URL) {
            return NextResponse.json({ error: "DIRECTUS_URL is not set" }, { status: 500 });
        }

        const { searchParams } = new URL(req.url);

        const q = (searchParams.get("q") ?? "").trim();
        const status = (searchParams.get("status") ?? "").trim();
        const supplierId = (searchParams.get("supplier_id") ?? "").trim();
        const customerId = (searchParams.get("customer_id") ?? "").trim();

        const pending = searchParams.get("pending"); // "1" | "0" | null
        const claimed = searchParams.get("claimed"); // "1" | "0" | null

        const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
        const pageSize = Math.min(100, Math.max(5, Number(searchParams.get("pageSize") ?? "20")));
        const offset = (page - 1) * pageSize;

        // --- Fetch CCM page ---
        const ccmParams = new URLSearchParams();
        ccmParams.set("limit", String(pageSize));
        ccmParams.set("offset", String(offset));
        ccmParams.set("sort", "-created_at");
        ccmParams.set("meta", "filter_count");

        ccmParams.set(
            "fields",
            [
                "id",
                "memo_number",
                "reason",
                "status",
                "amount",
                "applied_amount",
                "supplier_id",
                "customer_id",
                "salesman_id",
                "chart_of_account",
                "type",
                "customer_reference",
                "supplier_reference",
                "encoder_id",
                "isClaimed",
                "isPending",
                "created_at",
                "updated_at",
            ].join(",")
        );

        if (q) {
            ccmParams.set("filter[_or][0][memo_number][_icontains]", q);
            ccmParams.set("filter[_or][1][reason][_icontains]", q);
        }

        if (status) ccmParams.set("filter[status][_eq]", status);

        if (supplierId && !Number.isNaN(Number(supplierId))) {
            ccmParams.set("filter[supplier_id][_eq]", supplierId);
        }

        if (customerId && !Number.isNaN(Number(customerId))) {
            ccmParams.set("filter[customer_id][_eq]", customerId);
        }

        // NOTE: isPending looks Buffer-like in your sample.
        // This filter assumes it's stored as boolean or truthy in Directus.
        if (pending === "1") {
            ccmParams.set("filter[isPending][_eq]", "true");
        } else if (pending === "0") {
            ccmParams.set("filter[isPending][_eq]", "false");
        }

        if (claimed === "1") {
            ccmParams.set("filter[isClaimed][_eq]", "true");
        } else if (claimed === "0") {
            ccmParams.set("filter[isClaimed][_neq]", "true");
        }

        const ccmRes = await fetchDirectusItems<any>(CCM_COLLECTION, ccmParams);
        const ccmRows: any[] = ccmRes.data ?? [];

        // --- Enrich with supplier/customer names (batch fetch for ids in this page) ---
        const supplierIds = uniqNums(ccmRows.map((r) => (typeof r.supplier_id === "number" ? r.supplier_id : null)));
        const customerIds = uniqNums(ccmRows.map((r) => (typeof r.customer_id === "number" ? r.customer_id : null)));

        const supplierNameById = new Map<number, string>();
        const customerNameById = new Map<number, string>();

        if (supplierIds.length > 0) {
            const sp = new URLSearchParams();
            sp.set("fields", "id,supplier_name,supplier_shortcut");
            sp.set("limit", String(Math.min(500, supplierIds.length)));
            // Directus filter _in supports comma list
            sp.set("filter[id][_in]", supplierIds.join(","));

            const suppliersRes = await fetchDirectusItems<any>(SUPPLIER_COLLECTION, sp);
            for (const s of suppliersRes.data ?? []) {
                if (typeof s?.id === "number") {
                    supplierNameById.set(s.id, String(s.supplier_name ?? s.supplier_shortcut ?? `#${s.id}`));
                }
            }
        }

        if (customerIds.length > 0) {
            const cp = new URLSearchParams();
            cp.set("fields", "id,customer_name,customer_code,store_signage");
            cp.set("limit", String(Math.min(500, customerIds.length)));
            cp.set("filter[id][_in]", customerIds.join(","));

            const customersRes = await fetchDirectusItems<any>(CUSTOMER_COLLECTION, cp);
            for (const c of customersRes.data ?? []) {
                if (typeof c?.id === "number") {
                    // Prefer customer_name, fallback store_signage, then code/id
                    customerNameById.set(
                        c.id,
                        String(c.customer_name ?? c.store_signage ?? c.customer_code ?? `#${c.id}`)
                    );
                }
            }
        }

        const enriched = ccmRows.map((r) => {
            const sid = typeof r.supplier_id === "number" ? r.supplier_id : null;
            const cid = typeof r.customer_id === "number" ? r.customer_id : null;

            return {
                ...r,
                supplier_name: sid ? supplierNameById.get(sid) ?? null : null,
                customer_name: cid ? customerNameById.get(cid) ?? null : null,
            };
        });

        return NextResponse.json(
            {
                data: enriched,
                meta: ccmRes?.meta ?? {},
            },
            { status: 200 }
        );
    } catch (err: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(err?.message ?? err) },
            { status: 500 }
        );
    }
}
