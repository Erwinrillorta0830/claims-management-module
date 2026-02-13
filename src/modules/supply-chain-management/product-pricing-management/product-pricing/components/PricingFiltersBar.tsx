// src/modules/supply-chain-management/product-pricing-management/product-pricing/components/PricingFiltersBar.tsx
"use client";

import * as React from "react";

import type { Brand, Category, PricingFilters, Supplier, Unit } from "../types";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
    filters: PricingFilters;
    setFilters: React.Dispatch<React.SetStateAction<PricingFilters>>;
    resetFilters: () => void;

    categories: Category[];
    brands: Brand[];
    units: Unit[];
    suppliers: Supplier[];
};

function safeStr(v: any) {
    const s = String(v ?? "").trim();
    if (!s || s === "undefined" || s === "null") return "";
    return s;
}

function supplierText(s: Supplier) {
    const shortcut = safeStr((s as any).supplier_shortcut);
    const name = safeStr((s as any).supplier_name);
    if (!name) return `Supplier #${(s as any).id}`;
    return shortcut ? `${shortcut} — ${name}` : name;
}

function unitText(u: Unit) {
    const shortcut = safeStr((u as any).unit_shortcut);
    const name = safeStr((u as any).unit_name);
    return shortcut || name || "—";
}

/**
 * Backward-compatible getter:
 * - If you already migrated filters to *_ids arrays, it will use those.
 * - If not yet migrated and you still have single *_id string, it will read that too.
 */
function getIds(filters: any, arrayKey: string, singleKey: string): string[] {
    const arr = filters?.[arrayKey];
    if (Array.isArray(arr)) return arr.filter(Boolean).map(String);

    const single = safeStr(filters?.[singleKey]);
    return single ? [single] : [];
}

function setIds(setFilters: Props["setFilters"], arrayKey: string, singleKey: string, ids: string[]) {
    setFilters((p: any) => {
        const next = { ...p };

        // Prefer array field (new)
        next[arrayKey] = ids;

        // Also keep single field (old) empty to avoid conflicts
        if (singleKey in next) next[singleKey] = "";

        // If supplier changes, clear old label fields if they exist
        if (arrayKey === "supplier_ids") {
            if ("supplier_label" in next) next.supplier_label = "";
            if ("supplier_id" in next) next.supplier_id = "";
        }

        return next;
    });
}

function toggleId(list: string[], id: string) {
    if (list.includes(id)) return list.filter((x) => x !== id);
    return [...list, id];
}

function labelCount(title: string, count: number, emptyLabel: string) {
    if (count <= 0) return emptyLabel;
    return `${title} (${count})`;
}

