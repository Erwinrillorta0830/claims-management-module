import { NextRequest, NextResponse } from "next/server";
import { directusFetch } from "@/app/api/_utils/directus";

/**
 * Your relation in other code uses: customer_id.customer_name
 * So this is likely correct — but the code/shortcut fields are unknown.
 */
const CUSTOMER_COLLECTION = "customer";

function safeStr(v: unknown) {
    return typeof v === "string" ? v : v == null ? "" : String(v);
}

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const q = (searchParams.get("q") ?? "").trim();

        if (!q) return NextResponse.json({ data: [] }, { status: 200 });

        const params = new URLSearchParams();
        params.set("limit", "50");
        params.set("sort", "customer_name");

        /**
         * ✅ Key fix:
         * `search` performs a broad match without you needing to know the exact field name.
         */
        params.set("search", q);

        /**
         * Return best-effort fields (some may not exist in your schema; that’s OK).
         * Directus will ignore unknown fields *only if they exist*? (depends on config),
         * but usually it will error if field doesn't exist.
         *
         * So we keep it conservative: only request fields you are sure exist.
         * From your other code: customer_name is sure.
         */
        params.set("fields", "id,customer_name");

        const { res, json } = await directusFetch(
            `/items/${CUSTOMER_COLLECTION}?${params.toString()}`
        );

        if (!res.ok) {
            return NextResponse.json(
                { error: "Directus error", details: typeof json === "string" ? json : JSON.stringify(json) },
                { status: res.status }
            );
        }

        const rows = (json?.data ?? []) as any[];

        const data = rows
            .map((r) => {
                const id = Number(r?.id);
                const name = safeStr(r?.customer_name).trim();
                return { id, label: name || `Customer #${id}` };
            })
            .filter((x) => Number.isFinite(x.id));

        return NextResponse.json({ data }, { status: 200 });
    } catch (e: any) {
        return NextResponse.json(
            { error: "Unexpected error", details: String(e?.message ?? e) },
            { status: 500 }
        );
    }
}
