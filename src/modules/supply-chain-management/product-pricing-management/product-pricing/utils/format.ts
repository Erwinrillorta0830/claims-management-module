export function toNumberOrNull(v: any): number | null {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function formatPHP(amount: number | null): string {
    if (amount === null) return "—";
    return new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function clampMoney(v: number | null): number | null {
    if (v === null) return null;
    // Keep 2 decimals
    const rounded = Math.round(v * 100) / 100;
    return rounded;
}
