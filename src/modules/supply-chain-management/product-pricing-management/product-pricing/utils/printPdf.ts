// src/modules/supply-chain-management/product-pricing-management/product-pricing/utils/printPdf.ts
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import type { ProductRow, ProductTierKey, Unit } from "../types";

function safeStr(v: any) {
    const s = String(v ?? "").trim();
    if (!s || s === "undefined" || s === "null") return "";
    return s;
}

function money(v: any) {
    const n = Number(v);
    if (!Number.isFinite(n)) return "";
    return n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function tierValue(p: ProductRow, tier: ProductTierKey) {
    if (tier === "A") return (p as any).priceA;
    if (tier === "B") return (p as any).priceB;
    if (tier === "C") return (p as any).priceC;
    if (tier === "D") return (p as any).priceD;
    return (p as any).priceE;
}

function buildGroupKey(p: ProductRow) {
    const pid = Number((p as any).parent_id ?? 0);
    if (Number.isFinite(pid) && pid > 0) return pid;
    return Number((p as any).product_id);
}

function pickBase(items: ProductRow[]) {
    const parent = items.find((x) => (x as any).parent_id == null);
    const base = parent ?? items[0];
    return {
        name: safeStr((base as any)?.product_name) || "—",
        code: safeStr((base as any)?.product_code) || "—",
        barcode: safeStr((base as any)?.barcode) || "",
    };
}

type Options = {
    paper?: "a4" | "legal" | "a3";
    orientation?: "landscape" | "portrait";
    fontSize?: number; // baseline
    compact?: boolean;
    includeBarcode?: boolean;
};

export function generatePricingMatrixPdf(args: {
    rows: ProductRow[];
    filtersText: string;
    lookups: {
        unitName: (id: number | null | undefined) => string;
        units?: Unit[];
    };
    options?: Options;
}) {
    const { rows, filtersText, lookups } = args;
    const opts: Options = args.options ?? {};

    const paper = opts.paper ?? "a4";
    const orientation = opts.orientation ?? "landscape";
    const includeBarcode = opts.includeBarcode ?? true;
    const compact = opts.compact ?? true;

    const TIERS: ProductTierKey[] = ["A", "B", "C", "D", "E"];

    const doc = new jsPDF({ orientation, unit: "pt", format: paper });

    // used units in THIS set
    const usedUnitIds = Array.from(
        new Set(
            (rows ?? [])
                .map((r) => Number((r as any).unit_of_measurement))
                .filter((n) => Number.isFinite(n) && n > 0),
        ),
    );

    const usedUnits = usedUnitIds
        .map((id) => ({ id, label: safeStr(lookups.unitName(id)) || String(id) }))
        .sort((a, b) => a.label.localeCompare(b.label));

    const now = new Date();
    const generated = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

    // -------------------------
    // Group rows (one row per parent/base product)
    // -------------------------
    const groups = new Map<number, ProductRow[]>();
    for (const r of rows ?? []) {
        const k = buildGroupKey(r);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(r);
    }

    const groupList = Array.from(groups.entries()).map(([k, items]) => {
        const byUnit = new Map<number, ProductRow>();
        for (const it of items) {
            const uid = Number((it as any).unit_of_measurement);
            if (Number.isFinite(uid) && uid > 0) byUnit.set(uid, it);
        }
        const base = pickBase(items);
        return {
            key: k,
            product_name: base.name,
            product_code: base.code,
            barcode: base.barcode,
            byUnit,
        };
    });

    groupList.sort((a, b) => a.product_name.localeCompare(b.product_name));

    // -------------------------
    // Header text
    // -------------------------
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Product Pricing Matrix", 40, 36);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Generated: ${generated}`, doc.internal.pageSize.getWidth() - 220, 36);
    doc.text(filtersText ? `Filters: ${filtersText}` : "Filters: (none)", 40, 56);

    // -------------------------
    // Build nested headers
    // -------------------------
    const uomCount = Math.max(usedUnits.length, 1);

    const headRow1: any[] = [
        { content: "Product", rowSpan: 2 },
        { content: "Code", rowSpan: 2 },
    ];

    if (includeBarcode) headRow1.push({ content: "Barcode", rowSpan: 2 });

    for (const t of TIERS) {
        headRow1.push({ content: t, colSpan: uomCount, styles: { halign: "center" } });
    }

    const headRow2: any[] = [];
    for (const t of TIERS) {
        if (usedUnits.length === 0) {
            headRow2.push({ content: "—", styles: { halign: "center" } });
            continue;
        }
        for (const u of usedUnits) headRow2.push({ content: u.label, styles: { halign: "center" } });
    }

    // -------------------------
    // Body rows
    // -------------------------
    const body: any[] = groupList.map((g) => {
        const rowCells: any[] = [g.product_name, g.product_code];
        if (includeBarcode) rowCells.push(g.barcode);

        for (const t of TIERS) {
            if (usedUnits.length === 0) {
                rowCells.push("");
                continue;
            }
            for (const u of usedUnits) {
                const variant = g.byUnit.get(u.id);
                rowCells.push(variant ? money(tierValue(variant, t)) : "");
            }
        }
        return rowCells;
    });

    // -------------------------
    // Auto-fit widths when columns are too many (your “overpopulated” issue)
    // -------------------------
    const pageW = doc.internal.pageSize.getWidth();
    const marginX = 24;

    const fixedProductW = Math.min(240, Math.max(180, pageW * 0.22));
    const fixedCodeW = 80;
    const fixedBarcodeW = includeBarcode ? 110 : 0;

    const fixedW = fixedProductW + fixedCodeW + fixedBarcodeW;
    const priceCols = TIERS.length * uomCount;
    const avail = Math.max(200, pageW - marginX * 2 - fixedW);
    const priceCellW = Math.max(34, Math.floor(avail / Math.max(1, priceCols)));

    const baselineFont = Number.isFinite(opts.fontSize) ? Number(opts.fontSize) : 6;
    // If too many columns, shrink font a bit more
    const overloadFactor = priceCols > 20 ? 2 : priceCols > 16 ? 1 : 0;
    const fontSize = Math.max(5, Math.min(9, baselineFont - overloadFactor));

    const cellPadding = compact ? 3 : 5;

    autoTable(doc, {
        startY: 72,
        head: [headRow1, headRow2],
        body,
        theme: "grid",
        margin: { left: marginX, right: marginX },

        styles: {
            font: "helvetica",
            fontSize,
            cellPadding,
            overflow: "linebreak",
            valign: "middle",
            lineWidth: 0.4,
        },

        headStyles: {
            fontStyle: "bold",
            halign: "center",
            valign: "middle",
        },

        columnStyles: {
            0: { cellWidth: fixedProductW },
            1: { cellWidth: fixedCodeW },
            ...(includeBarcode ? { 2: { cellWidth: fixedBarcodeW } } : {}),
            // price columns
            ...(() => {
                const startIdx = includeBarcode ? 3 : 2;
                const map: Record<number, any> = {};
                for (let i = 0; i < priceCols; i++) map[startIdx + i] = { cellWidth: priceCellW, halign: "right" };
                return map;
            })(),
        },

        didDrawPage: () => {
            const pageCount = doc.getNumberOfPages();
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            doc.setFontSize(8);
            doc.text(`Page ${doc.getCurrentPageInfo().pageNumber} of ${pageCount}`, pageWidth - 90, pageHeight - 16);
        },
    });

    // jsPDF TS shim safety
    const anyDoc = doc as any;
    if (!anyDoc.getCurrentPageInfo && anyDoc.internal?.getCurrentPageInfo) {
        anyDoc.getCurrentPageInfo = () => anyDoc.internal.getCurrentPageInfo();
    }

    doc.save("product-pricing-matrix.pdf");
}
