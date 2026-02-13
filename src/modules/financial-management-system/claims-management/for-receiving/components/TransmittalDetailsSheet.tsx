// src/modules/financial-management-system/claims-management/for-receiving/components/TransmittalDetailsSheet.tsx
"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Plus, X, Send } from "lucide-react";

import type { TransmittalRow } from "../utils/types";
import { formatDateTime, formatPHP, toNumberSafe } from "../utils/format";

import * as api from "../providers/receivingApi";
import { useTransmittalDetails } from "../hooks/useTransmittalDetails";

import AddCCMDialog from "./AddCCMDialog";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

function safeMemoNo(memo_number: any, customer_memo_id: any) {
    const v = typeof memo_number === "string" ? memo_number.trim() : memo_number;
    if (!v || v === "null" || v === "undefined") return `CCM #${customer_memo_id}`;
    return String(v);
}

export function TransmittalDetailsSheet({
                                            open,
                                            onOpenChange,
                                            transmittal,
                                            onAfterUpdate,
                                        }: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    transmittal: TransmittalRow | null;
    onAfterUpdate: () => void;
}) {
    const id = transmittal?.id ?? null;

    // ✅ pass number (avoid null type mismatch)
    const { rows, loading, error, reload } = useTransmittalDetails(id ?? 0, open && !!id);

    const [busyRemove, setBusyRemove] = React.useState<number | null>(null);
    const [addOpen, setAddOpen] = React.useState(false);
    const [sending, setSending] = React.useState(false);

    // reset volatile states when switching transmittals or closing
    React.useEffect(() => {
        if (!open) {
            setBusyRemove(null);
            setAddOpen(false);
            setSending(false);
            return;
        }
        setBusyRemove(null);
        setAddOpen(false);
        setSending(false);
    }, [open, id]);

    async function onRemove(detailId: number) {
        if (!id) return;
        if (sending) return;

        try {
            setBusyRemove(detailId);
            await api.removeDetailLine(detailId);
            toast.success("CCM removed.");
            reload();
            onAfterUpdate();
        } catch (e: any) {
            toast.error(String(e?.message ?? e));
        } finally {
            setBusyRemove(null);
        }
    }

    async function onSendToPayment() {
        if (!id) return;
        if (sending) return;

        try {
            setSending(true);
            await api.sendTransmittalToPayment(id);
            toast.success("Sent to Payment.");

            setAddOpen(false);
            onOpenChange(false);

            onAfterUpdate();
        } catch (e: any) {
            toast.error(String(e?.message ?? e));
        } finally {
            setSending(false);
        }
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className={[
                    "w-full",
                    "sm:max-w-2xl",
                    "lg:max-w-4xl",
                    "xl:max-w-5xl",
                    "min-w-0 overflow-hidden",
                ].join(" ")}
            >
                <SheetHeader className="mb-4">
                    <SheetTitle className="text-base">Transmittal Details</SheetTitle>
                </SheetHeader>

                {!transmittal ? (
                    <div className="text-sm text-muted-foreground">No transmittal selected.</div>
                ) : (
                    <div className="min-h-0 space-y-4">
                        {/* Summary */}
                        <Card>
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold">
                                            {transmittal.transmittal_no ?? `TRN-${transmittal.id}`}
                                        </div>

                                        <div className="mt-1 text-sm text-muted-foreground">
                                            {transmittal.supplier_name ??
                                                (transmittal.supplier_id ? `Supplier #${transmittal.supplier_id}` : "—")}
                                            {transmittal.representative_name ? (
                                                <span className="text-muted-foreground"> • {transmittal.representative_name}</span>
                                            ) : null}
                                        </div>
                                    </div>

                                    <Badge className="rounded-full px-3 py-1" variant="secondary">
                                        {String(transmittal.status ?? "FOR RECEIVING")}
                                    </Badge>
                                </div>

                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <div className="text-xs text-muted-foreground">Created</div>
                                        <div className="mt-1 text-sm">
                                            {transmittal.created_at ? formatDateTime(transmittal.created_at) : "—"}
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        <div className="text-xs text-muted-foreground">Grand Total</div>
                                        <div className="mt-1 text-xl font-semibold">
                                            {formatPHP(toNumberSafe(transmittal.total_amount))}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Lines */}
                        <Card className="min-h-0">
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-semibold">Customer Credit Memos</div>
                                        <div className="mt-1 text-sm text-muted-foreground">{rows.length} CCM(s)</div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="cursor-pointer"
                                            onClick={() => setAddOpen(true)}
                                            disabled={!id || sending}
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Add CCM
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="cursor-pointer"
                                            onClick={reload}
                                            disabled={loading || sending}
                                        >
                                            Refresh
                                        </Button>
                                    </div>
                                </div>

                                <Separator className="my-4" />

                                {error ? (
                                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                                        <div className="text-sm font-medium text-destructive">Failed to load</div>
                                        <div className="mt-1 text-sm text-muted-foreground">{String(error)}</div>
                                    </div>
                                ) : null}

                                <div className="rounded-lg border">
                                    <ScrollArea className="h-[420px] pr-2">
                                        <div className="space-y-2 p-3">
                                            {loading ? (
                                                Array.from({ length: 6 }).map((_, i) => (
                                                    <div key={i} className="rounded-lg border p-3">
                                                        <div className="h-4 w-56 animate-pulse rounded bg-muted" />
                                                        <div className="mt-2 h-3 w-80 animate-pulse rounded bg-muted" />
                                                    </div>
                                                ))
                                            ) : rows.length === 0 ? (
                                                <div className="p-6 text-center text-sm text-muted-foreground">
                                                    No CCM lines found.
                                                </div>
                                            ) : (
                                                rows.map((r: any) => {
                                                    const memoNo = safeMemoNo(r.memo_number, r.customer_memo_id);
                                                    const isRemoving = busyRemove === Number(r.id);

                                                    return (
                                                        <div key={r.id} className="rounded-lg border p-3">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div className="min-w-0">
                                                                    <div className="font-semibold">{memoNo}</div>
                                                                    <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                                        {r.reason ?? "—"}
                                                                    </div>
                                                                    <div className="mt-2 text-xs text-muted-foreground">
                                                                        Amount:{" "}
                                                                        <span className="font-mono text-foreground">
                                      {formatPHP(toNumberSafe(r.amount))}
                                    </span>
                                                                    </div>
                                                                </div>

                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="h-8 w-8 text-destructive hover:text-destructive"
                                                                    disabled={sending || loading || isRemoving}
                                                                    onClick={() => onRemove(Number(r.id))}
                                                                    title="Remove"
                                                                >
                                                                    {isRemoving ? (
                                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <X className="h-4 w-4" />
                                                                    )}
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </ScrollArea>
                                </div>

                                {/* Primary action */}
                                <div className="mt-4 flex justify-end">
                                    <Button
                                        className="cursor-pointer gap-2 rounded-full px-6"
                                        onClick={onSendToPayment}
                                        disabled={sending || loading || !id}
                                    >
                                        {sending ? (
                                            <>
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                Sending…
                                            </>
                                        ) : (
                                            <>
                                                <Send className="h-4 w-4" />
                                                Confirm &amp; Send to Payment
                                            </>
                                        )}
                                    </Button>
                                </div>

                                <AddCCMDialog
                                    open={addOpen}
                                    onOpenChange={setAddOpen}
                                    transmittalId={id}
                                    supplierId={transmittal?.supplier_id ?? null}
                                    existingMemoIds={rows.map((d: any) => Number(d.customer_memo_id)).filter(Boolean)}
                                    onAdded={() => {
                                        reload();
                                        onAfterUpdate();
                                    }}
                                />
                            </CardContent>
                        </Card>
                    </div>
                )}
            </SheetContent>
        </Sheet>
    );
}
