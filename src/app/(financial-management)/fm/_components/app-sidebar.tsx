// src/app/(financial-management)/fm/_components/app-sidebar.tsx
"use client"

import * as React from "react"
import Link from "next/link"
import {
    LayoutDashboard,
    BookOpen,
    Receipt,
    HandCoins,
    Landmark,
    Wallet,
    PiggyBank,
    Scale,
    ShieldCheck,
    PlugZap,
    Command,
    Bot,
} from "lucide-react"


import { NavMain } from "./nav-main"
import { Separator } from "@/components/ui/separator"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"

const data = {
    navMain: [
        {
            title: "Dashboard",
            url: "/fm/",
            icon: LayoutDashboard,
            isActive: true,
        },
        {
            title: "Claims Management",
            url: "#",
            icon: Bot,
            items: [
                { title: "CCM's List", url: "/fm/claims-management/ccm-list" },
                { title: "Generate Transmittal", url: "/fm/claims-management/generate-transmittal" },
                { title: "For Receiving", url: "/fm/claims-management/for-receiving" },
                { title: "For Payment", url: "/fm/claims-management/for-payment" },
                { title: "Transmittal History", url: "/fm/claims-management/transmittal-history" },
            ],
        },
        {
            title: "General Ledger",
            url: "/fm/general-ledger",
            icon: BookOpen,
            isActive: true,
        },
        {
            title: "Accounts Receivable",
            url: "/fm/accounts-receivable",
            icon: Receipt,
            isActive: true,
        },
        {
            title: "Accounts Payable",
            url: "/fm/accounts-payable",
            icon: HandCoins,
            isActive: true,
        },
        {
            title: "Cash & Bank Management",
            url: "/fm/cash-bank-management",
            icon: Landmark,
            isActive: true,
        },
        {
            title: "Budget & Cost Control",
            url: "/fm/budget-cost-control",
            icon: PiggyBank,
            isActive: true,
        },
        {
            title: "Tax & Regulatory Compliance",
            url: "/fm/tax-regulatory-compliance",
            icon: Scale,
            isActive: true,
        },
        {
            title: "Fixed Asset Accounting",
            url: "/fm/fixed-asset-accounting",
            icon: Wallet,
            isActive: true,
        },
        {
            title: "Cost Accounting",
            url: "/fm/cost-accounting",
            icon: Receipt,
            isActive: true,
        },
        {
            title: "Controls, Security & Audit",
            url: "/fm/controls-security-audit",
            icon: ShieldCheck,
            isActive: true,
        },
        {
            title: "Integration with Other Modules",
            url: "/fm/integrate-with-other-modules",
            icon: PlugZap,
            isActive: true,
        },
    ],
}


export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar variant="inset" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/main-dashboard">
                                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                                    <Command className="size-4" />
                                </div>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">VOS Web</span>
                                    <span className="truncate text-xs text-muted-foreground">
                    Financial Management
                  </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <Separator />

            <SidebarContent>
                <div className="px-4 pt-3 pb-2 text-xs font-medium text-muted-foreground">
                    Platform
                </div>
                <NavMain items={data.navMain} />
            </SidebarContent>

            <SidebarFooter className="p-0">
                <Separator />
                <div className="py-3 text-center text-xs text-muted-foreground">
                    VOS Web v2.0
                </div>
            </SidebarFooter>
        </Sidebar>
    )
}
