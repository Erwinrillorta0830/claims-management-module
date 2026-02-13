// src/modules/financial-management-system/claims-management/for-receiving/components/ForReceivingPage.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, Search, Send, X } from "lucide-react";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import type { TransmittalRow } from "../utils/types";
import { formatDateTime, formatPHP, toNumberSafe } from "../utils/format";

import { useTransmittals } from "../hooks/useTransmittals";
import { useTransmittalCounts } from "../hooks/useTransmittalCounts";
import { useTransmittalDetails } from "../hooks/useTransmittalDetails";

import AddCCMDialog from "./AddCCMDialog";
import { TransmittalDetailsSheet } from "./TransmittalDetailsSheet";
import * as api from "../providers/receivingApi";

function safeMemoNo(memo_number: any, customer_memo_id: any) {
    const v = typeof memo_number === "string" ? memo_number.trim() : memo_number;
    if (!v || v === "null" || v === "undefined") return `CCM #${customer_memo_id}`;
    return String(v);
}

function normalizeStatus(s?: string | null) {
    return (s ?? "").trim();
}

function safeText(v: any) {
    return typeof v === "string" ? v : v == null ? "" : String(v);
}

export default function ForReceivingPage() {
    // ✅ Left search (server-driven because your hook supports q)
    const [search, setSearch] = React.useState("");

    const { rows, loading, error, reload } = useTransmittals({
        q: search,
        supplierId: null,
    });

    const ids = React.useMemo(() => rows.map((r) => r.id), [rows]);
    const { counts } = useTransmittalCounts(ids);

    const [activeId, setActiveId] = React.useState<number | null>(null);

    const active = React.useMemo<TransmittalRow | null>(() => {
        if (!activeId) return null;
        return rows.find((r) => r.id === activeId) ?? null;
    }, [rows, activeId]);

    // ✅ Keep selection stable; auto-select first when list changes
    React.useEffect(() => {
        if (!rows.length) {
            setActiveId(null);
            return;
        }

        const stillExists = activeId != null && rows.some((r) => r.id === activeId);
        if (stillExists) return;

        setActiveId(rows[0].id);
    }, [rows, activeId]);

    /**
     * ✅ Desktop detection (JS-driven)
     * We’ll keep your deterministic layout logic.
     */
    const [isMdUp, setIsMdUp] = React.useState(false);
    React.useEffect(() => {
        const mql = window.matchMedia("(min-width: 768px)");
        const onChange = () => setIsMdUp(mql.matches);
        onChange();
        mql.addEventListener("change", onChange);
        return () => mql.removeEventListener("change", onChange);
    }, []);

    const [sheetOpen, setSheetOpen] = React.useState(false);

    // on mobile (< md), open sheet when selecting a transmittal (same behavior)
    React.useEffect(() => {
        if (!isMdUp && active) setSheetOpen(true);
    }, [isMdUp, active]);

    const transmittalId = active?.id ?? null;

    const {
        rows: detailRows,
        loading: detailsLoading,
        error: detailsError,
        reload: reloadDetails,
    } = useTransmittalDetails(transmittalId ?? 0, !!transmittalId);

    const [addOpen, setAddOpen] = React.useState(false);
    const [sending, setSending] = React.useState(false);
    const [busyRemove, setBusyRemove] = React.useState<number | null>(null);

    async function onRemoveLine(detailId: number) {
        if (sending) return;

        try {
            setBusyRemove(detailId);
            await api.removeDetailLine(detailId);
            toast.success("Removed CCM line.");
            reloadDetails?.();
            reload?.();
        } catch (e: any) {
            toast.error(e?.message ?? "Failed to remove line.");
        } finally {
            setBusyRemove(null);
        }
    }

    async function onSendToPayment() {
        if (!active) return;

        try {
            setSending(true);
            await api.sendTransmittalToPayment(active.id);
            toast.success("Sent to Payment.");

            setActiveId(null);
            await Promise.resolve(reload?.());
        } catch (e: any) {
            toast.error(e?.message ?? "Failed to send to payment.");
        } finally {
            setSending(false);
        }
    }

    // ✅ Deterministic desktop layout
    const layoutStyle: React.CSSProperties | undefined = isMdUp
        ? { gridTemplateColumns: "420px minmax(0, 1fr)", alignItems: "start" }
        : undefined;

    const ccmCount = Array.isArray(detailRows) ? detailRows.length : 0;

    return (
        <div className="w-full min-w-0 space-y-4 p-4 md:p-6">
            {/* Header */}
            <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight">For Receiving</h1>
                <p className="text-sm text-muted-foreground">
                    Review and edit transmittals before payment processing
                </p>
            </div>

            {/* Callout */}
            <Card className="border-muted">
                <CardContent className="p-4 text-sm text-muted-foreground">
                    Review transmittals, add or remove CCMs as needed, then confirm to send to payment processing.
                </CardContent>
            </Card>

            {/* ✅ Side-by-side when isMdUp=true */}
            <div
                className={cn("grid w-full min-w-0 gap-4", !isMdUp && "grid-cols-1")}
                style={layoutStyle}
            >
                {/* Left column */}
                <Card className="min-w-0">
                    <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-semibold">Transmittals</div>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className="font-mono">
                                    {loading ? "…" : `${rows.length}`}
                                </Badge>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="cursor-pointer"
                                    onClick={() => reload?.()}
                                    disabled={loading}
                                >
                                    <RefreshCw className={loading ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />
                                    Refresh
                                </Button>
                            </div>
                        </div>

                        {/* ✅ Search */}
                        <div className="mt-3 relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search TRN / supplier / rep…"
                                className="pl-9"
                            />
                        </div>

                        <div className="mt-2 text-xs text-muted-foreground">Awaiting review</div>
                    </div>

                    <Separator />

                    <ScrollArea className="max-h-[520px] md:max-h-[calc(100vh-240px)]">
                        <div className="space-y-2 p-4">
                            {loading ? (
                                <Card className="p-4 text-sm text-muted-foreground">Loading…</Card>
                            ) : error ? (
                                <Card className="border-destructive/30 bg-destructive/5 p-4">
                                    <div className="text-sm font-medium text-destructive">Failed to load</div>
                                    <div className="mt-1 text-sm text-muted-foreground">{String(error)}</div>
                                </Card>
                            ) : rows.length === 0 ? (
                                <Card className="p-6 text-center text-sm text-muted-foreground">
                                    No transmittals for receiving.
                                </Card>
                            ) : (
                                rows.map((t) => {
                                    const isActiveRow = t.id === activeId;

                                    const supplier =
                                        t.supplier_name ?? (t.supplier_id ? `Supplier #${t.supplier_id}` : "—");

                                    const rep =
                                        (t as any)?.representative_name ??
                                        (t as any)?.supplier_representative_name ??
                                        ((t as any)?.supplier_representative_id
                                            ? `Rep #${(t as any)?.supplier_representative_id}`
                                            : "");

                                    const count = counts?.[t.id];

                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => {
                                                setActiveId(t.id);
                                                if (!isMdUp) setSheetOpen(true);
                                            }}
                                            className={cn(
                                                "w-full rounded-xl border bg-background p-4 text-left transition",
                                                "hover:bg-muted/50",
                                                isActiveRow && "border-foreground/30 ring-1 ring-foreground/10"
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

                                                    {rep ? (
                                                        <div className="mt-1 truncate text-xs text-muted-foreground">
                                                            {rep}
                                                        </div>
                                                    ) : null}

                                                    <div className="mt-2 text-xs text-muted-foreground">
                                                        {typeof count === "number" ? `${count} CCMs` : "CCMs…"}
                                                    </div>
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <Badge variant="secondary" className="rounded-full">
                                                        FOR RECEIVING
                                                    </Badge>

                                                    <div className="mt-2 text-xs text-muted-foreground">Total</div>
                                                    <div className="font-mono text-sm font-semibold">
                                                        {formatPHP(toNumberSafe(t.total_amount))}
                                                    </div>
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
                <div className="min-w-0 space-y-4">
                    {!active ? (
                        <Card className="p-10 text-center text-sm text-muted-foreground">
                            Select a transmittal on the left to view details.
                        </Card>
                    ) : (
                        <>
                            {/* Details card (payment-style) */}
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
                                            {normalizeStatus(active.status) || "FOR RECEIVING"}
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

                            {/* CCM list card (table + sticky header + scroll like For Payment) */}
                            <Card className="min-w-0 overflow-hidden">
                                <CardHeader className="flex flex-row items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <CardTitle className="text-base">Customer Credit Memos</CardTitle>
                                        <div className="mt-1 text-sm text-muted-foreground">
                                            {detailsLoading ? "Loading…" : `${ccmCount} CCM(s) in this transmittal`}
                                        </div>
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="shrink-0 cursor-pointer"
                                        onClick={() => setAddOpen(true)}
                                        disabled={sending || detailsLoading}
                                    >
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add CCM
                                    </Button>
                                </CardHeader>

                                <Separator />

                                <CardContent className="min-w-0 p-0">
                                    {detailsError ? (
                                        <div className="p-6 text-sm text-destructive">{String(detailsError)}</div>
                                    ) : null}

                                    <div className="rounded-xl border m-6 mt-5">
                                        <ScrollArea className="h-[340px]">
                                            <Table>
                                                <TableHeader className="sticky top-0 z-10 bg-background">
                                                    <TableRow>
                                                        <TableHead className="w-[220px]">CCM Number</TableHead>
                                                        <TableHead>Description</TableHead>
                                                        <TableHead className="w-[160px] text-right">Amount</TableHead>
                                                        <TableHead className="w-[56px]" />
                                                    </TableRow>
                                                </TableHeader>

                                                <TableBody>
                                                    {detailsLoading ? (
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
                                                    ) : !detailRows?.length ? (
                                                        <TableRow>
                                                            <TableCell
                                                                colSpan={4}
                                                                className="py-10 text-center text-sm text-muted-foreground"
                                                            >
                                                                No CCM lines.
                                                            </TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        detailRows.map((r: any) => {
                                                            const isRemoving = busyRemove === Number(r.id);

                                                            return (
                                                                <TableRow key={r.id}>
                                                                    <TableCell className="font-medium">
                                                                        {safeMemoNo(r.memo_number, r.customer_memo_id)}
                                                                    </TableCell>

                                                                    <TableCell className="text-sm text-muted-foreground">
                                                                        <div className="line-clamp-2">
                                                                            {safeText(r.reason) || "—"}
                                                                        </div>
                                                                    </TableCell>

                                                                    <TableCell className="text-right font-medium">
                                                                        {formatPHP(toNumberSafe(r.amount))}
                                                                    </TableCell>

                                                                    <TableCell className="text-right">
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="cursor-pointer text-destructive hover:text-destructive"
                                                                            onClick={() => onRemoveLine(Number(r.id))}
                                                                            disabled={sending || detailsLoading || isRemoving}
                                                                            title="Remove"
                                                                        >
                                                                            {isRemoving ? (
                                                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                                            ) : (
                                                                                <X className="h-4 w-4" />
                                                                            )}
                                                                        </Button>
                                                                    </TableCell>
                                                                </TableRow>
                                                            );
                                                        })
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </ScrollArea>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* ✅ Sticky action bar (same idea as For Payment) */}
                            <Card className="sticky bottom-4 z-20 min-w-0 overflow-hidden border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                                <div className="p-4 md:p-5">
                                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                        <div className="flex items-center gap-4">
                                            <div>
                                                <div className="text-xs text-muted-foreground">CCMs</div>
                                                <div className="text-2xl font-semibold">{ccmCount}</div>
                                            </div>

                                            <div className="h-10 w-px bg-border" />

                                            <div>
                                                <div className="text-xs text-muted-foreground">Grand Total</div>
                                                <div className="text-2xl font-semibold">
                                                    {formatPHP(toNumberSafe(active.total_amount))}
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            className="h-12 w-full rounded-xl md:min-w-[320px] cursor-pointer"
                                            onClick={onSendToPayment}
                                            disabled={sending || detailsLoading || !active}
                                        >
                                            {sending ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Sending…
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="mr-2 h-4 w-4" />
                                                    Confirm &amp; Send to Payment
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            </Card>

                            <AddCCMDialog
                                open={addOpen}
                                onOpenChange={setAddOpen}
                                transmittalId={active.id}
                                supplierId={active.supplier_id ?? null}
                                existingMemoIds={detailRows
                                    .map((d: any) => Number(d.customer_memo_id))
                                    .filter(Boolean)}
                                onAdded={() => {
                                    setAddOpen(false);
                                    reloadDetails?.();
                                    reload?.();
                                }}
                            />
                        </>
                    )}
                </div>
            </div>

            {/* Mobile sheet only (< md) */}
            {!isMdUp ? (
                <TransmittalDetailsSheet
                    open={sheetOpen}
                    onOpenChange={setSheetOpen}
                    transmittal={active}
                    onAfterUpdate={() => {
                        reloadDetails?.();
                        reload?.();
                    }}
                />
            ) : null}
        </div>
    );
}
