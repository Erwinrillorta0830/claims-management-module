// src/modules/supply-chain-management/product-pricing-management/product-pricing/hooks/usePricingMatrix.ts
"use client";

import * as React from "react";
import { toast } from "sonner";

import type { MatrixRow, PricingFilters, ProductTierKey, Unit, ProductRow, VariantCell } from "../types";
import * as api from "../providers/pricingApi";
import { TIERS } from "../utils/constants";
import { clampMoney, toNumberOrNull } from "../utils/format";
import { pivotPrices, buildTierIdMap } from "../utils/pivot";
import { validatePrice } from "../utils/validators";

type DirtyKey = `${number}:${ProductTierKey}`;

const defaultFilters: PricingFilters = {
    q: "",
    category_ids: [],
    brand_ids: [],
    unit_ids: [],
    supplier_ids: [],
    supplier_scope: "ALL",
    active_only: true,
    missing_tier: false,
};

export function usePricingMatrix(args: {
    categoriesById: Map<number, string>;
    brandsById: Map<number, string>;
    unitsById: Map<number, string>;
    unitsList?: Unit[];
    priceTypes: { price_type_id: number; price_type_name: string }[];
    updatedBy?: number | null;
}) {
    const { categoriesById, brandsById, unitsById, unitsList = [], priceTypes } = args;

    const tierIdMap = React.useMemo(() => buildTierIdMap(priceTypes as any), [priceTypes]);

    const [filters, setFilters] = React.useState<PricingFilters>(defaultFilters);

    const [page, setPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(50);

    const [loading, setLoading] = React.useState(false);
    const [rows, setRows] = React.useState<MatrixRow[]>([]);
    const [meta, setMeta] = React.useState<any>(null);

    const [usedUnits, setUsedUnits] = React.useState<Unit[]>([]);

    const [dirty, setDirty] = React.useState<Map<DirtyKey, number | null>>(new Map());
    const [dirtyErrors, setDirtyErrors] = React.useState<Map<DirtyKey, string>>(new Map());

    // ✅ reset to page 1 when filters change (important for server paging)
    React.useEffect(() => {
        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        filters.q,
        filters.supplier_scope,
        filters.active_only,
        filters.missing_tier,
        JSON.stringify(filters.category_ids ?? []),
        JSON.stringify(filters.brand_ids ?? []),
        JSON.stringify(filters.unit_ids ?? []),
        JSON.stringify(filters.supplier_ids ?? []),
    ]);

    const refresh = React.useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.getProducts({
                q: filters.q || undefined,

                category_ids: filters.category_ids.length ? filters.category_ids.join(",") : undefined,
                brand_ids: filters.brand_ids.length ? filters.brand_ids.join(",") : undefined,
                unit_ids: filters.unit_ids.length ? filters.unit_ids.join(",") : undefined,

                supplier_ids: filters.supplier_ids.length ? filters.supplier_ids.join(",") : undefined,
                supplier_scope: filters.supplier_scope,

                active_only: filters.active_only ? "1" : "0",
                missing_tier: filters.missing_tier ? "1" : "0",

                page: String(page),
                page_size: String(pageSize), // ✅ groups per page
            });

            const products: ProductRow[] = res.data ?? [];
            setMeta(res.meta);

            // used units from current result set
            const unitIds = new Set<number>();
            for (const p of products) {
                const uom = (p as any).unit_of_measurement;
                if (uom && Number.isFinite(uom)) unitIds.add(Number(uom));
            }

            const used = unitsList
                .filter((u) => unitIds.has(Number(u.unit_id)))
                .sort((a, b) => (Number(a.order ?? 0) - Number(b.order ?? 0)) || unitLabel(a).localeCompare(unitLabel(b)));

            const usedFallback: Unit[] = Array.from(unitIds).map((id) => ({
                unit_id: id,
                unit_name: unitsById.get(id) ?? null,
                unit_shortcut: unitsById.get(id) ?? null,
            }));

            setUsedUnits(used.length ? used : usedFallback);

            // prices per VARIANT product_id
            const priceRes = await api.getPricesForProducts(products.map((p) => (p as any).product_id));
            const priceMap = pivotPrices(priceTypes as any, priceRes.data ?? []);

            // ✅ group by server-stable group id first
            const groups = new Map<number, ProductRow[]>();
            for (const p of products) {
                const g =
                    Number((p as any).__group_id) ||
                    Number((p as any).parent_id ?? (p as any).product_id);

                if (!Number.isFinite(g) || g <= 0) continue;

                if (!groups.has(g)) groups.set(g, []);
                groups.get(g)!.push(p);
            }

            const assembled: MatrixRow[] = [];

            for (const [groupId, variants] of groups.entries()) {
                const display =
                    variants.find((v) => Number((v as any).product_id) === Number(groupId)) ??
                    variants.find((v) => (v as any).parent_id == null) ??
                    variants[0];

                const cat = (display as any).product_category ? categoriesById.get((display as any).product_category) ?? null : null;
                const br = (display as any).product_brand ? brandsById.get((display as any).product_brand) ?? null : null;

                const variantsByUnitId: Record<number, VariantCell> = {};

                for (const v of variants) {
                    const uomId = (v as any).unit_of_measurement ? Number((v as any).unit_of_measurement) : null;
                    if (!uomId) continue;

                    const piv = priceMap.get((v as any).product_id) ?? { A: null, B: null, C: null, D: null, E: null };

                    variantsByUnitId[uomId] = {
                        product: v,
                        tiers: { ...piv },
                    };
                }

                assembled.push({
                    group_id: groupId,
                    display,
                    variantsByUnitId,
                    category_name: cat,
                    brand_name: br,
                });
            }

            // (optional) keep alphabetical inside page
            assembled.sort((a, b) =>
                String((a.display as any).product_name ?? "").localeCompare(String((b.display as any).product_name ?? "")),
            );

            setRows(assembled);
        } finally {
            setLoading(false);
        }
    }, [filters, page, pageSize, categoriesById, brandsById, unitsById, unitsList, priceTypes]);

    React.useEffect(() => {
        refresh().catch((e) => toast.error(e?.message ?? "Failed to load pricing matrix"));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refresh]);

    function setCell(productId: number, tier: ProductTierKey, raw: any) {
        const key: DirtyKey = `${productId}:${tier}`;
        const v = clampMoney(toNumberOrNull(raw));

        const err = validatePrice(v);

        setDirty((prev) => {
            const next = new Map(prev);
            next.set(key, v);
            return next;
        });

        setDirtyErrors((prev) => {
            const next = new Map(prev);
            if (err) next.set(key, err);
            else next.delete(key);
            return next;
        });
    }

    function getCellValue(productId: number, tier: ProductTierKey, base: number | null) {
        const key: DirtyKey = `${productId}:${tier}`;
        if (dirty.has(key)) return dirty.get(key) ?? null;
        return base;
    }

    function isDirty(productId: number, tier: ProductTierKey) {
        return dirty.has(`${productId}:${tier}` as DirtyKey);
    }

    function getError(productId: number, tier: ProductTierKey) {
        return dirtyErrors.get(`${productId}:${tier}` as DirtyKey) ?? null;
    }

    async function saveAll() {
        if (dirtyErrors.size > 0) {
            toast.error("Please fix validation errors before submitting.");
            return;
        }
        if (dirty.size === 0) {
            toast.message("No changes to submit.");
            return;
        }

        const requests: { product_id: number; price_type_id: number; proposed_price: number }[] = [];

        for (const [k, price] of dirty.entries()) {
            const [pidStr, tier] = k.split(":") as [string, ProductTierKey];
            const productId = Number(pidStr);
            const priceTypeId = tierIdMap.get(tier);
            if (!priceTypeId) continue;

            const proposed = Number(price);
            if (!Number.isFinite(proposed)) continue;

            requests.push({ product_id: productId, price_type_id: priceTypeId, proposed_price: proposed });
        }

        if (requests.length === 0) {
            toast.error("No valid changes to submit.");
            return;
        }

        try {
            const res = await api.createPriceChangeRequests(requests);

            const parts: string[] = [];
            parts.push(`Submitted ${res.created ?? 0} request(s).`);
            if ((res.skipped_existing_pending ?? 0) > 0) parts.push(`Skipped (existing pending): ${res.skipped_existing_pending}`);
            if ((res.skipped_duplicates ?? 0) > 0) parts.push(`Skipped (duplicates): ${res.skipped_duplicates}`);

            toast.success(parts.join(" "));

            setDirty(new Map());
            setDirtyErrors(new Map());

            await refresh();
        } catch (e: any) {
            toast.error(e?.message ?? "Failed to submit requests");
        }
    }

    function discardAll() {
        setDirty(new Map());
        setDirtyErrors(new Map());
    }

    function resetFilters() {
        setFilters(defaultFilters);
        setPage(1);
    }

    return {
        TIERS,
        loading,
        rows,
        meta,
        usedUnits,
        priceTypes,

        filters,
        setFilters,
        resetFilters,

        page,
        setPage,
        pageSize,
        setPageSize,

        setCell,
        getCellValue,
        isDirty,
        getError,

        dirtyCount: dirty.size,
        saveAll,
        discardAll,

        refresh,
    };
}

function unitLabel(u: Unit) {
    return (u.unit_shortcut ?? u.unit_name ?? "").toString();
}
