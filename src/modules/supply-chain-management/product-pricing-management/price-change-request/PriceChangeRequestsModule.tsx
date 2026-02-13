"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Plus } from "lucide-react";

import RequestsTable from "./components/RequestsTable";
import { RejectDialog } from "./components/RejectDialog";
import CreateRequestDialog from "./components/CreateRequestsDialog";

import { usePCRList } from "./hooks/usePCR";
import { usePCRActions } from "./hooks/usePCRActions";

export function PriceChangeRequestsModule() {
    const inbox = usePCRList({ status: "PENDING", page_size: 50 });
    const mine = usePCRList({ status: "", page_size: 50 });

    const [rejectingId, setRejectingId] = React.useState<number | null>(null);
    const [createOpen, setCreateOpen] = React.useState(false);

    const actions = usePCRActions(() => {
        inbox.refresh();
        mine.refresh();
    });

    // For now: hardcode A–E price types (matches your data).
    // Next step: fetch from your existing price-types hook/module.
    const priceTypes = React.useMemo(
        () => [
            { price_type_id: 16, price_type_name: "A" },
            { price_type_id: 17, price_type_name: "B" },
            { price_type_id: 18, price_type_name: "C" },
            { price_type_id: 19, price_type_name: "D" },
            { price_type_id: 20, price_type_name: "E" },
        ],
        [],
    );

    return (
        <div className="space-y-3">
            <Card className="rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between gap-3">
                    <div className="space-y-1">
                        <CardTitle>Price Change Requests</CardTitle>
                        <div className="text-sm text-muted-foreground">
                            Create requests and approve/reject to apply price updates.
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button onClick={() => setCreateOpen(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            New Request
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => {
                                inbox.refresh();
                                mine.refresh();
                            }}
                            disabled={inbox.loading || mine.loading}
                        >
                            {inbox.loading || mine.loading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <RefreshCw className="mr-2 h-4 w-4" />
                            )}
                            Refresh
                        </Button>
                    </div>
                </CardHeader>

                <CardContent className="space-y-3">
                    <Tabs defaultValue="inbox">
                        <TabsList>
                            <TabsTrigger value="inbox">Approvals Inbox</TabsTrigger>
                            <TabsTrigger value="mine">My Requests</TabsTrigger>
                        </TabsList>

                        <TabsContent value="inbox" className="space-y-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <Input
                                    placeholder="Search request # / product name / product code..."
                                    value={inbox.query.q ?? ""}
                                    onChange={(e) => inbox.setQuery((q) => ({ ...q, q: e.target.value, page: 1 }))}
                                    className="sm:max-w-md"
                                />
                                <div className="text-sm text-muted-foreground">Total: {inbox.total.toLocaleString()}</div>
                            </div>

                            <RequestsTable
                                rows={inbox.rows}
                                mode="approver"
                                acting={actions.acting}
                                onApprove={(id) => actions.approve(id)}
                                onReject={(id) => setRejectingId(id)}
                            />
                        </TabsContent>

                        <TabsContent value="mine" className="space-y-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <Input
                                    placeholder="Search request # / product..."
                                    value={mine.query.q ?? ""}
                                    onChange={(e) => mine.setQuery((q) => ({ ...q, q: e.target.value, page: 1 }))}
                                    className="sm:max-w-md"
                                />
                                <div className="text-sm text-muted-foreground">Total: {mine.total.toLocaleString()}</div>
                            </div>

                            <RequestsTable rows={mine.rows} mode="mine" acting={actions.acting} onCancel={(id) => actions.cancel(id)} />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            <RejectDialog
                open={rejectingId != null}
                onOpenChange={(v) => !v && setRejectingId(null)}
                loading={actions.acting}
                onConfirm={(reason) => {
                    if (!rejectingId) return;
                    actions.reject(rejectingId, reason);
                    setRejectingId(null);
                }}
            />

            <CreateRequestDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                priceTypes={priceTypes}
                onCreated={() => {
                    inbox.refresh();
                    mine.refresh();
                }}
            />
        </div>
    );
}
