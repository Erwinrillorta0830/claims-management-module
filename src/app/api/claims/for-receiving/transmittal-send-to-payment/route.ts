// src/app/api/claims/for-receiving/transmittal-send-to-payment/route.ts
import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

const TRANSMITTAL_COLLECTION = "claims_transmittal";
const DETAILS_COLLECTION = "claims_transmittal_details";
const SUPPLIERS_COLLECTION = "suppliers";
const REPS_COLLECTION = "suppliers_representative";

async function directusJson(path: string, init?: RequestInit) {
    const { res, json } = await directusFetch(path, init);
    if (!res.ok) {
        throw new Error(
            typeof json === "string" ? json : JSON.stringify(json ?? {})
        );
    }
    return json;
}

/**
 * Decode JWT payload (NO VERIFY) and extract numeric userId from `sub`.
 */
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

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const q = (searchParams.get("q") ?? "").trim();
        const supplierId = (searchParams.get("supplier_id") ?? "").trim();

        // 1) fetch transmittals (FOR RECEIVING)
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

        params.set("filter[status][_eq]", "FOR RECEIVING");

        if (supplierId && !Number.isNaN(Number(supplierId))) {
            params.set("filter[supplier_id][_eq]", supplierId);
        }

        if (q) {
            params.set("filter[_or][0][transmittal_no][_icontains]", q);
            params.set("filter[_or][1][status][_icontains]", q);
        }

        const listJson = await directusJson(`/items/${TRANSMITTAL_COLLECTION}?${params.toString()}`);
        const rows = (listJson?.data ?? []) as any[];

        // 2) batch fetch supplier + rep labels
        const supplierIds = Array.from(new Set(rows.map((r) => Number(r.supplier_id)).filter(Boolean)));
        const repIds = Array.from(new Set(rows.map((r) => Number(r.supplier_representative_id)).filter(Boolean)));

        const supplierMap = new Map<number, any>();
        const repMap = new Map<number, any>();

        if (supplierIds.length) {
            const sp = new URLSearchParams();
            sp.set("limit", String(Math.max(20, supplierIds.length)));
            sp.set("fields", "id,supplier_name,supplier_shortcut");
            sp.set("filter[id][_in]", supplierIds.join(","));
            const supJson = await directusJson(`/items/${SUPPLIERS_COLLECTION}?${sp.toString()}`);
            (supJson?.data ?? []).forEach((s: any) => supplierMap.set(Number(s.id), s));
        }

        if (repIds.length) {
            const rp = new URLSearchParams();
            rp.set("limit", String(Math.max(20, repIds.length)));
            rp.set("fields", "id,first_name,last_name,middle_name,suffix,supplier_id");
            rp.set("filter[id][_in]", repIds.join(","));
            const repJson = await directusJson(`/items/${REPS_COLLECTION}?${rp.toString()}`);
            (repJson?.data ?? []).forEach((r: any) => repMap.set(Number(r.id), r));
        }

        // 3) batch compute ccm_count (groupBy + aggregate)
        const idList = rows.map((r) => Number(r.id)).filter(Boolean);
        const countMap = new Map<number, number>();

        if (idList.length) {
            const cp = new URLSearchParams();
            cp.set("filter[claims_transmittal_id][_in]", idList.join(","));
            cp.set("aggregate[count]", "id");
            cp.append("groupBy[]", "claims_transmittal_id");
            cp.set("fields", "claims_transmittal_id"); // ensure group field is present

            // Directus returns grouped data; shape can vary by adapter.
            // We'll parse defensively.
            const countJson = await directusJson(`/items/${DETAILS_COLLECTION}?${cp.toString()}`);
            const grouped = (countJson?.data ?? []) as any[];
            grouped.forEach((g: any) => {
                const tid = Number(g?.claims_transmittal_id);
                const c = Number(g?.count?.id ?? g?.count ?? 0);
                if (Number.isFinite(tid)) countMap.set(tid, Number.isFinite(c) ? c : 0);
            });
        }

        const enriched = rows.map((t) => {
            const s = supplierMap.get(Number(t.supplier_id));
            const r = repMap.get(Number(t.supplier_representative_id));

            const supplierLabel = s
                ? s.supplier_shortcut
                    ? `${s.supplier_name} (${s.supplier_shortcut})`
                    : String(s.supplier_name)
                : null;

            const repLabel = r
                ? [r.first_name, r.middle_name, r.last_name, r.suffix].filter(Boolean).join(" ")
                : null;

            return {
                ...t,
                supplier_name: supplierLabel,
                representative_name: repLabel,
                ccm_count: countMap.get(Number(t.id)) ?? 0,
            };
        });

        return NextResponse.json({ data: enriched }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const userId = decodeUserIdFromJwtCookie(req);
        if (!userId) {
            return NextResponse.json(
                { error: "Unauthorized (missing/invalid token)" },
                { status: 401 }
            );
        }

        const body = (await req.json()) as { transmittal_id?: number };
        const transmittal_id = Number(body.transmittal_id);

        if (!transmittal_id || Number.isNaN(transmittal_id)) {
            return NextResponse.json({ error: "transmittal_id is required" }, { status: 400 });
        }

        await directusJson(`/items/${TRANSMITTAL_COLLECTION}/${transmittal_id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                status: "FOR PAYMENT",
                updated_by: userId,
            }),
        });

        return NextResponse.json({ data: { ok: true } }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
