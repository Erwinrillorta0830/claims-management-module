import type { AppNavItem } from "@/components/layout/AppShell/types";

export const hrMenu: AppNavItem[] = [
    { title: "Dashboard", href: "/hr", iconKey: "LayoutDashboard" },
    { title: "Employee Management", href: "/hr/employee-management", iconKey: "Users" },
    {
        title: "Attendance",
        iconKey: "Timer",
        items: [
            { title: "Attendance Management", href: "/hr/attendance-management", iconKey: "Timer" },
            { title: "Calendar Management", href: "/hr/calendar-management", iconKey: "CalendarDays", badge: "v1" },
            { title: "Approvals", href: "/hr/attendance-approvals", iconKey: "ClipboardCheck", badge: "soon", disabled: true },
        ],
    },
    { title: "Payroll", href: "/hr/payroll-management", iconKey: "BadgeDollarSign" },
    { title: "Settings", href: "/hr/settings", iconKey: "Settings", disabled: true },
];

export default hrMenu;
