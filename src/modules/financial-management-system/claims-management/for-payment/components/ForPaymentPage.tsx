"use client";

import * as React from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { cn } from "@/lib/utils";

import { usePaymentTransmittals } from "../hooks/usePaymentTransmittals";
import { usePaymentTransmittalDetails } from "../hooks/usePaymentTransmittalDetails";
import {
    markTransmittalPosted,
    updateCustomerMemoFlags,
} from "../providers/paymentApi";
import { formatDateTime, formatPHP, toNumberSafe } from "../utils/format";
import type { TransmittalDetailRow, TransmittalRow } from "../utils/types";

function normalizeStatus(s?: string | null) {
    return (s ?? "").trim();
}

function uniqNums(values: Array<any>) {
    const out: number[] = [];
    const seen = new Set<number>();
    for (const v of values) {
        const n = Number(v);
        if (!Number.isFinite(n) || n <= 0) continue;
        if (seen.has(n)) continue;
        seen.add(n);
        out.push(n);
    }
    return out;
}

function safeText(v: any) {
    return typeof v === "string" ? v : v == null ? "" : String(v);
}

export default function ForPaymentPage() {
    const { rows, loading, error, reload } = usePaymentTransmittals();

    // ✅ Left list search (client-side)
    const [listQ, setListQ] = React.useState("");

    const filteredRows = React.useMemo(() => {
        const q = listQ.trim().toLowerCase();
        if (!q) return rows;

        return rows.filter((t) => {
            const a = safeText(t.transmittal_no).toLowerCase();
            const b = safeText(t.supplier_name).toLowerCase();
            const c = safeText((t as any)?.representative_name).toLowerCase();
            return a.includes(q) || b.includes(q) || c.includes(q);
        });
    }, [rows, listQ]);

    const [activeId, setActiveId] = React.useState<number | null>(null);

    const active = React.useMemo<TransmittalRow | null>(() => {
        return filteredRows.find((r) => r.id === activeId) ?? null;
    }, [filteredRows, activeId]);

    // ✅ auto-select first item when list is ready / search changes
    React.useEffect(() => {
        if (filteredRows.length === 0) {
            setActiveId(null);
            return;
        }

        // keep selection if still visible
        const stillExists = filteredRows.some((r) => r.id === activeId);
        if (stillExists) return;

        setActiveId(filteredRows[0].id);
    }, [filteredRows, activeId]);

    const {
        rows: details,
        loading: dLoading,
        error: dError,
    } = usePaymentTransmittalDetails(activeId, !!activeId);

    // Selected CCMs (include column) -> detail-id set
    const [selectedIds, setSelectedIds] = React.useState<Set<number>>(new Set());

    React.useEffect(() => {
        setSelectedIds(new Set());
    }, [activeId]);

    // auto-select all on first load of details (only if user hasn't chosen yet)
    React.useEffect(() => {
        if (!activeId) return;
        if (!details?.length) return;

        setSelectedIds((prev) => {
            if (prev.size > 0) return prev;
            return new Set(details.map((d) => d.id));
        });
    }, [activeId, details]);

    const includedRows = React.useMemo<TransmittalDetailRow[]>(() => {
        if (!details?.length) return [];
        return details.filter((d) => selectedIds.has(d.id));
    }, [details, selectedIds]);

    const includedCount = includedRows.length;

    const grandTotal = React.useMemo(() => {
        return includedRows.reduce((acc, r) => acc + toNumberSafe(r.amount), 0);
    }, [includedRows]);

    const totalDetails = details?.length ?? 0;

    const allChecked = totalDetails > 0 && selectedIds.size === totalDetails;
    const anyChecked = selectedIds.size > 0;

    const headerChecked: boolean | "indeterminate" =
        allChecked ? true : anyChecked ? "indeterminate" : false;

    async function applyMemoFlagsForRow(row: TransmittalDetailRow, included: boolean) {
        const memoId = Number(row.customer_memo_id);
        if (!memoId) return;

        // ✅ included => pending=1 claimed=0
        // ✅ excluded => pending=0 claimed=0 (release so Generate Transmittal can fetch again)
        await updateCustomerMemoFlags({
            memoId,
            isPending: included ? 1 : 0,
            isClaimed: 0,
        });
    }

    async function toggleAll(checked: boolean) {
        if (!details?.length) return;

        // optimistic UI
        setSelectedIds(() => {
            if (!checked) return new Set();
            return new Set(details.map((d) => d.id));
        });

        try {
            await Promise.all(details.map((d) => applyMemoFlagsForRow(d, checked)));
        } catch (e: any) {
            toast.error(String(e?.message ?? e));
        }
    }

    async function toggleOne(id: number, checked: boolean) {
        // optimistic UI
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (checked) next.add(id);
            else next.delete(id);
            return next;
        });

        const row = details.find((x) => x.id === id);
        if (!row) return;

        try {
            await applyMemoFlagsForRow(row, checked);
        } catch (e: any) {
            toast.error(String(e?.message ?? e));
        }
    }

    const [posting, setPosting] = React.useState(false);

    async function onPost() {
        if (!activeId) return;
        if (!anyChecked) return;

        try {
            setPosting(true);

            // ✅ Build included/excluded memo IDs (NOT detail ids)
            const includedMemoIds = uniqNums(
                details.filter((d) => selectedIds.has(d.id)).map((d) => d.customer_memo_id)
            );
            const excludedMemoIds = uniqNums(
                details.filter((d) => !selectedIds.has(d.id)).map((d) => d.customer_memo_id)
            );

            await markTransmittalPosted({
                transmittalId: activeId,
                includedMemoIds,
                excludedMemoIds,
            });

            toast.success("Transmittal posted.");

            setActiveId(null);
            setSelectedIds(new Set());

            await reload();
        } catch (e: any) {
            toast.error(String(e?.message ?? e));
        } finally {
            setPosting(false);
        }
    }

    return (
        <div className="w-full min-w-0 space-y-4 p-4 md:p-6">
            {/* Header */}
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">For Payment</h1>
                <p className="text-sm text-muted-foreground">
                    Review and post transmittals for payment
                </p>
            </div>

            <div className="flex w-full min-w-0 flex-col gap-4 md:flex-row md:items-start">
                {/* Left column */}
                <Card className="min-w-0 md:w-[360px] md:flex-none">
                    <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-semibold">Transmittals</div>
                            <Badge variant="outline" className="font-mono">
                                {loading ? "…" : `${filteredRows.length}`}
                            </Badge>
                        </div>

                        <div className="mt-3 relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={listQ}
                                onChange={(e) => setListQ(e.target.value)}
                                placeholder="Search TRN / supplier / rep…"
                                className="pl-9"
                            />
                        </div>
                    </div>

                    <Separator />

                    <ScrollArea className="max-h-[520px] md:max-h-[calc(100vh-240px)]">
                        <div className="space-y-2 p-4">
                            {loading ? (
                                <Card className="p-4 text-sm text-muted-foreground">Loading…</Card>
                            ) : error ? (
                                <Card className="border-destructive/30 bg-destructive/5 p-4">
                                    <div className="text-sm font-medium text-destructive">Failed to load</div>
                                    <div className="mt-1 text-sm text-muted-foreground">{error}</div>
                                </Card>
                            ) : filteredRows.length === 0 ? (
                                <Card className="p-6 text-center text-sm text-muted-foreground">
                                    No transmittals found.
                                </Card>
                            ) : (
                                filteredRows.map((t) => {
                                    const isActive = t.id === activeId;

                                    const supplier =
                                        t.supplier_name ?? (t.supplier_id ? `Supplier #${t.supplier_id}` : "—");

                                    const rep =
                                        (t as any)?.representative_name ??
                                        (t as any)?.supplier_representative_name ??
                                        (t as any)?.supplier_representative_id
                                            ? `Rep #${(t as any)?.supplier_representative_id}`
                                            : "—";

                                    const count =
                                        typeof (t as any)?.ccm_count === "number" ? (t as any).ccm_count : null;

                                    const total =
                                        (t as any)?.total_amount != null ? toNumberSafe((t as any).total_amount) : null;

                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setActiveId(t.id)}
                                            className={cn(
                                                "w-full rounded-xl border bg-background p-4 text-left transition",
                                                "hover:bg-muted/50",
                                                isActive && "border-foreground/30 ring-1 ring-foreground/10"
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="font-mono text-sm font-semibold">
                                                        {t.transmittal_no ?? `TRN-${t.id}`}
                                                    </div>
                                                    <div className="mt-1 truncate text-sm text-muted-foreground">
                                                        {supplier}
                                                    </div>
                                                    <div className="mt-1 truncate text-xs text-muted-foreground">
                                                        {rep}
                                                    </div>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <Badge variant="secondary" className="rounded-full">
                                                        FOR PAYMENT
                                                    </Badge>

                                                    {typeof count === "number" ? (
                                                        <div className="mt-2 text-xs text-muted-foreground">
                                                            {count} CCMs
                                                        </div>
                                                    ) : null}

                                                    {total != null ? (
                                                        <div className="mt-1 font-mono text-xs font-semibold">
                                                            {formatPHP(total)}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </ScrollArea>
                </Card>

                {/* Right column */}
                <div className="min-w-0 flex-1 space-y-4">
                    {!active ? (
                        <Card className="p-10 text-center text-sm text-muted-foreground">
                            Select a transmittal on the left to view details.
                        </Card>
                    ) : (
                        <>
                            {/* Details card (compact + consistent with For Receiving) */}
                            <Card className="min-w-0">
                                <div className="p-6">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold">Transmittal Details</div>
                                            <div className="mt-1 text-sm text-muted-foreground">
                                                Rec No:{" "}
                                                <span className="font-mono text-foreground">
                          {active.transmittal_no ?? `TRN-${active.id}`}
                        </span>
                                            </div>
                                        </div>

                                        <Badge className="rounded-full" variant="secondary">
                                            {normalizeStatus(active.status) || "—"}
                                        </Badge>
                                    </div>

                                    <Separator className="my-5" />

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div className="space-y-1">
                                            <div className="text-xs text-muted-foreground">Supplier</div>
                                            <div className="truncate text-sm font-semibold">
                                                {active.supplier_name ??
                                                    (active.supplier_id ? `Supplier #${active.supplier_id}` : "—")}
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="text-xs text-muted-foreground">Representative</div>
                                            <div className="truncate text-sm font-semibold">
                                                {(active as any)?.representative_name ??
                                                    (active as any)?.supplier_representative_name ??
                                                    ((active as any)?.supplier_representative_id
                                                        ? `Rep #${(active as any)?.supplier_representative_id}`
                                                        : "—")}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 text-xs text-muted-foreground">
                                        Created:{" "}
                                        <span className="text-foreground">
                      {active.created_at ? formatDateTime(active.created_at) : "—"}
                    </span>
                                    </div>
                                </div>
                            </Card>

                            {/* CCM list card */}
                            <Card className="min-w-0 overflow-hidden">
                                <div className="p-6">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold">Customer Credit Memos</div>
                                            <div className="mt-1 text-sm text-muted-foreground">
                                                {dLoading ? "Loading…" : `${totalDetails} CCM(s) in this transmittal`}
                                            </div>
                                        </div>

                                        <Badge variant="outline" className="font-mono">
                                            Selected {selectedIds.size}/{totalDetails}
                                        </Badge>
                                    </div>

                                    <Separator className="my-5" />

                                    {dError ? (
                                        <Card className="mb-4 border-destructive/30 bg-destructive/5 p-4">
                                            <div className="text-sm font-medium text-destructive">
                                                Failed to load CCMs
                                            </div>
                                            <div className="mt-1 text-sm text-muted-foreground">{dError}</div>
                                        </Card>
                                    ) : null}

                                    <div className="rounded-xl border">
                                        <ScrollArea className="h-[340px]">
                                            <Table>
                                                <TableHeader className="sticky top-0 z-10 bg-background">
                                                    <TableRow>
                                                        <TableHead className="w-[90px]">
                                                            <div className="flex items-center gap-2">
                                                                <Checkbox
                                                                    checked={headerChecked}
                                                                    onCheckedChange={(v) => toggleAll(Boolean(v))}
                                                                    disabled={dLoading || posting || totalDetails === 0}
                                                                />
                                                                <span className="text-xs text-muted-foreground">All</span>
                                                            </div>
                                                        </TableHead>
                                                        <TableHead className="w-[220px]">CCM Number</TableHead>
                                                        <TableHead>Description</TableHead>
                                                        <TableHead className="w-[160px] text-right">Amount</TableHead>
                                                    </TableRow>
                                                </TableHeader>

                                                <TableBody>
                                                    {dLoading ? (
                                                        <TableRow>
                                                            <TableCell
                                                                colSpan={4}
                                                                className="py-10 text-center text-sm text-muted-foreground"
                                                            >
                                <span className="inline-flex items-center gap-2">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  Loading CCMs…
                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    ) : !details?.length ? (
                                                        <TableRow>
                                                            <TableCell
                                                                colSpan={4}
                                                                className="py-10 text-center text-sm text-muted-foreground"
                                                            >
                                                                No CCMs found.
                                                            </TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        details.map((d) => {
                                                            const checked = selectedIds.has(d.id);

                                                            return (
                                                                <TableRow
                                                                    key={d.id}
                                                                    className={cn(!checked && "opacity-60")}
                                                                >
                                                                    <TableCell>
                                                                        <Checkbox
                                                                            checked={checked}
                                                                            onCheckedChange={(v) =>
                                                                                toggleOne(d.id, Boolean(v))
                                                                            }
                                                                            disabled={posting}
                                                                        />
                                                                    </TableCell>

                                                                    <TableCell className="font-mono text-xs">
                                                                        {d.memo_number ?? `CCM #${d.customer_memo_id}`}
                                                                    </TableCell>

                                                                    <TableCell className="max-w-[720px]">
                                                                        <div className="line-clamp-2 text-sm text-muted-foreground">
                                                                            {d.reason ?? "—"}
                                                                        </div>
                                                                    </TableCell>

                                                                    <TableCell className="text-right font-mono text-xs">
                                                                        {formatPHP(toNumberSafe(d.amount))}
                                                                    </TableCell>
                                                                </TableRow>
                                                            );
                                                        })
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </ScrollArea>
                                    </div>
                                </div>
                            </Card>

                            {/* ✅ Sticky action bar (always reachable) */}
                            <Card className="sticky bottom-4 z-20 min-w-0 overflow-hidden border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                                <div className="p-4 md:p-5">
                                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                        <div className="flex items-center gap-4">
                                            <div>
                                                <div className="text-xs text-muted-foreground">CCMs Included</div>
                                                <div className="text-2xl font-semibold">{includedCount}</div>
                                            </div>

                                            <div className="h-10 w-px bg-border" />

                                            <div>
                                                <div className="text-xs text-muted-foreground">Grand Total</div>
                                                <div className="text-2xl font-semibold">{formatPHP(grandTotal)}</div>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-3 md:items-end">
                                            <div className="flex items-center justify-between gap-3 md:justify-end">
                                                <div className="flex items-center gap-2">
                                                    <Checkbox
                                                        checked={allChecked}
                                                        onCheckedChange={(v) => toggleAll(Boolean(v))}
                                                        disabled={dLoading || posting || totalDetails === 0}
                                                    />
                                                    <span className="text-sm text-muted-foreground">Select all</span>
                                                </div>

                                                <div className="text-xs text-muted-foreground">
                                                    {anyChecked ? "Ready to post" : "Select at least one CCM"}
                                                </div>
                                            </div>

                                            <Button
                                                className="h-12 w-full rounded-xl md:min-w-[320px]"
                                                onClick={onPost}
                                                disabled={!activeId || !anyChecked || posting}
                                            >
                                                {posting ? (
                                                    <>
                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                        Posting…
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle2 className="mr-2 h-4 w-4" />
                                                        Post Transmittal
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
