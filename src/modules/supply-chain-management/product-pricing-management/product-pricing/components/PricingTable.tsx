// src/modules/supply-chain-management/product-pricing-management/product-pricing/components/PricingTable.tsx
"use client";

import * as React from "react";
import type { ProductTierKey, Unit } from "../types";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import PriceCell from "./PriceCell";

type Props = {
    matrix: any;
};

function unitLabel(u: Unit) {
    return String(u.unit_shortcut ?? u.unit_name ?? "—").trim() || "—";
}

// ✅ Stronger, visible, clean tier separation (light + dark)
const TIER_STYLES = [
    {
        head: "bg-sky-50 dark:bg-sky-950/35",
        cell: "bg-sky-50/60 dark:bg-sky-950/15",
        border: "border-sky-200/60 dark:border-sky-900/40",
    }, // A
    {
        head: "bg-emerald-50 dark:bg-emerald-950/35",
        cell: "bg-emerald-50/60 dark:bg-emerald-950/15",
        border: "border-emerald-200/60 dark:border-emerald-900/40",
    }, // B
    {
        head: "bg-violet-50 dark:bg-violet-950/35",
        cell: "bg-violet-50/60 dark:bg-violet-950/15",
        border: "border-violet-200/60 dark:border-violet-900/40",
    }, // C
    {
        head: "bg-amber-50 dark:bg-amber-950/35",
        cell: "bg-amber-50/60 dark:bg-amber-950/15",
        border: "border-amber-200/60 dark:border-amber-900/40",
    }, // D
    {
        head: "bg-rose-50 dark:bg-rose-950/35",
        cell: "bg-rose-50/60 dark:bg-rose-950/15",
        border: "border-rose-200/60 dark:border-rose-900/40",
    }, // E
];

function tierStyle(tierIndex: number) {
    return TIER_STYLES[tierIndex] ?? TIER_STYLES[0];
}

function LoadingBody({
                         rowCount,
                         colSpan,
                         usedUnitsLen,
                         tiersLen,
                     }: {
    rowCount: number;
    colSpan: number;
    usedUnitsLen: number;
    tiersLen: number;
}) {
    const priceCols = tiersLen * Math.max(1, usedUnitsLen);

    return (
        <>
            {Array.from({ length: rowCount }).map((_, i) => (
                <TableRow key={`sk-${i}`} className="hover:bg-transparent">
                    <TableCell className="w-[120px]">
                        <Skeleton className="h-4 w-[80px]" />
                    </TableCell>
                    <TableCell className="w-[140px]">
                        <Skeleton className="h-4 w-[110px]" />
                    </TableCell>
                    <TableCell className="w-[360px]">
                        <Skeleton className="h-4 w-[260px]" />
                    </TableCell>
                    <TableCell className="w-[160px]">
                        <Skeleton className="h-4 w-[120px]" />
                    </TableCell>
                    <TableCell className="w-[160px]">
                        <Skeleton className="h-4 w-[100px]" />
                    </TableCell>

                    {Array.from({ length: priceCols }).map((__, j) => (
                        <TableCell key={`skc-${i}-${j}`} className="border-l">
                            <Skeleton className="h-8 w-full rounded-md" />
                            <Skeleton className="mt-2 h-3 w-[56px]" />
                        </TableCell>
                    ))}
                </TableRow>
            ))}

            <TableRow>
                <TableCell colSpan={colSpan} className="py-6 text-center text-xs text-muted-foreground">
                    Loading products…
                </TableCell>
            </TableRow>
        </>
    );
}

