import type { AppNavItem } from "@/components/layout/AppShell/types";

export const financeMenu: AppNavItem[] = [
    { title: "Dashboard", href: "/finance", iconKey: "LayoutDashboard" },
    { title: "Accounts Payable", href: "/finance/accounts-payable", iconKey: "HandCoins" },
    { title: "Accounts Receivable", href: "/finance/accounts-receivable", iconKey: "Receipt" },
    { title: "General Ledger", href: "/finance/general-ledger", iconKey: "Landmark" },
    {
        title: "Disbursements",
        iconKey: "Banknote",
        items: [
            { title: "Payment Vouchers", href: "/finance/payment-vouchers", iconKey: "FileText" },
            { title: "Check Register", href: "/finance/check-register", iconKey: "FileText", badge: "soon", disabled: true },
        ],
    },
    { title: "Settings", href: "/finance/settings", iconKey: "Settings", disabled: true },
];

export default financeMenu;
