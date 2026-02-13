import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const DIRECTUS_STATIC_TOKEN = process.env.DIRECTUS_STATIC_TOKEN;

function authHeaders(req: NextRequest) {
    const cookieToken = req.cookies.get("vos_access_token")?.value;
    const token = DIRECTUS_STATIC_TOKEN || cookieToken;

    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (token) h["Authorization"] = `Bearer ${token}`;
    return h;
}

async function directus(req: NextRequest, path: string) {
    if (!DIRECTUS_URL) throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");

    const r = await fetch(`${DIRECTUS_URL}${path}`, {
        headers: authHeaders(req),
        cache: "no-store",
    });

    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
        return { __directus_error__: true, status: r.status, body: j };
    }
    return j;
}

function safeStr(v: unknown) {
    return typeof v === "string" ? v : v == null ? "" : String(v);
}
function safeNum(v: unknown, fallback = 0) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : fallback;
}
function joinName(parts: Array<unknown>) {
    return parts
        .map((p) => (typeof p === "string" ? p.trim() : ""))
        .filter(Boolean)
        .join(" ");
}
function normalizeStatus(v: unknown) {
    return safeStr(v).trim().toUpperCase();
}

function isTruthyBit(v: unknown) {
    if (v === true) return true;
    if (v === false) return false;
    if (typeof v === "number") return v === 1;
    if (typeof v === "string") {
        const s = v.trim().toLowerCase();
        return s === "1" || s === "true" || s === "yes";
    }

    if (v && typeof v === "object") {
        const anyV = v as any;
        if (anyV?.type === "Buffer" && Array.isArray(anyV?.data)) {
            return anyV.data[0] === 1;
        }
        if (Array.isArray(anyV)) {
            return anyV[0] === 1;
        }
    }

    return false;
}

const REPRESENTATIVES = "suppliers_representative";

async function fetchIsClaimedMap(req: NextRequest, memoIds: number[]) {
    const uniq = Array.from(new Set(memoIds)).filter((n) => Number.isFinite(n) && n > 0);
    const map = new Map<number, boolean>();
    if (!uniq.length) return map;

    const qs = new URLSearchParams();
    qs.set("limit", String(Math.max(200, uniq.length)));
    qs.set("fields", "id,isClaimed");
    qs.set("filter[id][_in]", uniq.join(","));

    const raw = await directus(req, `/items/customers_memo?${qs.toString()}`);
    if ((raw as any)?.__directus_error__) {
        return map;
    }

    const rows = ((raw as any)?.data ?? []) as any[];
    for (const r of rows) {
        const id = Number(r?.id);
        if (!Number.isFinite(id) || id <= 0) continue;
        map.set(id, isTruthyBit(r?.isClaimed));
    }

    return map;
}

