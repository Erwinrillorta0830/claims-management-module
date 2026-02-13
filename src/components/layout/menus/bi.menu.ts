import type { AppNavItem } from "@/components/layout/AppShell/types";

export const biMenu: AppNavItem[] = [
    { title: "Dashboard", href: "/bi", iconKey: "LayoutDashboard" },
    {
        title: "Dashboards",
        iconKey: "BarChart3",
        items: [
            { title: "Executive Dashboard", href: "/bi/dashboards/executive", iconKey: "LineChart" },
            { title: "Sales Analytics", href: "/bi/dashboards/sales", iconKey: "BarChart3" },
            { title: "Inventory Analytics", href: "/bi/dashboards/inventory", iconKey: "PieChart" },
        ],
    },
    {
        title: "Reports",
        iconKey: "FileSpreadsheet",
        items: [
            { title: "Report Builder", href: "/bi/reports", iconKey: "Filter", badge: "soon", disabled: true },
            { title: "Export Center", href: "/bi/exports", iconKey: "FileSpreadsheet", badge: "soon", disabled: true },
        ],
    },
    { title: "Settings", href: "/bi/settings", iconKey: "Settings", disabled: true },
];

export default biMenu;
