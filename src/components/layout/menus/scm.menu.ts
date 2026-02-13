// src/components/layout/menus/scm.menu.ts
import type { AppNavItem } from "@/components/layout/AppShell/types";

export const scmMenu: AppNavItem[] = [
    // Dashboard (keep as is)
    { title: "Dashboard", href: "/scm", iconKey: "LayoutDashboard" },

    // Supplier Management
    {
        title: "Supplier Management",
        iconKey: "Users",
        items: [
            { title: "Create PO", href: "/scm/supplier-management/create-po", iconKey: "ClipboardList" },
            { title: "Approval of PO", href: "/scm/supplier-management/po-approval", iconKey: "ClipboardCheck" },
            { title: "Receiving Products", href: "/scm/supplier-management/receiving-products", iconKey: "PackageSearch" },
            { title: "Posting of PO", href: "/scm/supplier-management/posting-po", iconKey: "FileText" },
        ],
    },

    // Warehouse Management
    {
        title: "Warehouse Management",
        iconKey: "Warehouse",
        items: [
            { title: "Warehouse Unit Conversion", href: "/scm/warehouse-management/unit-conversion", iconKey: "Filter" },
            { title: "Stock Transfer", href: "/scm/warehouse-management/stock-transfer", iconKey: "Truck" },
            {
                title: "Consolidation",
                iconKey: "Boxes",
                items: [
                    { title: "Withdrawals Approval", href: "/scm/warehouse-management/consolidation/withdrawals-approval", iconKey: "ClipboardCheck" },
                    { title: "Delivery Approval", href: "/scm/warehouse-management/consolidation/delivery-approval", iconKey: "ClipboardCheck" },
                ],
            },
        ],
    },

    // Fleet Management
    {
        title: "Fleet Management",
        iconKey: "Truck",
        items: [
            { title: "Fleet Dashboard", href: "/scm/fleet-management", iconKey: "LayoutDashboard" },

            {
                title: "Vehicle Management",
                iconKey: "Truck",
                items: [
                    { title: "Vehicle List and History", href: "/scm/fleet-management/vehicle-management/vehicle-list-history", iconKey: "ClipboardList" },
                    { title: "Documents and Registration", href: "/scm/fleet-management/vehicle-management/documents-registration", iconKey: "FileText" },
                    { title: "Vehicle Designation", href: "/scm/fleet-management/vehicle-management/vehicle-designation", iconKey: "Settings" },
                ],
            },

            {
                title: "Driver Management",
                iconKey: "Users",
                items: [
                    { title: "Driver Profiles", href: "/scm/fleet-management/driver-management/driver-profiles", iconKey: "Users" },
                    { title: "Violations and Penalties", href: "/scm/fleet-management/driver-management/violations-penalties", iconKey: "AlertTriangle" },
                ],
            },

            {
                title: "Trip and Dispatch Management",
                iconKey: "ClipboardList",
                items: [
                    { title: "Trip Requests", href: "/scm/fleet-management/trip-dispatch/trip-requests", iconKey: "ClipboardList" },
                    { title: "Dispatch Summary", href: "/scm/fleet-management/trip-dispatch/dispatch-summary", iconKey: "FileSpreadsheet" },
                    { title: "Reschedule Dispatch", href: "/scm/fleet-management/trip-dispatch/reschedule-dispatch", iconKey: "CalendarDays" },
                ],
            },

            {
                title: "Logistics and Deliveries",
                iconKey: "Truck",
                items: [
                    { title: "Pending Deliveries", href: "/scm/fleet-management/logistics-deliveries/pending-deliveries", iconKey: "Timer" },
                    { title: "Logistics Summary", href: "/scm/fleet-management/logistics-deliveries/logistics-summary", iconKey: "BarChart3" },
                    { title: "Delivery Statistics", href: "/scm/fleet-management/logistics-deliveries/delivery-statistics", iconKey: "PieChart" },
                ],
            },

            {
                title: "Fleet Inventory",
                iconKey: "Boxes",
                items: [
                    { title: "Fuel Management", href: "/scm/fleet-management/fleet-inventory/fuel-management", iconKey: "Gauge" },
                    { title: "Spare Parts", href: "/scm/fleet-management/fleet-inventory/spare-parts", iconKey: "Wrench" },
                ],
            },
        ],
    },

    // Item & Master Data Management
    {
        title: "Item & Master Data Management",
        iconKey: "Boxes",
        items: [
            { title: "Raw Materials", href: "/scm/item-master-data/raw-materials", iconKey: "Boxes" },
        ],
    },

    // Receiving & Put Away
    {
        title: "Receiving & Put Away",
        iconKey: "PackageSearch",
        items: [
            { title: "Receiving", href: "/scm/receiving-put-away/receiving", iconKey: "PackageSearch" },
        ],
    },

    // Inventory Management
    {
        title: "Inventory Management",
        iconKey: "Boxes",
        items: [
            { title: "Inventory Controls", href: "/scm/inventory-management/inventory-controls", iconKey: "Filter" },
            { title: "Physical Inventory", href: "/scm/inventory-management/physical-inventory", iconKey: "ClipboardList" },
        ],
    },

    // Order Fulfillment & Distribution
    {
        title: "Order Fulfillment & Distribution",
        iconKey: "ShoppingCart",
        items: [
            { title: "Sales Order", href: "/scm/order-fulfillment/sales-order", iconKey: "FileText" },
            { title: "Sales Transaction", href: "/scm/order-fulfillment/sales-transaction", iconKey: "Receipt" },
            { title: "Site Sales", href: "/scm/order-fulfillment/site-sales", iconKey: "Receipt" },
            {
                title: "Consolidation",
                iconKey: "Boxes",
                items: [
                    { title: "Invoicing", href: "/scm/order-fulfillment/consolidation/invoicing", iconKey: "FileText" },
                    { title: "Pre-Dispatch Plan", href: "/scm/order-fulfillment/consolidation/pre-dispatch-plan", iconKey: "ClipboardList" },
                ],
            },
        ],
    },

    // Returns & Reverse Logistics
    {
        title: "Returns & Reverse Logistics",
        iconKey: "Undo2",
        items: [
            { title: "Sales Return", href: "/scm/returns/sales-return", iconKey: "Undo2" },
            { title: "Bad Order Stock Transfer", href: "/scm/returns/bad-order-stock-transfer", iconKey: "Truck" },
            { title: "Returns to Supplier", href: "/scm/returns/returns-to-supplier", iconKey: "Users" },
        ],
    },

    // Traceability & Compliance
    {
        title: "Traceability & Compliance",
        iconKey: "ShieldCheck",
        items: [
            { title: "Audit Inventory", href: "/scm/traceability/audit-inventory", iconKey: "FileSearch" },
            { title: "Post Delivery Audit", href: "/scm/traceability/post-delivery-audit", iconKey: "ShieldCheck" },
            { title: "Product Ledger", href: "/scm/traceability/product-ledger", iconKey: "FileSpreadsheet" },
        ],
    },

    // Cost & Margin Support (no children)
    { title: "Cost & Margin Support", href: "/scm/cost-margin-support", iconKey: "BadgeDollarSign" },

    // Reporting & KPIs
    {
        title: "Reporting & KPIs",
        iconKey: "BarChart3",
        items: [
            { title: "Inventory Reports", href: "/scm/reports/inventory-reports", iconKey: "FileSpreadsheet" },
            { title: "Sales Report", href: "/scm/reports/sales-report", iconKey: "FileSpreadsheet" },
            { title: "PO Summary", href: "/scm/reports/po-summary", iconKey: "FileSpreadsheet" },
            { title: "Bad Product Summary", href: "/scm/reports/bad-product-summary", iconKey: "FileSpreadsheet" },
        ],
    },

    // Controls & Security
    {
        title: "Controls & Security",
        iconKey: "Settings",
        items: [
            { title: "Inventory Controls", href: "/scm/controls-security/inventory-controls", iconKey: "Filter" },
        ],
    },
];

export default scmMenu;
