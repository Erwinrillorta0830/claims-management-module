// src/app/(financial-management)/fm/claims-management/ccm-list/page.tsx
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

import { NavUser } from "../../_components/nav-user";
import CCMListPage from "@/modules/financial-management-system/claims-management/ccm-list/components/CCMListPage";

const headerUser = {
    name: "Jake Dave M. De Guzman",
    email: "jakedavedeguzman@vertex.com",
    avatar: "/avatars/shadcn.jpg",
};

export default function Page() {
    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center border-b bg-background">
                {/* LEFT: make it flex-1 and allow truncation */}
                <div className="flex min-w-0 flex-1 items-center gap-2 px-4">
                    <SidebarTrigger className="-ml-1 shrink-0" />
                    <Separator
                        orientation="vertical"
                        className="mr-2 shrink-0 data-[orientation=vertical]:h-4"
                    />

                    <Breadcrumb className="min-w-0">
                        <BreadcrumbList className="min-w-0">
                            <BreadcrumbItem className="hidden md:block">
                                <BreadcrumbLink href="#" className="truncate">
                                    Claims Management
                                </BreadcrumbLink>
                            </BreadcrumbItem>

                            <BreadcrumbSeparator className="hidden md:block" />

                            <BreadcrumbItem className="min-w-0">
                                <BreadcrumbPage className="truncate">
                                    Customer Credit Memos
                                </BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                </div>

                {/* RIGHT: don't let it shrink or get pushed out */}
                <div className="shrink-0 px-4">
                    <NavUser user={headerUser} />
                </div>
            </header>

            <ScrollArea className="min-h-0 flex-1">
                <CCMListPage />
            </ScrollArea>
        </div>
    );
}