// GET /api/fm/claims/transmittal-history?q=&status=&date_from=&date_to=&page=&limit=
export async function GET(req: NextRequest) {
    try {
        const url = new URL(req.url);

        const q = (url.searchParams.get("q") ?? "").trim();
        const statusRaw = (url.searchParams.get("status") ?? "").trim();
        const dateFrom = (url.searchParams.get("date_from") ?? "").trim();
        const dateTo = (url.searchParams.get("date_to") ?? "").trim();

        const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
        const limit = Math.min(100, Math.max(10, Number(url.searchParams.get("limit") ?? 25)));
        const offset = (page - 1) * limit;

        const TRANSMITTAL = "claims_transmittal";
        const filter: any = {};
        const and: any[] = [];

        if (statusRaw) {
            const statuses = statusRaw
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);

            if (statuses.length === 1) and.push({ status: { _eq: statuses[0] } });
            else if (statuses.length > 1) and.push({ status: { _in: statuses } });
        }

        if (dateFrom) and.push({ created_at: { _gte: dateFrom } });
        if (dateTo) and.push({ created_at: { _lte: dateTo } });

        if (q) {
            and.push({
                _or: [{ transmittal_no: { _contains: q } }, { supplier_id: { supplier_name: { _contains: q } } }],
            });
        }

        if (and.length) filter._and = and;

        const transmittalFields = [
            "id",
            "transmittal_no",
            "supplier_id.id",
            "supplier_id.supplier_name",
            "supplier_id.supplier_shortcut",
            "supplier_representative_id",
            "total_amount",
            "status",
            "created_at",
            "updated_at",
        ].join(",");

        const qs1 = new URLSearchParams();
        if (Object.keys(filter).length) qs1.set("filter", JSON.stringify(filter));
        qs1.set("fields", transmittalFields);
        qs1.set("sort", "-created_at");
        qs1.set("limit", String(limit));
        qs1.set("offset", String(offset));
        qs1.set("meta", "filter_count");

        const raw1 = await directus(req, `/items/${TRANSMITTAL}?${qs1.toString()}`);
        if ((raw1 as any)?.__directus_error__) {
            const err = raw1 as any;
            return NextResponse.json(
                { error: "Directus request failed", details: err.body },
                { status: err.status || 500 }
            );
        }

        const headers = ((raw1 as any)?.data ?? []) as any[];
        const meta = (raw1 as any)?.meta ?? null;
        const total = Number(meta?.filter_count ?? 0);

        const ids = headers.map((t) => t?.id).filter((x) => typeof x === "number");

        if (!ids.length) {
            return NextResponse.json(
                { data: [], meta, total, page, pageSize: limit },
                { status: 200 }
            );
        }

        const repIds = Array.from(
            new Set(headers.map((t) => t?.supplier_representative_id).filter((x) => typeof x === "number"))
        ) as number[];

        const repsById = new Map<number, { id: number; full_name: string }>();

        if (repIds.length) {
            const repFilter = { id: { _in: repIds } };
            const repFields = ["id", "first_name", "middle_name", "last_name", "suffix"].join(",");

            const qsRep = new URLSearchParams();
            qsRep.set("filter", JSON.stringify(repFilter));
            qsRep.set("fields", repFields);
            qsRep.set("limit", "10000");

            const rawRep = await directus(req, `/items/${REPRESENTATIVES}?${qsRep.toString()}`);
            if ((rawRep as any)?.__directus_error__) {
                const err = rawRep as any;
                return NextResponse.json(
                    { error: "Directus request failed", details: err.body },
                    { status: err.status || 500 }
                );
            }

            const reps = ((rawRep as any)?.data ?? []) as any[];
            for (const r of reps) {
                const fullName = joinName([r?.first_name, r?.middle_name, r?.last_name, r?.suffix]);
                repsById.set(r.id, { id: r.id, full_name: fullName || `Representative #${r.id}` });
            }
        }

        const DETAILS = "claims_transmittal_details";
        const detailsFilter = { claims_transmittal_id: { _in: ids } };

        const detailFields = [
            "id",
            "claims_transmittal_id",
            "amount",
            "received_at",
            "remarks",
            "customer_memo_id.id",
            "customer_memo_id.memo_number",
            "customer_memo_id.reason",
            "customer_memo_id.amount",
        ].join(",");

        const qs2 = new URLSearchParams();
        qs2.set("filter", JSON.stringify(detailsFilter));
        qs2.set("fields", detailFields);
        qs2.set("limit", "10000");
        qs2.set("sort", "id");

        const raw2 = await directus(req, `/items/${DETAILS}?${qs2.toString()}`);
        if ((raw2 as any)?.__directus_error__) {
            const err = raw2 as any;
            return NextResponse.json(
                { error: "Directus request failed", details: err.body },
                { status: err.status || 500 }
            );
        }

        const detailsRows = ((raw2 as any)?.data ?? []) as any[];

        const memoIds: number[] = [];
        for (const d of detailsRows) {
            const memoObj = d?.customer_memo_id;
            const memoId = typeof memoObj === "object" ? Number(memoObj?.id) : Number(d?.customer_memo_id);
            if (Number.isFinite(memoId) && memoId > 0) memoIds.push(memoId);
        }

        const isClaimedMap = await fetchIsClaimedMap(req, memoIds);

        const byTrnId = new Map<number, any[]>();
        for (const d of detailsRows) {
            const trnId = d?.claims_transmittal_id;
            if (typeof trnId !== "number") continue;
            const arr = byTrnId.get(trnId) ?? [];
            arr.push(d);
            byTrnId.set(trnId, arr);
        }

        const normalized = headers.map((t) => {
            const supplierObj = t?.supplier_id ?? null;

            const supplierName =
                safeStr(supplierObj?.supplier_name) ||
                (supplierObj?.id != null ? `Supplier #${supplierObj.id}` : "—");

            const repId = t?.supplier_representative_id;
            const representativeName =
                typeof repId === "number"
                    ? repsById.get(repId)?.full_name ?? `Representative #${repId}`
                    : "—";

            const statusNorm = normalizeStatus(t?.status);

            let details = (byTrnId.get(t.id) ?? []).map((d) => {
                const memo = d?.customer_memo_id ?? null;
                const memoId = Number(memo?.id ?? d?.customer_memo_id ?? 0);
                const claimed = isClaimedMap.get(memoId) ?? false;

                return {
                    id: d?.id,
                    customer_memo_id: memoId || null,
                    memo_number: safeStr(memo?.memo_number) || "—",
                    reason: memo?.reason ?? null,
                    amount: safeNum(d?.amount ?? memo?.amount ?? 0),
                    received_at: d?.received_at ?? null,
                    remarks: d?.remarks ?? null,
                    __isClaimed: claimed,
                };
            });

            if (statusNorm === "POSTED") {
                details = details.filter((x) => x.__isClaimed);
            }

            const cleanedDetails = details.map(({ __isClaimed, ...rest }) => rest);

            const headerTotal = safeNum(t?.total_amount, NaN);
            const finalTotal = Number.isFinite(headerTotal)
                ? headerTotal
                : cleanedDetails.reduce((sum: number, x: any) => sum + safeNum(x.amount), 0);

            return {
                id: t?.id,
                transmittal_no: t?.transmittal_no,

                supplier_id: supplierObj?.id ?? t?.supplier_id ?? null,
                supplier_name: supplierName,
                supplier_shortcut: supplierObj?.supplier_shortcut ?? null,

                supplier_representative_id: repId ?? null,
                representative_name: representativeName,

                created_at: t?.created_at,
                updated_at: t?.updated_at,
                status: safeStr(t?.status).trim() || "—",

                total_amount: finalTotal,
                ccm_count: cleanedDetails.length,
                details: cleanedDetails,
            };
        });

        return NextResponse.json(
            { data: normalized, meta, total, page, pageSize: limit },
            { status: 200 }
        );
    } catch (e: any) {
        return NextResponse.json(
            { error: "Server error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
