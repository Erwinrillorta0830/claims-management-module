"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
    Search,
    ArrowUpRight,
    Sparkles,
    SlidersHorizontal,
    Star,
    Boxes,
    Truck,
    ShoppingCart,
    Users,
    ClipboardList,
    Landmark,
    BarChart3,
    FileText,
    Banknote,
    Receipt,
    Scale,
    Wallet,
    Library,
    Settings,
    Timer,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

type TileStatus = "active" | "comingSoon";

type Tile = {
    id: string;
    title: string;
    description?: string;
    href?: string;
    status: TileStatus;

    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;

    meta?: {
        primary?: string;
        secondary?: string;
    };

    comingSoonMessage?: string;
};

type Section = {
    id: string;
    title: string;
    subtitle?: string;
    tiles: Tile[];
};

const SECTIONS: Section[] = [
    {
        id: "operations",
        title: "Operations",
        subtitle: "Core business systems for day-to-day execution",
        tiles: [
            {
                id: "sales-crm",
                title: "Sales / CRM",
                description: "Leads, quotations, sales orders, pricing",
                href: "/sales",
                status: "comingSoon",
                icon: Users,
                accentClass:
                    "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300",
                meta: { primary: "Sales", secondary: "CRM" },
                comingSoonMessage: "Sales / CRM is coming soon.",
            },
            {
                id: "customer-service",
                title: "Customer Service",
                description: "Tickets, complaints, RMA, service scheduling",
                href: "/customer-service",
                status: "comingSoon",
                icon: ClipboardList,
                accentClass:
                    "bg-sky-50 text-sky-700 dark:bg-sky-950/30 dark:text-sky-300",
                meta: { primary: "CS", secondary: "Support" },
                comingSoonMessage: "Customer Service is coming soon.",
            },
            {
                id: "fleet",
                title: "Fleet Management",
                description: "Vehicles, drivers, trips, maintenance",
                href: "/fleet",
                status: "comingSoon",
                icon: Truck,
                accentClass:
                    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300",
                meta: { primary: "Fleet", secondary: "Dispatch" },
                comingSoonMessage: "Fleet Management is coming soon.",
            },

            // ACTIVE NOW (mapped to /scm temporarily)
            {
                id: "inventory",
                title: "Inventory",
                description: "Stock, warehouses, lots/expiry, transfers",
                href: "/scm",
                status: "active",
                icon: Boxes,
                accentClass:
                    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
                meta: { primary: "INV", secondary: "Warehouse" },
            },
            {
                id: "logistics",
                title: "Logistics / Distribution",
                description: "Dispatch, delivery runs, proof of delivery",
                href: "/scm",
                status: "active",
                icon: Truck,
                accentClass:
                    "bg-teal-50 text-teal-700 dark:bg-teal-950/30 dark:text-teal-300",
                meta: { primary: "LOG", secondary: "Delivery" },
            },
            {
                id: "purchasing",
                title: "Purchasing & Procurement",
                description: "Suppliers, PO, receiving, forecasting",
                href: "/scm",
                status: "active",
                icon: ShoppingCart,
                accentClass:
                    "bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-300",
                meta: { primary: "PUR", secondary: "Buy" },
            },

            {
                id: "finance",
                title: "Finance",
                description: "AP/AR, disbursements, banking, reports",
                href: "/finance",
                status: "active",
                icon: Landmark,
                accentClass:
                    "bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300",
                meta: { primary: "FIN", secondary: "Accounting" },
            },
        ],
    },

    {
        id: "finance-suite",
        title: "Finance Suite",
        subtitle: "Full finance coverage (submodules will roll out incrementally)",
        tiles: [
            {
                id: "fin-coa",
                title: "Chart of Accounts",
                description: "Accounts structure and mapping",
                href: "/finance/chart-of-accounts",
                status: "comingSoon",
                icon: Library,
                accentClass:
                    "bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300",
                meta: { primary: "Core", secondary: "COA" },
                comingSoonMessage: "Chart of Accounts is coming soon.",
            },
            {
                id: "fin-gl",
                title: "General Ledger",
                description: "Journals, postings, GL drilldowns",
                href: "/finance/general-ledger",
                status: "comingSoon",
                icon: FileText,
                accentClass:
                    "bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300",
                meta: { primary: "Core", secondary: "GL" },
                comingSoonMessage: "General Ledger is coming soon.",
            },
            {
                id: "fin-ap",
                title: "Accounts Payable",
                description: "Bills/vouchers, payments, AP aging",
                href: "/finance/accounts-payable",
                status: "comingSoon",
                icon: Receipt,
                accentClass:
                    "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950/30 dark:text-fuchsia-300",
                meta: { primary: "AP", secondary: "Payables" },
                comingSoonMessage: "Accounts Payable suite is coming soon.",
            },
            {
                id: "fin-ar",
                title: "Accounts Receivable",
                description: "Invoices, collections, AR aging",
                href: "/finance/accounts-receivable",
                status: "comingSoon",
                icon: BarChart3,
                accentClass:
                    "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
                meta: { primary: "AR", secondary: "Receivables" },
                comingSoonMessage: "Accounts Receivable suite is coming soon.",
            },
            {
                id: "fin-banking",
                title: "Cash & Banking",
                description: "Cash position, bank accounts, reconciliation",
                href: "/finance/cash-banking",
                status: "comingSoon",
                icon: Wallet,
                accentClass:
                    "bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-200",
                meta: { primary: "Bank", secondary: "Cash" },
                comingSoonMessage: "Cash & Banking tools are coming soon.",
            },
            {
                id: "fin-tax",
                title: "Taxes",
                description: "VAT/withholding setup & reporting",
                href: "/finance/taxes",
                status: "comingSoon",
                icon: Scale,
                accentClass:
                    "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300",
                meta: { primary: "Tax", secondary: "Compliance" },
                comingSoonMessage: "Tax modules are coming soon.",
            },
            {
                id: "fin-budget",
                title: "Budgeting",
                description: "Budgets, cost centers, controls",
                href: "/finance/budgeting",
                status: "comingSoon",
                icon: Banknote,
                accentClass:
                    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300",
                meta: { primary: "Budget", secondary: "Control" },
                comingSoonMessage: "Budgeting is coming soon.",
            },
            {
                id: "fin-settings",
                title: "Finance Settings",
                description: "Terms, payment methods, finance master data",
                href: "/finance/settings",
                status: "comingSoon",
                icon: Settings,
                accentClass:
                    "bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200",
                meta: { primary: "Setup", secondary: "Config" },
                comingSoonMessage: "Finance settings pages are coming soon.",
            },
        ],
    },
];