export default function PricingTable({ matrix }: Props) {
    const tiers: ProductTierKey[] = matrix.TIERS;
    const usedUnits: Unit[] = (matrix.usedUnits ?? []) as Unit[];
    const uomCount = Math.max(1, usedUnits.length);

    // ✅ Server-driven pagination (source of truth)
    const rows: any[] = Array.isArray(matrix.rows) ? matrix.rows : [];
    const meta = matrix.meta ?? {};

    const loading = !!matrix.loading;

    const page: number = Number(meta.page ?? matrix.page ?? 1);
    const pageSize: number = Number(meta.pageSize ?? matrix.pageSize ?? 50);

    // meta.total = total GROUPS (e.g., 1110)
    const totalGroups: number = Number(meta.total ?? 0);
    const totalVariants: number = Number(meta.totalVariants ?? 0);

    // meta.totalPages should be present; fallback compute
    const totalPages: number =
        Number(meta.totalPages ?? 0) || (totalGroups > 0 ? Math.ceil(totalGroups / pageSize) : 1);

    // For “Showing X–Y”
    const startIndex = totalGroups === 0 ? 0 : (page - 1) * pageSize;
    const endIndex = totalGroups === 0 ? 0 : Math.min(totalGroups, startIndex + rows.length);

    const colSpanCount = 5 + tiers.length * Math.max(1, usedUnits.length);

    // -------------------------
    // Sticky header sizing
    // -------------------------
    const headerRow1H = 40; // px
    const headCellBase =
        "h-10 whitespace-nowrap border-b text-[11px] font-semibold text-foreground/80 align-middle";
    const subHeadCellBase =
        "h-9 whitespace-nowrap border-b text-[10px] font-medium text-foreground/70 align-middle";

    // ✅ Sticky is applied on THs (works reliably inside native overflow container)
    const stickyTopRow1 = "sticky top-0 z-40";
    const stickyTopRow2 = "sticky z-30";
    const row2TopStyle: React.CSSProperties = { top: headerRow1H };

    const canPrev = !loading && page > 1 && totalGroups > 0;
    const canNext = !loading && page < totalPages && totalGroups > 0;

    return (
        <div className="rounded-2xl border shadow-sm">
            {/* ✅ Native scroll container for reliable sticky header */}
            <div className="h-[560px] w-full overflow-auto">
                <div className="min-w-[1200px]">
                    <Table className="table-fixed">
                        {/* ✅ colgroup keeps header/body perfectly aligned */}
                        <colgroup>
                            <col style={{ width: 120 }} />
                            <col style={{ width: 140 }} />
                            <col style={{ width: 360 }} />
                            <col style={{ width: 160 }} />
                            <col style={{ width: 160 }} />
                            {tiers.map((_, ti) =>
                                Array.from({ length: uomCount }).map((__, ui) => (
                                    <col key={`col-${ti}-${ui}`} style={{ width: 140 }} />
                                ))
                            )}
                        </colgroup>

                        <TableHeader>
                            {/* Header Row 1 */}
                            <TableRow>
                                <TableHead className={cn(headCellBase, stickyTopRow1, "bg-background")} rowSpan={2}>
                                    Code
                                </TableHead>
                                <TableHead className={cn(headCellBase, stickyTopRow1, "bg-background")} rowSpan={2}>
                                    Barcode
                                </TableHead>
                                <TableHead className={cn(headCellBase, stickyTopRow1, "bg-background")} rowSpan={2}>
                                    Product
                                </TableHead>
                                <TableHead className={cn(headCellBase, stickyTopRow1, "bg-background")} rowSpan={2}>
                                    Category
                                </TableHead>
                                <TableHead className={cn(headCellBase, stickyTopRow1, "bg-background")} rowSpan={2}>
                                    Brand
                                </TableHead>

                                {tiers.map((t, ti) => {
                                    const st = tierStyle(ti);
                                    return (
                                        <TableHead
                                            key={`tier-${t}`}
                                            className={cn(
                                                headCellBase,
                                                stickyTopRow1,
                                                st.head,
                                                // ensures header stays readable when overlapping body
                                                "shadow-[inset_0_-1px_0_hsl(var(--border))]",
                                                st.border,
                                                "text-center border-l uppercase tracking-wide"
                                            )}
                                            colSpan={uomCount}
                                        >
                                            {t}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>

                            {/* Header Row 2 */}
                            <TableRow>
                                {tiers.map((t, ti) => {
                                    const st = tierStyle(ti);

                                    if (!usedUnits.length) {
                                        return (
                                            <TableHead
                                                key={`tier-${t}-uom-none`}
                                                className={cn(
                                                    subHeadCellBase,
                                                    stickyTopRow2,
                                                    st.head,
                                                    "shadow-[inset_0_-1px_0_hsl(var(--border))]",
                                                    st.border,
                                                    "text-center border-l"
                                                )}
                                                style={row2TopStyle}
                                            >
                                                UOM
                                            </TableHead>
                                        );
                                    }

                                    return usedUnits.map((u) => (
                                        <TableHead
                                            key={`tier-${t}-uom-${u.unit_id}`}
                                            className={cn(
                                                subHeadCellBase,
                                                stickyTopRow2,
                                                st.head,
                                                "shadow-[inset_0_-1px_0_hsl(var(--border))]",
                                                st.border,
                                                "text-center border-l"
                                            )}
                                            style={row2TopStyle}
                                        >
                                            {unitLabel(u)}
                                        </TableHead>
                                    ));
                                })}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {/* ✅ Skeleton only when loading and there’s no data yet */}
                            {loading && rows.length === 0 ? (
                                <LoadingBody rowCount={10} colSpan={colSpanCount} usedUnitsLen={usedUnits.length} tiersLen={tiers.length} />
                            ) : null}

                            {!loading &&
                                rows.map((r: any) => {
                                    const display = r.display;

                                    return (
                                        <TableRow key={r.group_id} className="hover:bg-muted/30">
                                            <TableCell className="truncate text-xs">{display.product_code ?? "—"}</TableCell>
                                            <TableCell className="truncate text-xs text-muted-foreground">{display.barcode ?? "—"}</TableCell>
                                            <TableCell className="truncate font-medium">{display.product_name}</TableCell>
                                            <TableCell className="truncate text-sm">{r.category_name ?? "—"}</TableCell>
                                            <TableCell className="truncate text-sm">{r.brand_name ?? "—"}</TableCell>

                                            {tiers.map((tier, ti) => {
                                                const st = tierStyle(ti);

                                                if (!usedUnits.length) {
                                                    return (
                                                        <TableCell
                                                            key={`${r.group_id}-${tier}-none`}
                                                            className={cn(st.cell, st.border, "text-center text-muted-foreground border-l")}
                                                        >
                                                            —
                                                        </TableCell>
                                                    );
                                                }

                                                return usedUnits.map((u) => {
                                                    const uomId = Number(u.unit_id);
                                                    const variant = r.variantsByUnitId?.[uomId];

                                                    if (!variant) {
                                                        return (
                                                            <TableCell
                                                                key={`${r.group_id}-${tier}-${uomId}`}
                                                                className={cn(st.cell, st.border, "text-center text-muted-foreground border-l")}
                                                            >
                                                                —
                                                            </TableCell>
                                                        );
                                                    }

                                                    const variantProductId = Number(variant.product.product_id);
                                                    const base = variant.tiers?.[tier] ?? null;

                                                    const val = matrix.getCellValue(variantProductId, tier, base);
                                                    const dirty = matrix.isDirty(variantProductId, tier);
                                                    const err = matrix.getError(variantProductId, tier);

                                                    return (
                                                        <TableCell
                                                            key={`${r.group_id}-${tier}-${uomId}`}
                                                            className={cn(st.cell, st.border, "align-top border-l")}
                                                        >
                                                            <PriceCell
                                                                value={val}
                                                                dirty={dirty}
                                                                error={err}
                                                                onChange={(raw) => matrix.setCell(variantProductId, tier, raw)}
                                                            />
                                                        </TableCell>
                                                    );
                                                });
                                            })}
                                        </TableRow>
                                    );
                                })}

                            {!loading && totalGroups === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={colSpanCount} className="py-10 text-center text-muted-foreground">
                                        No products found.
                                    </TableCell>
                                </TableRow>
                            ) : null}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Pagination Bar (server-driven) */}
            <div className="flex flex-col gap-2 border-t bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {loading ? (
                        <>
                            <Skeleton className="h-4 w-[240px]" />
                            <Skeleton className="h-4 w-[140px]" />
                        </>
                    ) : (
                        <>
              <span>
                Showing <span className="font-medium text-foreground">{totalGroups === 0 ? 0 : startIndex + 1}</span> –{" "}
                  <span className="font-medium text-foreground">{endIndex}</span> of{" "}
                  <span className="font-medium text-foreground">{totalGroups}</span> groups
              </span>

                            {totalVariants > 0 ? (
                                <>
                                    <span className="hidden sm:inline">•</span>
                                    <span>
                    <span className="font-medium text-foreground">{totalVariants}</span> variants
                  </span>
                                </>
                            ) : null}
                        </>
                    )}

                    <div className="hidden sm:block h-4 w-px bg-border" />

                    <div className="flex items-center gap-2">
                        <span className="hidden sm:inline">Rows:</span>
                        <Select
                            value={String(pageSize)}
                            onValueChange={(v) => {
                                matrix.setPageSize(Number(v));
                                matrix.setPage(1);
                            }}
                            disabled={loading}
                        >
                            <SelectTrigger className="h-8 w-[110px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent align="end">
                                <SelectItem value="10">10 / page</SelectItem>
                                <SelectItem value="25">25 / page</SelectItem>
                                <SelectItem value="50">50 / page</SelectItem>
                                <SelectItem value="100">100 / page</SelectItem>
                                <SelectItem value="200">200 / page</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <div className="text-xs text-muted-foreground">
                        {loading ? (
                            <Skeleton className="h-4 w-[140px]" />
                        ) : (
                            <>
                                Page <span className="font-medium text-foreground">{page}</span> of{" "}
                                <span className="font-medium text-foreground">{Math.max(1, totalPages)}</span>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => matrix.setPage(1)}
                            disabled={!canPrev}
                            title="First page"
                        >
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => matrix.setPage(Math.max(1, page - 1))}
                            disabled={!canPrev}
                            title="Previous page"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => matrix.setPage(Math.min(Math.max(1, totalPages), page + 1))}
                            disabled={!canNext}
                            title="Next page"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 px-2"
                            onClick={() => matrix.setPage(Math.max(1, totalPages))}
                            disabled={!canNext}
                            title="Last page"
                        >
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
