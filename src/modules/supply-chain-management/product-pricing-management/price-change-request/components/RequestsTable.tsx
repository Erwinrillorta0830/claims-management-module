//src/modules/supply-chain-management/product-pricing-management/price-change-request/components/RequestsTable.tsx
"use client";

import * as React from "react";
import type { ListMeta, PriceChangeRequestRow } from "../types";
import { productLabel, priceTypeLabel } from "../utils/labels";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function fmt(v: any) {
    const n = Number(v);
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function safeInt(v: any, fallback = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

function getTotal(meta?: ListMeta | null) {
    // supports different backend meta shapes
    const anyMeta: any = meta ?? {};
    return (
        safeInt(anyMeta.total_rows) ||
        safeInt(anyMeta.total) ||
        safeInt(anyMeta.count) ||
        safeInt(anyMeta.totalCount) ||
        0
    );
}

function getTotalPages(meta?: ListMeta | null) {
    const anyMeta: any = meta ?? {};
    return safeInt(anyMeta.total_pages) || safeInt(anyMeta.page_count) || safeInt(anyMeta.pages) || 0;
}

export default function RequestsTable(props: {
    rows: PriceChangeRequestRow[];
    mode: "approver" | "mine" | "all";
    acting?: boolean;
    onApprove?: (id: number) => void;
    onReject?: (id: number) => void;
    onCancel?: (id: number) => void;

    /** Pagination */
    meta?: ListMeta | null;
    page: number; // 1-based
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;

    /** Footer label text */
    footerItemLabel?: string; // e.g. "groups" | "requests" | "rows"
}) {
    const rows = props.rows ?? [];
    const page = Math.max(1, safeInt(props.page, 1));
    const pageSize = Math.max(1, safeInt(props.pageSize, 50));

    const total = getTotal(props.meta);
    const totalPages = getTotalPages(props.meta);

    const canPrev = page > 1;

    // If backend doesn't provide totalPages, infer hasNext from page-size fill
    const inferredHasNext = rows.length >= pageSize;
    const canNext = totalPages > 0 ? page < totalPages : inferredHasNext;

    const startIndex = rows.length ? (page - 1) * pageSize + 1 : 0;
    const endIndex = rows.length ? startIndex + rows.length - 1 : 0;

    const itemLabel = (props.footerItemLabel ?? "requests").trim() || "requests";

    return (
        <div className="rounded-xl border bg-background">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[110px]">Request #</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead className="w-[90px]">Type</TableHead>
                        <TableHead className="w-[140px] text-right">Proposed</TableHead>
                        <TableHead className="w-[140px]">Status</TableHead>
                        <TableHead className="w-[170px]">Requested At</TableHead>
                        <TableHead className="w-[220px] text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {rows.map((r) => {
                        const id = Number(r.request_id);
                        const isPending = r.status === "PENDING";

                        return (
                            <TableRow key={id}>
                                <TableCell className="font-medium">{id}</TableCell>
                                <TableCell className="max-w-[420px] truncate">{productLabel(r)}</TableCell>
                                <TableCell>{priceTypeLabel(r)}</TableCell>
                                <TableCell className="text-right">{fmt(r.proposed_price)}</TableCell>
                                <TableCell>
                                    <Badge variant={r.status === "PENDING" ? "default" : r.status === "APPROVED" ? "secondary" : "outline"}>
                                        {r.status}
                                    </Badge>
                                </TableCell>
                                <TableCell>{r.requested_at ? new Date(r.requested_at).toLocaleString() : "—"}</TableCell>

                                <TableCell className="text-right">
                                    <div className="inline-flex gap-2">
                                        {props.mode === "approver" && (
                                            <>
                                                <Button size="sm" onClick={() => props.onApprove?.(id)} disabled={props.acting || !isPending}>
                                                    Approve
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => props.onReject?.(id)}
                                                    disabled={props.acting || !isPending}
                                                >
                                                    Reject
                                                </Button>
                                            </>
                                        )}

                                        {props.mode === "mine" && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => props.onCancel?.(id)}
                                                disabled={props.acting || !isPending}
                                            >
                                                Cancel
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}

                    {rows.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                                No requests found.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            {/* Footer pagination */}
            <div className="flex flex-col gap-3 border-t px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                {/* ✅ "Showing 1 – 50 of 1132 groups" */}
                <div className="text-sm text-muted-foreground">
                    {total > 0 ? (
                        <>
                            Showing{" "}
                            <span className="font-medium text-foreground">{startIndex}</span> –{" "}
                            <span className="font-medium text-foreground">{endIndex}</span> of{" "}
                            <span className="font-medium text-foreground">{total}</span> {itemLabel}
                        </>
                    ) : (
                        <>
                            Showing{" "}
                            <span className="font-medium text-foreground">{startIndex}</span> –{" "}
                            <span className="font-medium text-foreground">{endIndex}</span> {itemLabel}
                        </>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                    {props.onPageSizeChange ? (
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">Rows</span>
                            <select
                                className="h-9 rounded-md border bg-background px-2 text-sm"
                                value={String(pageSize)}
                                onChange={(e) => {
                                    const nextSize = clamp(safeInt(e.target.value, pageSize), 1, 500);
                                    props.onPageSizeChange?.(nextSize);
                                    props.onPageChange(1);
                                }}
                            >
                                {[25, 50, 100, 200].map((n) => (
                                    <option key={n} value={String(n)}>
                                        {n} / page
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : null}

                    <Button variant="outline" size="sm" disabled={!canPrev} onClick={() => props.onPageChange(page - 1)}>
                        Prev
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!canNext}
                        onClick={() => props.onPageChange(totalPages > 0 ? Math.min(page + 1, totalPages) : page + 1)}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </div>
    );
}
