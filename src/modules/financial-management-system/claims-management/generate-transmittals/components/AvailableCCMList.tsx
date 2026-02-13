"use client";

import * as React from "react";
import type { CCMRow } from "../utils/types";
import { formatPHP, toNumberSafe } from "../utils/format";

import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

type Props = {
    rows: CCMRow[];
    loading: boolean;
    selectedIds: number[];
    onToggle: (id: number, checked: boolean) => void;
    onToggleAll: (checked: boolean) => void;
};

export function AvailableCCMList({
                                     rows,
                                     loading,
                                     selectedIds,
                                     onToggle,
                                     onToggleAll,
                                 }: Props) {
    const selectedSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);

    const allChecked = rows.length > 0 && rows.every((r) => selectedSet.has(r.id));
    const anyChecked = rows.some((r) => selectedSet.has(r.id));

    return (
        <div className="space-y-3">
            {/* Top row actions (keeps it minimal) */}
            <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                    {rows.length ? (
                        <>
                            {rows.length} item(s)
                            {anyChecked ? (
                                <>
                                    {" "}•{" "}
                                    <span className="text-foreground font-medium">
                    {selectedIds.length} selected
                  </span>
                                </>
                            ) : null}
                        </>
                    ) : (
                        <>No items</>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={loading || rows.length === 0}
                        onClick={() => onToggleAll(!allChecked)}
                    >
                        {allChecked ? "Clear all" : "Select all"}
                    </Button>
                </div>
            </div>

            {/* List */}
            <ScrollArea className="h-[60vh] pr-2">
                <div className="space-y-2">
                    {loading ? (
                        Array.from({ length: 7 }).map((_, i) => (
                            <Card key={i} className="p-4">
                                <div className="flex items-start gap-3">
                                    <Skeleton className="h-5 w-5 rounded" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-56" />
                                        <Skeleton className="h-3 w-96" />
                                    </div>
                                    <Skeleton className="h-6 w-24 rounded-full" />
                                </div>
                            </Card>
                        ))
                    ) : rows.length === 0 ? (
                        <Card className="p-6 text-center text-sm text-muted-foreground">
                            No available customer memos for this supplier.
                        </Card>
                    ) : (
                        rows.map((r) => {
                            const checked = selectedSet.has(r.id);
                            const amount = formatPHP(toNumberSafe(r.amount));

                            return (
                                <Card
                                    key={r.id}
                                    className="p-4 transition hover:bg-muted/40"
                                >
                                    <div className="flex items-start gap-3">
                                        <Checkbox
                                            checked={checked}
                                            onCheckedChange={(v) => onToggle(r.id, Boolean(v))}
                                            aria-label={`Select ${r.memo_number}`}
                                            className="mt-1"
                                        />

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="truncate font-semibold">
                                                        {r.memo_number || "—"}
                                                    </div>
                                                    <div
                                                        className="mt-0.5 line-clamp-2 text-sm text-muted-foreground"
                                                        title={r.reason ?? ""}
                                                    >
                                                        {r.reason ?? "—"}
                                                    </div>
                                                </div>

                                                <div className="shrink-0">
                                                    <div className="rounded-full border bg-background px-3 py-1 text-xs font-mono">
                                                        {amount}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            );
                        })
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
