// src/app/dashboard/_components/app-sidebar.tsx
"use client"

import * as React from "react"
import {
    BookOpen,
    Bot,
    Command,
    Settings2,
    SquareTerminal,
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
            title: "Supplier Management",
            url: "#",
            icon: SquareTerminal,
            isActive: true,
            items: [{ title: "Purchase Order", url: "#" }],
        },
        {
            title: "Warehouse Management",
            url: "#",
            icon: Bot,
            items: [
                { title: "Warehouse Unit Conversion", url: "#" },
                { title: "Stock Transfer", url: "#" },
                { title: "Consolidation", url: "#" },
            ],
        },
        {
            title: "Fleet Management",
            url: "#",
            icon: BookOpen,
            items: [
                { title: "Introduction", url: "#" },
                { title: "Get Started", url: "#" },
                { title: "Tutorials", url: "#" },
                { title: "Changelog", url: "#" },
            ],
        },
        {
            title: "Reporting & KPIs",
            url: "#",
            icon: Settings2,
            items: [
                { title: "Inventory Reports", url: "#" },
                { title: "Sales Report", url: "#" },
                { title: "PO Summary", url: "#" },
                { title: "Bad Product Summary", url: "#" },
            ],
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
                            <a href="#">
                                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                                    <Command className="size-4" />
                                </div>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">VOS Web</span>
                                    <span className="truncate text-xs text-muted-foreground">
                    Supply Chain Management
                  </span>
                                </div>
                            </a>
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