export default function PricingFiltersBar(props: Props) {
    const { filters, setFilters, resetFilters, categories, brands, units, suppliers } = props;

    // -------------------------
    // Current selections (supports old + new schema)
    // -------------------------
    const selectedSupplierIds = React.useMemo(() => getIds(filters as any, "supplier_ids", "supplier_id"), [filters]);
    const selectedBrandIds = React.useMemo(() => getIds(filters as any, "brand_ids", "brand_id"), [filters]);
    const selectedCategoryIds = React.useMemo(() => getIds(filters as any, "category_ids", "category_id"), [filters]);
    const selectedUnitIds = React.useMemo(() => getIds(filters as any, "unit_ids", "unit_id"), [filters]);

    // -------------------------
    // Popover + query state
    // -------------------------
    const [supplierOpen, setSupplierOpen] = React.useState(false);
    const [brandOpen, setBrandOpen] = React.useState(false);
    const [catOpen, setCatOpen] = React.useState(false);
    const [unitOpen, setUnitOpen] = React.useState(false);

    const [supplierQuery, setSupplierQuery] = React.useState("");
    const [brandQuery, setBrandQuery] = React.useState("");
    const [catQuery, setCatQuery] = React.useState("");
    const [unitQuery, setUnitQuery] = React.useState("");

    const filteredSuppliers = React.useMemo(() => {
        const q = supplierQuery.trim().toLowerCase();
        if (!q) return suppliers;
        return suppliers.filter(
            (s) => supplierText(s).toLowerCase().includes(q) || String((s as any).id).includes(q),
        );
    }, [supplierQuery, suppliers]);

    const filteredBrands = React.useMemo(() => {
        const q = brandQuery.trim().toLowerCase();
        if (!q) return brands;
        return brands.filter(
            (b) => String((b as any).brand_name ?? "").toLowerCase().includes(q) || String((b as any).brand_id).includes(q),
        );
    }, [brandQuery, brands]);

    const filteredCategories = React.useMemo(() => {
        const q = catQuery.trim().toLowerCase();
        if (!q) return categories;
        return categories.filter(
            (c) =>
                String((c as any).category_name ?? "").toLowerCase().includes(q) || String((c as any).category_id).includes(q),
        );
    }, [catQuery, categories]);

    const filteredUnits = React.useMemo(() => {
        const q = unitQuery.trim().toLowerCase();
        if (!q) return units;
        return units.filter((u) => unitText(u).toLowerCase().includes(q) || String((u as any).unit_id).includes(q));
    }, [unitQuery, units]);

    // -------------------------
    // Label maps for chips
    // -------------------------
    const supplierLabelById = React.useMemo(() => {
        const m = new Map<string, string>();
        for (const s of suppliers) m.set(String((s as any).id), supplierText(s));
        return m;
    }, [suppliers]);

    const brandLabelById = React.useMemo(() => {
        const m = new Map<string, string>();
        for (const b of brands) m.set(String((b as any).brand_id), String((b as any).brand_name ?? "—"));
        return m;
    }, [brands]);

    const categoryLabelById = React.useMemo(() => {
        const m = new Map<string, string>();
        for (const c of categories) m.set(String((c as any).category_id), String((c as any).category_name ?? "—"));
        return m;
    }, [categories]);

    const unitLabelById = React.useMemo(() => {
        const m = new Map<string, string>();
        for (const u of units) m.set(String((u as any).unit_id), unitText(u));
        return m;
    }, [units]);

    // -------------------------
    // Chips (bottom summary)
    // -------------------------
    const chips: Array<{
        key: string;
        label: string;
        onRemove: () => void;
    }> = [];

    const q = safeStr((filters as any)?.q);
    if (q) {
        chips.push({
            key: `q:${q}`,
            label: `Search: ${q}`,
            onRemove: () => setFilters((p) => ({ ...p, q: "" })),
        });
    }

    for (const id of selectedSupplierIds) {
        const label = supplierLabelById.get(id) ?? `Supplier #${id}`;
        chips.push({
            key: `s:${id}`,
            label,
            onRemove: () => setIds(setFilters, "supplier_ids", "supplier_id", selectedSupplierIds.filter((x) => x !== id)),
        });
    }

    for (const id of selectedBrandIds) {
        const label = brandLabelById.get(id) ?? `Brand #${id}`;
        chips.push({
            key: `b:${id}`,
            label,
            onRemove: () => setIds(setFilters, "brand_ids", "brand_id", selectedBrandIds.filter((x) => x !== id)),
        });
    }

    for (const id of selectedCategoryIds) {
        const label = categoryLabelById.get(id) ?? `Category #${id}`;
        chips.push({
            key: `c:${id}`,
            label,
            onRemove: () => setIds(setFilters, "category_ids", "category_id", selectedCategoryIds.filter((x) => x !== id)),
        });
    }

    for (const id of selectedUnitIds) {
        const label = unitLabelById.get(id) ?? `UOM #${id}`;
        chips.push({
            key: `u:${id}`,
            label,
            onRemove: () => setIds(setFilters, "unit_ids", "unit_id", selectedUnitIds.filter((x) => x !== id)),
        });
    }

    if ((filters as any).active_only) {
        chips.push({
            key: "active_only",
            label: "Active only",
            onRemove: () => setFilters((p) => ({ ...p, active_only: false })),
        });
    }

    if ((filters as any).missing_tier) {
        chips.push({
            key: "missing_tier",
            label: "Missing tier",
            onRemove: () => setFilters((p) => ({ ...p, missing_tier: false })),
        });
    }

    // -------------------------
    // Render
    // Order: Supplier → Brand → Categories → UOM
    // -------------------------
    return (
        <Card className="rounded-2xl p-3 shadow-sm">
            <div className="grid gap-2 md:grid-cols-12">
                <div className="md:col-span-4">
                    <Input
                        placeholder="Search name / code / barcode…"
                        value={(filters as any).q ?? ""}
                        onChange={(e) => setFilters((p: any) => ({ ...p, q: e.target.value }))}
                    />
                </div>

                {/* ✅ Supplier (multi-select searchable) — linked products only (no scope UI) */}
                <div className="md:col-span-2">
                    <Popover open={supplierOpen} onOpenChange={setSupplierOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-between" type="button">
                <span className="truncate">
                  {labelCount("Suppliers", selectedSupplierIds.length, "Supplier")}
                    {selectedSupplierIds.length ? " • Linked" : ""}
                </span>
                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-60" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[380px] p-0" align="start">
                            <Command shouldFilter={false}>
                                <div className="flex items-center gap-2 px-2 pt-2">
                                    <CommandInput placeholder="Search supplier…" value={supplierQuery} onValueChange={setSupplierQuery} />
                                    {selectedSupplierIds.length > 0 ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => setIds(setFilters, "supplier_ids", "supplier_id", [])}
                                            title="Clear suppliers"
                                            type="button"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    ) : null}
                                </div>

                                <CommandList>
                                    <CommandEmpty>No suppliers found.</CommandEmpty>

                                    <CommandGroup heading="Suppliers">
                                        {filteredSuppliers.slice(0, 120).map((s) => {
                                            const idStr = String((s as any).id);
                                            const label = supplierText(s);
                                            const selected = selectedSupplierIds.includes(idStr);

                                            return (
                                                <CommandItem
                                                    key={(s as any).id}
                                                    value={`${label} ${idStr}`}
                                                    onSelect={() =>
                                                        setIds(setFilters, "supplier_ids", "supplier_id", toggleId(selectedSupplierIds, idStr))
                                                    }
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                                                    <span className="truncate">{label}</span>
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>

                            <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                                Selecting supplier(s) will automatically show linked products only.
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* ✅ Brand multi-select searchable */}
                <div className="md:col-span-2">
                    <Popover open={brandOpen} onOpenChange={setBrandOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-between" type="button">
                                <span className="truncate">{labelCount("Brands", selectedBrandIds.length, "All brands")}</span>
                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-60" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[340px] p-0" align="start">
                            <Command shouldFilter={false}>
                                <div className="flex items-center gap-2 px-2 pt-2">
                                    <CommandInput placeholder="Search brand…" value={brandQuery} onValueChange={setBrandQuery} />
                                    {selectedBrandIds.length > 0 ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => setIds(setFilters, "brand_ids", "brand_id", [])}
                                            title="Clear brands"
                                            type="button"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    ) : null}
                                </div>

                                <CommandList>
                                    <CommandEmpty>No brands found.</CommandEmpty>
                                    <CommandGroup heading="Brands">
                                        {filteredBrands.slice(0, 140).map((b) => {
                                            const idStr = String((b as any).brand_id);
                                            const label = String((b as any).brand_name ?? "—");
                                            const selected = selectedBrandIds.includes(idStr);

                                            return (
                                                <CommandItem
                                                    key={(b as any).brand_id}
                                                    value={`${label} ${idStr}`}
                                                    onSelect={() => setIds(setFilters, "brand_ids", "brand_id", toggleId(selectedBrandIds, idStr))}
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                                                    <span className="truncate">{label}</span>
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* ✅ Category multi-select searchable */}
                <div className="md:col-span-2">
                    <Popover open={catOpen} onOpenChange={setCatOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-between" type="button">
                                <span className="truncate">{labelCount("Categories", selectedCategoryIds.length, "All categories")}</span>
                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-60" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[340px] p-0" align="start">
                            <Command shouldFilter={false}>
                                <div className="flex items-center gap-2 px-2 pt-2">
                                    <CommandInput placeholder="Search category…" value={catQuery} onValueChange={setCatQuery} />
                                    {selectedCategoryIds.length > 0 ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => setIds(setFilters, "category_ids", "category_id", [])}
                                            title="Clear categories"
                                            type="button"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    ) : null}
                                </div>

                                <CommandList>
                                    <CommandEmpty>No categories found.</CommandEmpty>
                                    <CommandGroup heading="Categories">
                                        {filteredCategories.slice(0, 140).map((c) => {
                                            const idStr = String((c as any).category_id);
                                            const label = String((c as any).category_name ?? "—");
                                            const selected = selectedCategoryIds.includes(idStr);

                                            return (
                                                <CommandItem
                                                    key={(c as any).category_id}
                                                    value={`${label} ${idStr}`}
                                                    onSelect={() =>
                                                        setIds(setFilters, "category_ids", "category_id", toggleId(selectedCategoryIds, idStr))
                                                    }
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                                                    <span className="truncate">{label}</span>
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* ✅ UOM multi-select searchable */}
                <div className="md:col-span-2">
                    <Popover open={unitOpen} onOpenChange={setUnitOpen}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-between" type="button">
                                <span className="truncate">{labelCount("UOM", selectedUnitIds.length, "All units")}</span>
                                <ChevronsUpDown className="ml-2 h-4 w-4 opacity-60" />
                            </Button>
                        </PopoverTrigger>

                        <PopoverContent className="w-[340px] p-0" align="start">
                            <Command shouldFilter={false}>
                                <div className="flex items-center gap-2 px-2 pt-2">
                                    <CommandInput placeholder="Search unit…" value={unitQuery} onValueChange={setUnitQuery} />
                                    {selectedUnitIds.length > 0 ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8"
                                            onClick={() => setIds(setFilters, "unit_ids", "unit_id", [])}
                                            title="Clear units"
                                            type="button"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    ) : null}
                                </div>

                                <CommandList>
                                    <CommandEmpty>No units found.</CommandEmpty>
                                    <CommandGroup heading="Units">
                                        {filteredUnits.slice(0, 160).map((u) => {
                                            const idStr = String((u as any).unit_id);
                                            const label = unitText(u);
                                            const selected = selectedUnitIds.includes(idStr);

                                            return (
                                                <CommandItem
                                                    key={(u as any).unit_id}
                                                    value={`${label} ${idStr}`}
                                                    onSelect={() => setIds(setFilters, "unit_ids", "unit_id", toggleId(selectedUnitIds, idStr))}
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                                                    <span className="truncate">{label}</span>
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>

                {/* Toggles */}
                <div className="md:col-span-2 flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Switch checked={(filters as any).active_only} onCheckedChange={(v) => setFilters((p: any) => ({ ...p, active_only: v }))} />
                        <Label>Active only</Label>
                    </div>
                </div>

                <div className="md:col-span-2 flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Switch checked={(filters as any).missing_tier} onCheckedChange={(v) => setFilters((p: any) => ({ ...p, missing_tier: v }))} />
                        <Label>Missing tier</Label>
                    </div>
                </div>

                {/* Reset */}
                <div className="md:col-span-12 flex justify-end gap-2 pt-1">
                    <Button
                        variant="outline"
                        onClick={() => {
                            resetFilters();
                            setSupplierQuery("");
                            setBrandQuery("");
                            setCatQuery("");
                            setUnitQuery("");
                        }}
                        type="button"
                    >
                        Reset
                    </Button>
                </div>
            </div>

            {/* ✅ Selected filters chips (bottom like your sample) */}
            {chips.length > 0 ? (
                <div className="mt-3 border-t pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {chips.map((c) => (
                            <Badge
                                key={c.key}
                                variant="secondary"
                                className="flex items-center gap-1 rounded-full px-3 py-1 text-xs"
                            >
                                <span className="max-w-[520px] truncate">{c.label}</span>
                                <button
                                    type="button"
                                    onClick={c.onRemove}
                                    className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-muted"
                                    aria-label="Remove filter"
                                    title="Remove"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                </div>
            ) : null}
        </Card>
    );
}
