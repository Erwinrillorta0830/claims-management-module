"use client";

import * as React from "react";
import type { CCMRow } from "../utils/types";
import { toBoolLike, toNumberSafe } from "../utils/parse";
import { formatPHP, formatDateTime } from "../utils/format";

import { getBalanceType, getChartOfAccount } from "../providers/lookupsService";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 text-sm">
            <div className="text-muted-foreground">{label}</div>
            <div className="max-w-[70%] text-right font-mono break-words">{value}</div>
        </div>
    );
}

function toInt(v: any) {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : null;
}

export function CCMDetailsDialog({
                                     open,
                                     onOpenChange,
                                     row,
                                 }: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    row: CCMRow | null;
}) {
    const [coaTitle, setCoaTitle] = React.useState<string | null>(null);
    const [coaGl, setCoaGl] = React.useState<string | null>(null);
    const [balanceName, setBalanceName] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (!open || !row) return;

        const coaId = toInt((row as any).chart_of_account);
        const typeId = toInt((row as any).type);

        const ac = new AbortController();

        // reset to avoid showing stale values while switching rows
        setCoaTitle(null);
        setCoaGl(null);
        setBalanceName(null);

        (async () => {
            try {
                if (coaId != null) {
                    const coa = await getChartOfAccount(coaId, ac.signal);
                    setCoaTitle(coa?.account_title ?? null);
                    setCoaGl(coa?.gl_code ?? null);
                }

                if (typeId != null) {
                    const bt = await getBalanceType(typeId, ac.signal);
                    setBalanceName(bt?.balance_name ?? null);
                }
            } catch {
                // silent: keep fallback display as IDs
            }
        })();

        return () => ac.abort();
    }, [open, row?.id]);

    if (!row) return null;

    const amount = toNumberSafe(row.amount) ?? 0;
    const applied = toNumberSafe(row.applied_amount) ?? 0;
    const pending = toBoolLike((row as any).isPending);
    const claimed = toBoolLike((row as any).isClaimed);

    const coaDisplay =
        coaTitle
            ? `${coaTitle}${coaGl ? ` (${coaGl})` : ""}`
            : row.chart_of_account ?? "—";

    const typeDisplay = balanceName ?? row.type ?? "—";

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95vw] max-w-4xl md:max-w-5xl lg:max-w-6xl">
                <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2">
                        CCM Details
                        <Badge variant="outline" className="font-mono">
                            {row.memo_number || `#${row.id}`}
                        </Badge>
                        {row.status ? (
                            <Badge variant="secondary">{String(row.status).toUpperCase()}</Badge>
                        ) : null}
                    </DialogTitle>
                    <DialogDescription>
                        Read-only view of the Customer Credit Memo source record.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-lg border p-3">
                            <div className="text-xs text-muted-foreground">Supplier</div>
                            <div className="mt-1 text-sm font-medium break-words">
                                {row.supplier_name ?? (row.supplier_id ?? "—")}
                            </div>
                        </div>

                        <div className="rounded-lg border p-3">
                            <div className="text-xs text-muted-foreground">Customer</div>
                            <div className="mt-1 text-sm font-medium break-words">
                                {row.customer_name ?? (row.customer_id ?? "—")}
                            </div>
                        </div>

                        <div className="rounded-lg border p-3">
                            <div className="text-xs text-muted-foreground">Amount</div>
                            <div className="mt-1 font-mono text-sm">{formatPHP(amount)}</div>
                        </div>

                        <div className="rounded-lg border p-3">
                            <div className="text-xs text-muted-foreground">Applied Amount</div>
                            <div className="mt-1 font-mono text-sm">{formatPHP(applied)}</div>
                        </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="space-y-2">
                            <div className="text-sm font-semibold">Memo Info</div>
                            <div className="rounded-lg border p-4 space-y-3">
                                <Row label="Memo #" value={row.memo_number || "—"} />
                                <Row label="Reason" value={row.reason ?? "—"} />
                                <Row label="Type" value={typeDisplay} />
                                <Row label="Chart of Account" value={coaDisplay} />
                                <Row label="Created At" value={formatDateTime(row.created_at)} />
                                <Row label="Updated At" value={formatDateTime(row.updated_at)} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="text-sm font-semibold">References</div>
                            <div className="rounded-lg border p-4 space-y-3">
                                <Row label="Pending" value={pending ? "Yes" : "No"} />
                                <Row label="Claimed" value={claimed ? "Yes" : "No"} />
                                <Row label="Customer Ref" value={row.customer_reference ?? "—"} />
                                <Row label="Supplier Ref" value={row.supplier_reference ?? "—"} />
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
