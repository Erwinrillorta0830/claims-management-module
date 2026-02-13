import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

const BALANCE_TYPE_COLLECTION = "balance_type";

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

        const params = new URLSearchParams();
        params.set("limit", String(Math.max(50, ids.length)));
        params.set("fields", "id,balance_name");
        params.set("filter[id][_in]", ids.join(","));

        const { res, json } = await directusFetch(`/items/${BALANCE_TYPE_COLLECTION}?${params.toString()}`);

        if (!res.ok) {
            return NextResponse.json(
                { error: "Directus error", details: typeof json === "string" ? json : JSON.stringify(json) },
                { status: res.status }
            );
        }

        const rows = (json?.data ?? []) as any[];

        const data = rows.map((r) => ({
            id: Number(r?.id),
            balance_name: r?.balance_name ?? null,
        }));

        return NextResponse.json({ data }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
