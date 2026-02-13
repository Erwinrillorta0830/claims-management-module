    //src/modules/financial-management-system/claims-management/generate-transmittals/components/GenerateTransmittalPage.tsx
    "use client";

    import * as React from "react";
    import { toast } from "sonner";
    import { Loader2, ReceiptText, RefreshCw } from "lucide-react";

    import { Card } from "@/components/ui/card";
    import { Label } from "@/components/ui/label";
    import { Button } from "@/components/ui/button";
    import { Badge } from "@/components/ui/badge";
    import { Separator } from "@/components/ui/separator";

    import { AsyncCombobox } from "./AsyncCombobox";
    import { AvailableCCMList } from "./AvailableCCMList";

    import { useAvailableCCMs } from "../hooks/useAvailableCCMs";
    import {
        createTransmittal,
        searchSupplierRepresentatives,
        searchSuppliers,
    } from "../providers/transmittalApi";

    import { formatPHP, toNumberSafe } from "../utils/format";

    type Pick = { id: number; label: string };

    const SUPPLIER_MIN_CHARS = 2;

    export default function GenerateTransmittalPage() {
        // Step 1
        const [supplier, setSupplier] = React.useState<Pick | null>(null);

        // Step 2
        const [rep, setRep] = React.useState<Pick | null>(null);

        // Step 2 cache: preload reps so clicking shows immediately (no typing needed)
        const [repCache, setRepCache] = React.useState<Pick[]>([]);
        const [repCacheLoading, setRepCacheLoading] = React.useState(false);

        // Step 3 (inline list)
        const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
        const [submitting, setSubmitting] = React.useState(false);

        const step1Done = !!supplier?.id;
        const step2Done = step1Done && !!rep?.id;

        // ✅ Enable fetching only when supplier+rep are both selected
        const { rows, loading, error, reload } = useAvailableCCMs({
            supplierId: supplier?.id ?? null,
            enabled: step2Done,
        });

        // Reset downstream when supplier changes
        React.useEffect(() => {
            setRep(null);
            setSelectedIds([]);
            setRepCache([]);
        }, [supplier?.id]);

        // Preload all supplier representatives ON supplier selection
        React.useEffect(() => {
            let mounted = true;
            const controller = new AbortController();

            async function preloadReps() {
                if (!supplier?.id) return;

                try {
                    setRepCacheLoading(true);
                    // q = "" => "show all"
                    const reps = await searchSupplierRepresentatives(
                        supplier.id,
                        "",
                        controller.signal
                    );
                    if (!mounted) return;
                    setRepCache(Array.isArray(reps) ? reps : []);
                } catch (e: any) {
                    // ignore abort
                    if (String(e?.name) === "AbortError") return;
                    if (!mounted) return;
                    setRepCache([]);
                    toast.error(String(e?.message ?? e));
                } finally {
                    if (mounted) setRepCacheLoading(false);
                }
            }

            preloadReps();

            return () => {
                mounted = false;
                controller.abort();
            };
        }, [supplier?.id]);

        // Reset memo selection when rep changes (recommended)
        React.useEffect(() => {
            setSelectedIds([]);
        }, [rep?.id]);

        const selectedTotal = React.useMemo(() => {
            const map = new Map(rows.map((r) => [r.id, toNumberSafe(r.amount)]));
            return selectedIds.reduce((sum, id) => sum + (map.get(id) ?? 0), 0);
        }, [rows, selectedIds]);

        const canGenerate = step2Done && selectedIds.length > 0 && !submitting;

        function toggle(id: number, checked: boolean) {
            setSelectedIds((prev) => {
                if (checked) return prev.includes(id) ? prev : [...prev, id];
                return prev.filter((x) => x !== id);
            });
        }

        function toggleAll(checked: boolean) {
            if (!checked) return setSelectedIds([]);
            setSelectedIds(rows.map((r) => r.id));
        }

        async function onGenerate() {
            if (!supplier?.id || !rep?.id || selectedIds.length === 0) return;

            try {
                setSubmitting(true);

                const res = await createTransmittal({
                    supplier_id: supplier.id,
                    supplier_representative_id: rep.id,
                    customer_memo_ids: selectedIds,
                });

                toast.success(`Transmittal created: ${res.transmittal_no}`);

                // ✅ reset page to blank
                setSelectedIds([]);
                setRep(null);
                setSupplier(null);
            } catch (e: any) {
                toast.error(String(e?.message ?? e));
            } finally {
                setSubmitting(false);
            }
        }

        // ✅ Supplier: enforce 2 chars before hitting API
        const fetchSuppliersMin2 = React.useCallback(
            async (q: string, signal?: AbortSignal) => {
                const term = String(q ?? "").trim();
                if (term.length < SUPPLIER_MIN_CHARS) return [];
                return searchSuppliers(term, signal);
            },
            []
        );

        // ✅ Rep: no typing required.
        // - if q is empty => return preloaded reps (all)
        // - if q has text => filter preloaded reps (fast) OR fallback to API if you prefer
        const fetchRepsShowAllOnEmpty = React.useCallback(
            async (q: string, signal?: AbortSignal) => {
                if (!supplier?.id) return [];
                const term = String(q ?? "").trim();

                // empty query => show all cached reps
                if (term.length === 0) return repCache;

                // filter cache locally
                const lower = term.toLowerCase();
                const filtered = repCache.filter((r) =>
                    String(r.label ?? "").toLowerCase().includes(lower)
                );

                // if cache has results, use it
                if (filtered.length > 0) return filtered;

                // fallback (optional): hit API if not found in cache
                return searchSupplierRepresentatives(supplier.id, term, signal);
            },
            [supplier?.id, repCache]
        );

        return (
            <div className="space-y-4 p-4 pb-24 md:p-6 md:pb-24">
                {/* Header with Total */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-0.5">
                        <h1 className="text-lg font-semibold tracking-tight">
                            Generate Transmittal
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Select supplier → representative → choose CCMs.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-mono">
                            Total: {formatPHP(selectedTotal)}
                        </Badge>
                        <Badge variant="outline" className="font-mono">
                            Selected: {selectedIds.length}
                        </Badge>
                    </div>
                </div>

                {/* Supplier selection */}
                <Card className="p-4">
                    <div className="space-y-1">
                        <div className="text-sm font-medium">Supplier Selection</div>
                        <div className="text-sm text-muted-foreground">
                            Choose a supplier and their representative
                        </div>
                    </div>

                    <Separator className="my-4" />

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-sm">Supplier</Label>
                            <AsyncCombobox
                                value={supplier}
                                onChange={setSupplier}
                                placeholder="Select supplier…"
                                searchPlaceholder={`Type at least ${SUPPLIER_MIN_CHARS} characters…`}
                                fetchItems={fetchSuppliersMin2}
                            />
                            <div className="text-xs text-muted-foreground">
                                Start typing (min {SUPPLIER_MIN_CHARS} chars) to search suppliers.
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm">Supplier Representative</Label>
                            <AsyncCombobox
                                value={rep}
                                onChange={setRep}
                                disabled={!step1Done}
                                placeholder={step1Done ? "Select representative…" : "Select supplier first"}
                                searchPlaceholder="Search name/email/contact…"
                                emptyHint={step1Done ? "No representatives found." : "Select supplier first"}
                                fetchItems={fetchRepsShowAllOnEmpty}
                            />


                            <div className="text-xs text-muted-foreground">
                                {step1Done
                                    ? repCacheLoading
                                        ? "Loading representatives…"
                                        : "Click to show all representatives (no typing required)."
                                    : "Select a supplier first."}
                            </div>
                        </div>

                        <div className="text-sm text-muted-foreground pt-1">
                            {step2Done
                                ? "Available CCMs will load below. Select items then generate using the button at the bottom."
                                : "Select supplier and representative to load available CCMs."}
                        </div>
                    </div>
                </Card>

                {/* Inline CCM list */}
                <Card className="p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-0.5">
                            <div className="text-sm font-medium">
                                Available CCMs{" "}
                                <span className="text-muted-foreground">
                    ({step2Done ? rows.length : 0})
                  </span>
                            </div>
                            <div className="text-sm text-muted-foreground">
                                Select CCMs to include in the transmittal
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={reload}
                                disabled={!step2Done || loading}
                            >
                                <RefreshCw
                                    className={loading ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"}
                                />
                                Refresh
                            </Button>
                        </div>
                    </div>

                    {error ? (
                        <div className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
                            <div className="text-sm font-medium text-destructive">
                                Failed to load CCMs
                            </div>
                            <div className="mt-1 text-sm text-muted-foreground">{error}</div>
                        </div>
                    ) : null}

                    <div className="mt-4">
                        <AvailableCCMList
                            rows={step2Done ? rows : []}
                            loading={step2Done ? loading : false}
                            selectedIds={selectedIds}
                            onToggle={(id, checked) => toggle(id, checked)}
                            onToggleAll={toggleAll}
                        />
                    </div>
                </Card>

                {/* Bottom action bar */}
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                    <div className="flex items-center gap-2" />
                    <Button type="button" disabled={!canGenerate} onClick={onGenerate}>
                        {submitting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Generating…
                            </>
                        ) : (
                            <>
                                <ReceiptText className="mr-2 h-4 w-4" />
                                Generate Transmittal
                            </>
                        )}
                    </Button>
                </div>
            </div>
        );
    }
