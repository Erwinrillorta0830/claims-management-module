// src/modules/supply-chain-management/product-pricing-management/product-pricing/components/PricingMatrixView.tsx
"use client";

import * as React from "react";
import { toast } from "sonner";

import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import { useLookups } from "../hooks/useLookups";
import { usePriceTypes } from "../hooks/usePriceTypes";
import { usePricingMatrix } from "../hooks/usePricingMatrix";

import PricingFiltersBar from "./PricingFiltersBar";
import PricingTable from "./PricingTable";
import BulkSaveBar from "./BulkSaveBar";

import * as api from "../providers/pricingApi";
import PrintPricingDialog from "./PrintPricingDialog";

function safeStr(v: any) {
    const s = String(v ?? "").trim();
    if (!s || s === "undefined" || s === "null") return "";
    return s;
}

function toBool01(v: any, default01: "0" | "1") {
    const s = safeStr(v);
    if (!s) return default01;
    return s === "1" ? "1" : "0";
}

function toMap<T extends Record<string, any>>(arr: T[], idKey: keyof T, labelKey: keyof T) {
    const m = new Map<number, string>();
    for (const x of arr) {
        const id = Number(x[idKey]);
        const label = String(x[labelKey] ?? "");
        if (Number.isFinite(id) && label) m.set(id, label);
    }
    return m;
}

function getIds(filters: any, arrayKey: string, singleKey: string): string[] {
    const arr = filters?.[arrayKey];
    if (Array.isArray(arr)) return arr.filter(Boolean).map(String);
    const single = safeStr(filters?.[singleKey]);
    return single ? [single] : [];
}

function labelListFromIds(ids: string[], byId: Map<number, string>) {
    const out: string[] = [];
    for (const raw of ids) {
        const id = Number(raw);
        out.push(Number.isFinite(id) ? byId.get(id) ?? raw : raw);
    }
    return out.filter(Boolean);
}

function buildFiltersText(args: {
    filters: any;
    categoriesById: Map<number, string>;
    brandsById: Map<number, string>;
    unitsById: Map<number, string>;
    suppliersById: Map<number, string>;
}) {
    const { filters, categoriesById, brandsById, unitsById, suppliersById } = args;

    const parts: string[] = [];

    const q = safeStr(filters?.q);

    const categoryIds = getIds(filters, "category_ids", "category_id");
    const brandIds = getIds(filters, "brand_ids", "brand_id");
    const unitIds = getIds(filters, "unit_ids", "unit_id");
    const supplierIds = getIds(filters, "supplier_ids", "supplier_id");

    const supplierScope = (safeStr(filters?.supplier_scope) || "ALL") as "ALL" | "LINKED_ONLY";

    const activeOnly = toBool01(filters?.active_only, "1") === "1";
    const missingTier = toBool01(filters?.missing_tier, "0") === "1";

    if (q) parts.push(`Search: ${q}`);

    if (categoryIds.length) {
        const names = labelListFromIds(categoryIds, categoriesById);
        parts.push(`Categories: ${names.join(", ")}`);
    }

    if (brandIds.length) {
        const names = labelListFromIds(brandIds, brandsById);
        parts.push(`Brands: ${names.join(", ")}`);
    }

    if (unitIds.length) {
        const names = labelListFromIds(unitIds, unitsById);
        parts.push(`Units: ${names.join(", ")}`);
    }

    if (supplierIds.length) {
        const names = labelListFromIds(supplierIds, suppliersById);
        parts.push(`Suppliers: ${names.join(", ")}`);
    }

    if (supplierIds.length && supplierScope === "LINKED_ONLY") parts.push("Scope: Linked Only");
    if (activeOnly) parts.push("Active Only");
    if (missingTier) parts.push("Missing Tier");

    return parts.join(" • ");
}

function uniqNumSetFromRows(rows: any[], key: string) {
    const s = new Set<number>();
    for (const r of rows) {
        const v = Number(r?.display?.[key] ?? r?.[key]);
        if (!Number.isNaN(v) && v > 0) s.add(v);
    }
    return s;
}

function sameStringArray(a: string[], b: string[]) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (String(a[i]) !== String(b[i])) return false;
    return true;
}

