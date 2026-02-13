// src/modules/supply-chain-management/product-pricing-management/product-pricing/components/PrintPricingDialog.tsx
"use client";

import * as React from "react";
import type { ProductRow, Unit } from "../types";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generatePricingMatrixPdf } from "../utils/printPdf";

type Paper = "a4" | "legal" | "a3";
type Orient = "landscape" | "portrait";

type Props = {
    open: boolean;
    onOpenChange: (v: boolean) => void;

    rows: ProductRow[];
    filtersText: string;
    generatedAtText: string;

    unitName: (id: number | null | undefined) => string;
    units?: Unit[];
};

export default function PrintPricingDialog(props: Props) {
    const { open, onOpenChange, rows, filtersText, generatedAtText, unitName } = props;

    const [paper, setPaper] = React.useState<Paper>("a4");
    const [orientation, setOrientation] = React.useState<Orient>("landscape");
    const [fontSize, setFontSize] = React.useState<number>(6);
    const [compact, setCompact] = React.useState(true);
    const [includeBarcode, setIncludeBarcode] = React.useState(true);

    const downloadPdf = React.useCallback(() => {
        generatePricingMatrixPdf({
            rows,
            filtersText,
            lookups: { unitName },
            options: {
                paper,
                orientation,
                fontSize,
                compact,
                includeBarcode,
            },
        });
    }, [rows, filtersText, unitName, paper, orientation, fontSize, compact, includeBarcode]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            {/* Taller + better proportion than your screenshot */}
            <DialogContent className="w-[94vw] max-w-[760px] p-0 overflow-hidden">
                <div className="flex flex-col">
                    {/* Header */}
                    <div className="px-6 pt-6">
                        <div className="text-xl font-semibold leading-none">Print Editor</div>

                        <div className="mt-3 space-y-1">
                            <div className="text-xs text-muted-foreground">
                                Generated: <span className="text-foreground/80">{generatedAtText}</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                                Filters:{" "}
                                <span className="text-foreground/80">{filtersText ? filtersText : "(none)"}</span>
                            </div>
                        </div>

                        <Separator className="mt-5" />
                    </div>

                    {/* Body */}
                    <div className="px-6 py-5">
                        {/* Use “form rows” instead of awkward grid */}
                        <div className="grid gap-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Paper */}
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">Paper</Label>
                                    <Select value={paper} onValueChange={(v) => setPaper(v as Paper)}>
                                        <SelectTrigger className="h-11 rounded-xl">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="a4">A4</SelectItem>
                                            <SelectItem value="legal">Legal</SelectItem>
                                            <SelectItem value="a3">A3</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Orientation */}
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">Orientation</Label>
                                    <Select value={orientation} onValueChange={(v) => setOrientation(v as Orient)}>
                                        <SelectTrigger className="h-11 rounded-xl">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="landscape">Landscape</SelectItem>
                                            <SelectItem value="portrait">Portrait</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Font size */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">Font size</Label>
                                    <Select value={String(fontSize)} onValueChange={(v) => setFontSize(Number(v))}>
                                        <SelectTrigger className="h-11 rounded-xl">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="5">5</SelectItem>
                                            <SelectItem value="6">6</SelectItem>
                                            <SelectItem value="7">7</SelectItem>
                                            <SelectItem value="8">8</SelectItem>
                                            <SelectItem value="9">9</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Options (pill rows) */}
                                <div className="space-y-2">
                                    <Label className="text-xs text-muted-foreground">Options</Label>

                                    <div className="grid gap-2">
                                        <label className="flex items-center justify-between rounded-xl border px-4 py-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium leading-none">Compact</div>
                                                <div className="mt-1 text-xs text-muted-foreground">Tighter row height.</div>
                                            </div>
                                            <Switch checked={compact} onCheckedChange={setCompact} />
                                        </label>

                                        <label className="flex items-center justify-between rounded-xl border px-4 py-3">
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium leading-none">Barcode</div>
                                                <div className="mt-1 text-xs text-muted-foreground">Include barcode column.</div>
                                            </div>
                                            <Switch checked={includeBarcode} onCheckedChange={setIncludeBarcode} />
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer (separate section so it never overlaps controls) */}
                    <div className="border-t bg-background px-6 py-4">
                        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2">
                            <Button
                                variant="outline"
                                className="h-11 rounded-xl"
                                onClick={() => onOpenChange(false)}
                            >
                                Close
                            </Button>
                            <Button className="h-11 rounded-xl px-6" onClick={downloadPdf}>
                                Download PDF
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
