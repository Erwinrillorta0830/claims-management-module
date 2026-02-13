import type { PriceChangeRequestRow } from "../types";

export function productLabel(r: PriceChangeRequestRow) {
    const p: any = r.product_id;
    if (typeof p === "object" && p) {
        const code = (p.product_code ?? "").toString();
        const name = (p.product_name ?? "").toString();
        return [code, name].filter(Boolean).join(" - ");
    }
    return `Product #${r.product_id}`;
}

export function priceTypeLabel(r: PriceChangeRequestRow) {
    const pt: any = r.price_type_id;
    if (typeof pt === "object" && pt) return (pt.price_type_name ?? `#${pt.price_type_id}`).toString();
    return `#${r.price_type_id}`;
}