function normalize(s: string) {
    return (s || "").toLowerCase().trim();
}

/**
 * InteractiveCard:
 * - subtle 3D tilt follows cursor (desktop)
 * - hover lift + active press
 * - works with keyboard focus as well (via focus-within)
 */
function InteractiveCard({
                             children,
                             disabled,
                             className,
                             onClick,
                         }: {
    children: React.ReactNode;
    disabled?: boolean;
    className?: string;
    onClick?: () => void;
}) {
    const ref = React.useRef<HTMLDivElement | null>(null);
    const raf = React.useRef<number | null>(null);

    const reset = React.useCallback(() => {
        const el = ref.current;
        if (!el) return;
        el.style.transform = "";
        el.style.setProperty("--mx", "50%");
        el.style.setProperty("--my", "50%");
    }, []);

    const onMove = React.useCallback(
        (e: React.MouseEvent) => {
            if (disabled) return;
            const el = ref.current;
            if (!el) return;

            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width; // 0..1
            const py = (e.clientY - r.top) / r.height; // 0..1

            const rotX = (0.5 - py) * 6; // subtle
            const rotY = (px - 0.5) * 6;

            // Use rAF to avoid too many style writes
            if (raf.current) cancelAnimationFrame(raf.current);
            raf.current = requestAnimationFrame(() => {
                el.style.setProperty("--mx", `${Math.round(px * 100)}%`);
                el.style.setProperty("--my", `${Math.round(py * 100)}%`);
                el.style.transform = `translateY(-2px) perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
            });
        },
        [disabled]
    );

    const onLeave = React.useCallback(() => {
        if (disabled) return;
        if (raf.current) cancelAnimationFrame(raf.current);
        reset();
    }, [disabled, reset]);

    React.useEffect(() => {
        return () => {
            if (raf.current) cancelAnimationFrame(raf.current);
        };
    }, []);

    return (
        <div
            ref={ref}
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            onClick={onClick}
            className={cn(
                "relative transition-transform duration-150 ease-out",
                "focus-within:-translate-y-[2px]",
                !disabled && "cursor-pointer",
                disabled && "cursor-default",
                className
            )}
            style={
                {
                    // CSS vars used for dynamic highlight
                    ["--mx" as any]: "50%",
                    ["--my" as any]: "50%",
                } as React.CSSProperties
            }
        >
            {/* Dynamic highlight that follows cursor */}
            <div
                aria-hidden
                className={cn(
                    "pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-150",
                    !disabled && "group-hover:opacity-100"
                )}
                style={{
                    background:
                        "radial-gradient(500px circle at var(--mx) var(--my), rgba(255,255,255,0.10), transparent 40%)",
                }}
            />
            {children}
        </div>
    );
}

export default function ERPMainDashboard() {
    const [q, setQ] = React.useState("");
    const [activeSection, setActiveSection] = React.useState<string>("all");

    const [pinned, setPinned] = React.useState<Record<string, boolean>>({
        inventory: true,
        finance: true,
    });

    const allTiles = React.useMemo(() => SECTIONS.flatMap((s) => s.tiles), []);
    const totalTiles = allTiles.length;

    const sectionChips = React.useMemo(() => {
        return [
            { id: "all", label: "All" },
            ...SECTIONS.map((s) => ({ id: s.id, label: s.title })),
        ];
    }, []);

    const filteredSections = React.useMemo(() => {
        const query = normalize(q);

        const matchesTile = (t: Tile) => {
            if (!query) return true;
            const hay = `${t.title} ${t.description ?? ""} ${t.href ?? ""} ${
                t.meta?.primary ?? ""
            } ${t.meta?.secondary ?? ""} ${t.status}`;
            return normalize(hay).includes(query);
        };

        return SECTIONS.map((sec) => {
            const sectionAllowed = activeSection === "all" || sec.id === activeSection;
            return {
                ...sec,
                tiles: sectionAllowed ? sec.tiles.filter(matchesTile) : [],
            };
        }).filter((sec) => sec.tiles.length > 0);
    }, [q, activeSection]);

    const visibleCount = React.useMemo(
        () => filteredSections.reduce((acc, s) => acc + s.tiles.length, 0),
        [filteredSections]
    );

    const pinnedTiles = React.useMemo(() => {
        const list = allTiles.filter((t) => pinned[t.id]);
        return list.slice(0, 6);
    }, [allTiles, pinned]);

    return (
        <div className="min-h-[calc(100dvh-1px)] bg-gradient-to-b from-muted/20 to-background">
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
                {/* HERO */}
                <Card className="relative overflow-hidden border bg-background/80 shadow-sm supports-[backdrop-filter]:bg-background/60 supports-[backdrop-filter]:backdrop-blur">
                    <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.14),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(16,185,129,0.10),transparent_55%)]" />

                    <div className="p-5 sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-background">
                                        <Sparkles className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                                            VOS ERP
                                        </h1>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Launch a system and continue your work.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-2">
                                    <Badge variant="secondary" className="h-6 px-2 text-[12px]">
                                        Modules: {totalTiles}
                                    </Badge>
                                    <Badge variant="secondary" className="h-6 px-2 text-[12px]">
                                        Showing: {visibleCount}
                                    </Badge>
                                    <Badge variant="outline" className="h-6 px-2 text-[12px]">
                                        Tip: Hover tiles • Pin favorites
                                    </Badge>
                                </div>
                            </div>

                            {/* Search + Filters */}
                            <div className="w-full sm:w-[460px]">
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Search modules… (e.g., AP, inventory, audit)"
                                        className="pl-9"
                                    />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <SlidersHorizontal className="h-4 w-4" />
                                        Filter:
                                    </div>

                                    {sectionChips.map((chip) => {
                                        const active = chip.id === activeSection;
                                        return (
                                            <button
                                                key={chip.id}
                                                type="button"
                                                onClick={() => setActiveSection(chip.id)}
                                                className={cn(
                                                    "rounded-full border px-3 py-1 text-xs transition",
                                                    "hover:bg-muted active:scale-[0.98]",
                                                    active
                                                        ? "border-primary/40 bg-primary/10 text-foreground"
                                                        : "bg-background text-muted-foreground"
                                                )}
                                            >
                                                {chip.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* PINNED */}
                        {pinnedTiles.length > 0 ? (
                            <div className="mt-6">
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="text-sm font-semibold">Pinned</div>
                                    <div className="text-xs text-muted-foreground">
                                        Quick access
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {pinnedTiles.map((t) => (
                                        <TileCard
                                            key={t.id}
                                            tile={t}
                                            pinned={!!pinned[t.id]}
                                            onTogglePin={() =>
                                                setPinned((prev) => ({ ...prev, [t.id]: !prev[t.id] }))
                                            }
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </Card>

                {/* SECTIONS */}
                <div className="mt-8 space-y-10">
                    {filteredSections.length === 0 ? (
                        <Card className="p-8">
                            <div className="text-sm text-muted-foreground">
                                No modules match “{q.trim()}”.
                            </div>
                        </Card>
                    ) : (
                        filteredSections.map((section) => (
                            <section key={section.id}>
                                <div className="flex items-end justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="text-lg font-semibold tracking-tight">
                                            {section.title}
                                        </h2>
                                        {section.subtitle ? (
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {section.subtitle}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {section.tiles.map((tile) => (
                                        <TileCard
                                            key={tile.id}
                                            tile={tile}
                                            pinned={!!pinned[tile.id]}
                                            onTogglePin={() =>
                                                setPinned((prev) => ({
                                                    ...prev,
                                                    [tile.id]: !prev[tile.id],
                                                }))
                                            }
                                        />
                                    ))}
                                </div>
                            </section>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function TileCard({
                      tile,
                      pinned,
                      onTogglePin,
                  }: {
    tile: Tile;
    pinned: boolean;
    onTogglePin: () => void;
}) {
    const isComingSoon = tile.status === "comingSoon";
    const href = tile.href || "#";

    const onOpenComingSoon = React.useCallback(() => {
        toast(tile.comingSoonMessage ?? `${tile.title} is coming soon.`, {
            description: "This module is planned and will be available in a future release.",
        });
    }, [tile.comingSoonMessage, tile.title]);

    return (
        <div className="group">
            <InteractiveCard
                disabled={isComingSoon}
                className={cn(
                    "rounded-xl",
                    isComingSoon ? "" : "active:scale-[0.99]"
                )}
                onClick={isComingSoon ? onOpenComingSoon : undefined}
            >
                <Card
                    className={cn(
                        "relative overflow-hidden border bg-background rounded-xl",
                        "transition-shadow duration-150",
                        "group-hover:shadow-lg group-focus-within:shadow-lg",
                        isComingSoon && "opacity-90"
                    )}
                >
                    {/* Glow */}
                    <div
                        className={cn(
                            "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150",
                            !isComingSoon && "group-hover:opacity-100 group-focus-within:opacity-100"
                        )}
                    >
                        <div className="absolute -left-20 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-2xl" />
                        <div className="absolute -bottom-24 -right-24 h-56 w-56 rounded-full bg-emerald-500/10 blur-2xl" />
                    </div>

                    <div className="relative p-4">
                        <div className="flex items-start justify-between gap-3">
                            {/* Main clickable area */}
                            {isComingSoon ? (
                                <button
                                    type="button"
                                    onClick={onOpenComingSoon}
                                    className={cn(
                                        "flex min-w-0 flex-1 items-start gap-3 rounded-md text-left",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    )}
                                    aria-label={`${tile.title} (Coming Soon)`}
                                >
                                    <IconBlock tile={tile} />
                                    <TileText tile={tile} />
                                </button>
                            ) : (
                                <Link
                                    href={href}
                                    className={cn(
                                        "flex min-w-0 flex-1 items-start gap-3 rounded-md",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    )}
                                    aria-label={`Open ${tile.title}`}
                                >
                                    <IconBlock tile={tile} />
                                    <TileText tile={tile} />
                                </Link>
                            )}

                            {/* Pin */}
                            <div className="flex items-center gap-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        onTogglePin();
                                    }}
                                    className={cn(
                                        "h-8 w-8 transition",
                                        pinned ? "text-foreground" : "text-muted-foreground",
                                        "hover:bg-muted"
                                    )}
                                    aria-label={pinned ? "Unpin" : "Pin"}
                                    title={pinned ? "Unpin" : "Pin"}
                                >
                                    <Star className={cn("h-4 w-4", pinned && "fill-current")} />
                                </Button>
                            </div>
                        </div>

                        {/* Footer row */}
                        <div className="mt-4 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{tile.href ?? "—"}</span>
                                {isComingSoon ? (
                                    <Badge variant="outline" className="h-5 px-2 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <Timer className="h-3.5 w-3.5" />
                      Coming Soon
                    </span>
                                    </Badge>
                                ) : (
                                    <Badge variant="secondary" className="h-5 px-2 text-[11px]">
                                        Active
                                    </Badge>
                                )}
                            </div>

                            {isComingSoon ? (
                                <button
                                    type="button"
                                    onClick={onOpenComingSoon}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                                >
                                    Preview <ArrowUpRight className="h-4 w-4" />
                                </button>
                            ) : (
                                <Link
                                    href={href}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition group-hover:text-foreground"
                                >
                                    Open <ArrowUpRight className="h-4 w-4" />
                                </Link>
                            )}
                        </div>

                        {/* Coming soon hint on hover */}
                        {isComingSoon ? (
                            <div className="mt-3 text-[11px] text-muted-foreground">
                                Hover: Explore • Click: Coming soon notice
                            </div>
                        ) : null}
                    </div>
                </Card>
            </InteractiveCard>
        </div>
    );
}

function IconBlock({ tile }: { tile: Tile }) {
    return (
        <div
            className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
                tile.accentClass,
                "transition-transform duration-150",
                "group-hover:scale-[1.04]"
            )}
        >
            <tile.icon className="h-5 w-5" />
        </div>
    );
}

function TileText({ tile }: { tile: Tile }) {
    return (
        <div className="min-w-0 pt-0.5">
            <div className="flex items-center gap-2">
                <div className="truncate text-sm font-semibold">{tile.title}</div>
                {tile.meta?.primary ? (
                    <Badge variant="secondary" className="h-5 px-2 text-[11px]">
                        {tile.meta.primary}
                    </Badge>
                ) : null}
            </div>

            {tile.description ? (
                <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {tile.description}
                </div>
            ) : null}
        </div>
    );
}
