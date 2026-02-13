import type { AppNavItem } from "@/components/layout/AppShell/types";

export const auditMenu: AppNavItem[] = [
    { title: "Dashboard", href: "/audit", iconKey: "LayoutDashboard" },
    {
        title: "Audits",
        iconKey: "ShieldCheck",
        items: [
            { title: "Audit Plans", href: "/audit/audits", iconKey: "ClipboardList" },
            { title: "Audit Trail Viewer", href: "/audit/audit-trail", iconKey: "FileSearch", badge: "soon", disabled: true },
        ],
    },
    { title: "Findings", href: "/audit/findings", iconKey: "AlertTriangle" },
    { title: "Settings", href: "/audit/settings", iconKey: "Settings", disabled: true },
];

export default auditMenu;
