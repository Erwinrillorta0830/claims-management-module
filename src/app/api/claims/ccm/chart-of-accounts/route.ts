import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

const COA_COLLECTION = "chart_of_accounts";

function safeNum(v: unknown) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const idsRaw = (searchParams.get("ids") ?? "").trim();
        const idRaw = (searchParams.get("id") ?? "").trim();

        const ids = (idsRaw ? idsRaw : idRaw)
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) => safeNum(x))
            .filter((x): x is number => x != null);

        if (ids.length === 0) return NextResponse.json({ data: [] }, { status: 200 });

        // NOTE: your COA record shows `coa_id` as identifier.
        // We query by `coa_id` in case Directus primary key is `coa_id`.
        const params = new URLSearchParams();
        params.set("limit", String(Math.max(50, ids.length)));
        params.set("fields", "coa_id,account_title,gl_code");
        params.set("filter[coa_id][_in]", ids.join(","));

        const { res, json } = await directusFetch(`/items/${COA_COLLECTION}?${params.toString()}`);

        if (!res.ok) {
            return NextResponse.json(
                { error: "Directus error", details: typeof json === "string" ? json : JSON.stringify(json) },
                { status: res.status }
            );
        }

        const rows = (json?.data ?? []) as any[];

        const data = rows.map((r) => ({
            id: Number(r?.coa_id),
            account_title: r?.account_title ?? null,
            gl_code: r?.gl_code ?? null,
        }));

        return NextResponse.json({ data }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
