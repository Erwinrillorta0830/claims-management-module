// src/modules/supply-chain-management/product-pricing-management/product-pricing/hooks/useLookups.ts
"use client";

import * as React from "react";
import type { Brand, Category, PricingFilters, Supplier, Unit } from "../types";
import * as api from "../providers/pricingApi";

function safeStr(v: any) {
    const s = String(v ?? "").trim();
    if (!s || s === "undefined" || s === "null") return "";
    return s;
}

function getIds(filters: any, arrayKey: string, singleKey: string): string[] {
    const arr = filters?.[arrayKey];
    if (Array.isArray(arr)) return arr.filter(Boolean).map(String);

    const single = safeStr(filters?.[singleKey]);
    return single ? [single] : [];
}

export function useLookups(filters?: Partial<PricingFilters>) {
    const [loading, setLoading] = React.useState(true);
    const [categories, setCategories] = React.useState<Category[]>([]);
    const [brands, setBrands] = React.useState<Brand[]>([]);
    const [units, setUnits] = React.useState<Unit[]>([]);
    const [suppliers, setSuppliers] = React.useState<Supplier[]>([]);
    const [error, setError] = React.useState<string | null>(null);

    // supplier selection (supports old + new)
    const supplierIds = React.useMemo(() => getIds(filters as any, "supplier_ids", "supplier_id"), [filters]);
    const supplierScope: "ALL" | "LINKED_ONLY" =
        (safeStr((filters as any)?.supplier_scope) as any) || "ALL";

    React.useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError(null);

                const res = await api.getLookups({
                    supplier_ids: supplierIds.length ? supplierIds.join(",") : "",
                    supplier_scope: supplierScope,
                });

                if (!mounted) return;

                setCategories(res.data.categories ?? []);
                setBrands(res.data.brands ?? []);
                setUnits(res.data.units ?? []);
                setSuppliers((res.data.suppliers ?? []) as any);
            } catch (e: any) {
                if (!mounted) return;
                setError(e?.message ?? "Failed to load lookups");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, [supplierIds.join(","), supplierScope]);

    return { loading, error, categories, brands, units, suppliers };
}