export default function PricingMatrixView() {
    const lookups = useLookups();
    const pt = usePriceTypes();

    const categoriesById = React.useMemo(
        () => toMap(lookups.categories, "category_id", "category_name"),
        [lookups.categories],
    );

    const brandsById = React.useMemo(() => toMap(lookups.brands, "brand_id", "brand_name"), [lookups.brands]);

    const unitsById = React.useMemo(() => {
        const m = new Map<number, string>();
        for (const u of lookups.units) {
            const id = Number((u as any).unit_id);
            const label = ((u as any).unit_shortcut ?? (u as any).unit_name ?? "").toString();
            if (Number.isFinite(id) && label) m.set(id, label);
        }
        return m;
    }, [lookups.units]);

    const suppliersById = React.useMemo(() => {
        const m = new Map<number, string>();
        for (const s of lookups.suppliers) {
            const id = Number((s as any).id);
            const shortcut = safeStr((s as any).supplier_shortcut);
            const name = safeStr((s as any).supplier_name);
            const label = shortcut ? `${shortcut} — ${name}` : name;
            if (Number.isFinite(id) && label) m.set(id, label);
        }
        return m;
    }, [lookups.suppliers]);

    const matrix = usePricingMatrix({
        categoriesById,
        brandsById,
        unitsById,
        unitsList: lookups.units,
        priceTypes: pt.priceTypes,
        updatedBy: null,
    });

    // -------------------------
    // ✅ Scoped lookups based on supplier selection (LINKED_ONLY)
    // -------------------------
    const selectedSupplierIds = React.useMemo(
        () => getIds(matrix.filters as any, "supplier_ids", "supplier_id"),
        [matrix.filters],
    );

    const supplierScope: "ALL" | "LINKED_ONLY" =
        (safeStr((matrix.filters as any)?.supplier_scope) as any) || "ALL";

    const supplierFilterActive = selectedSupplierIds.length > 0 && supplierScope === "LINKED_ONLY";

    const currentRows: any[] = Array.isArray((matrix as any).rows) ? (matrix as any).rows : [];

    const allowedCategoryIds = React.useMemo(() => {
        if (!supplierFilterActive) return null;
        return uniqNumSetFromRows(currentRows, "product_category");
    }, [supplierFilterActive, currentRows]);

    const allowedBrandIds = React.useMemo(() => {
        if (!supplierFilterActive) return null;
        return uniqNumSetFromRows(currentRows, "product_brand");
    }, [supplierFilterActive, currentRows]);

    const allowedUnitIds = React.useMemo(() => {
        if (!supplierFilterActive) return null;

        const s = new Set<number>();
        for (const r of currentRows) {
            const by = r?.variantsByUnitId;
            if (by && typeof by === "object") {
                for (const k of Object.keys(by)) {
                    const id = Number(k);
                    if (!Number.isNaN(id) && id > 0) s.add(id);
                }
            }
        }

        if (s.size === 0) {
            const fallback = uniqNumSetFromRows(currentRows, "unit_of_measurement");
            for (const id of fallback) s.add(id);
        }

        return s;
    }, [supplierFilterActive, currentRows]);

    const scopedCategories = React.useMemo(() => {
        if (!supplierFilterActive || !allowedCategoryIds) return lookups.categories;
        return (lookups.categories ?? []).filter((c) => allowedCategoryIds.has(Number((c as any).category_id)));
    }, [supplierFilterActive, allowedCategoryIds, lookups.categories]);

    const scopedBrands = React.useMemo(() => {
        if (!supplierFilterActive || !allowedBrandIds) return lookups.brands;
        return (lookups.brands ?? []).filter((b) => allowedBrandIds.has(Number((b as any).brand_id)));
    }, [supplierFilterActive, allowedBrandIds, lookups.brands]);

    const scopedUnits = React.useMemo(() => {
        if (!supplierFilterActive || !allowedUnitIds) return lookups.units;
        return (lookups.units ?? []).filter((u) => allowedUnitIds.has(Number((u as any).unit_id)));
    }, [supplierFilterActive, allowedUnitIds, lookups.units]);

    // ✅ SAFE sanitizer (prevents infinite loading loops)
    // - Only runs when:
    //   - supplier linked-only is active
    //   - NOT loading
    //   - rows exist (we have a real allowed set)
    // - Only updates filters if it would actually change them
    const sanitizeKeyRef = React.useRef<string>("");

    React.useEffect(() => {
        if (!supplierFilterActive) {
            sanitizeKeyRef.current = "";
            return;
        }
        if ((matrix as any).loading) return;
        if (!currentRows.length) return;
        if (!allowedCategoryIds || !allowedBrandIds || !allowedUnitIds) return;

        const key = `${selectedSupplierIds.join(",")}|${supplierScope}`;
        if (sanitizeKeyRef.current === key) return;

        const currentCat = getIds(matrix.filters as any, "category_ids", "category_id");
        const currentBrand = getIds(matrix.filters as any, "brand_ids", "brand_id");
        const currentUnit = getIds(matrix.filters as any, "unit_ids", "unit_id");

        const nextCat = currentCat.filter((id) => allowedCategoryIds.has(Number(id)));
        const nextBrand = currentBrand.filter((id) => allowedBrandIds.has(Number(id)));
        const nextUnit = currentUnit.filter((id) => allowedUnitIds.has(Number(id)));

        const willChange =
            !sameStringArray(currentCat, nextCat) ||
            !sameStringArray(currentBrand, nextBrand) ||
            !sameStringArray(currentUnit, nextUnit);

        sanitizeKeyRef.current = key;

        if (!willChange) return;

        matrix.setFilters((p: any) => {
            const next = { ...p };
            next.category_ids = nextCat;
            next.brand_ids = nextBrand;
            next.unit_ids = nextUnit;

            if ("category_id" in next) next.category_id = "";
            if ("brand_id" in next) next.brand_id = "";
            if ("unit_id" in next) next.unit_id = "";

            return next;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        supplierFilterActive,
        supplierScope,
        selectedSupplierIds.join(","),
        (matrix as any).loading,
        currentRows.length,
        allowedCategoryIds,
        allowedBrandIds,
        allowedUnitIds,
    ]);

    // -------------------------
    // Print dialog state
    // -------------------------
    const [printOpen, setPrintOpen] = React.useState(false);
    const [printRows, setPrintRows] = React.useState<any[]>([]);
    const [printFiltersText, setPrintFiltersText] = React.useState("");
    const [printGeneratedAt, setPrintGeneratedAt] = React.useState("");

    const openPrint = React.useCallback(async () => {
        try {
            const f: any = matrix.filters;

            const q = safeStr(f.q) || undefined;

            const category_ids = getIds(f, "category_ids", "category_id");
            const brand_ids = getIds(f, "brand_ids", "brand_id");
            const unit_ids = getIds(f, "unit_ids", "unit_id");
            const supplier_ids = getIds(f, "supplier_ids", "supplier_id");
            const supplier_scope = (safeStr(f.supplier_scope) || "ALL") as "ALL" | "LINKED_ONLY";

            const res = await api.getPrintProducts({
                q,
                category_ids: category_ids.length ? category_ids.join(",") : undefined,
                brand_ids: brand_ids.length ? brand_ids.join(",") : undefined,
                unit_ids: unit_ids.length ? unit_ids.join(",") : undefined,
                supplier_ids: supplier_ids.length ? supplier_ids.join(",") : undefined,
                supplier_scope,
                active_only: toBool01(f.active_only, "1"),
                missing_tier: toBool01(f.missing_tier, "0"),
            } as any);

            const resolvedFiltersText = buildFiltersText({
                filters: matrix.filters,
                categoriesById,
                brandsById,
                unitsById,
                suppliersById,
            });

            const now = new Date();
            setPrintGeneratedAt(`${now.toLocaleDateString()} ${now.toLocaleTimeString()}`);
            setPrintFiltersText(resolvedFiltersText);
            setPrintRows(res.data ?? []);
            setPrintOpen(true);
        } catch (e: any) {
            toast.error(e?.message ?? "Failed to open print editor");
        }
    }, [matrix.filters, categoriesById, brandsById, unitsById, suppliersById]);

    React.useEffect(() => {
        if (lookups.error) toast.error(lookups.error);
        if (pt.error) toast.error(pt.error);
    }, [lookups.error, pt.error]);

    if (lookups.loading || pt.loading) {
        return (
            <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <PricingFiltersBar
                filters={matrix.filters}
                setFilters={matrix.setFilters}
                resetFilters={matrix.resetFilters}
                categories={scopedCategories}
                brands={scopedBrands}
                units={scopedUnits}
                suppliers={lookups.suppliers}
            />

            <Separator />

            <BulkSaveBar
                dirtyCount={matrix.dirtyCount}
                onSave={matrix.saveAll}
                onDiscard={matrix.discardAll}
                onRefresh={matrix.refresh}
                onPrint={openPrint}
                loading={(matrix as any).loading}
            />

            <PricingTable matrix={matrix} />

            <PrintPricingDialog
                open={printOpen}
                onOpenChange={setPrintOpen}
                rows={printRows as any}
                filtersText={printFiltersText}
                generatedAtText={printGeneratedAt}
                unitName={(id) => (id ? unitsById.get(Number(id)) ?? "" : "")}
                units={lookups.units as any}
            />
        </div>
    );
}
