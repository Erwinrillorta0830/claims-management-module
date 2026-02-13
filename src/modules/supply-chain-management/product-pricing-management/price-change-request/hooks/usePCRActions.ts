"use client";

import * as React from "react";
import { toast } from "sonner";
import * as api from "../providers/pcrApi";

export function usePCRActions(onDone?: () => void) {
    const [acting, setActing] = React.useState(false);

    const approve = React.useCallback(
        async (request_id: number) => {
            setActing(true);
            try {
                await api.actionRequest({ action: "approve", request_id });
                toast.success("Approved and applied.");
                onDone?.();
            } catch (e: any) {
                toast.error(e?.message ?? "Failed to approve");
            } finally {
                setActing(false);
            }
        },
        [onDone],
    );

    const cancel = React.useCallback(
        async (request_id: number) => {
            setActing(true);
            try {
                await api.actionRequest({ action: "cancel", request_id });
                toast.success("Cancelled.");
                onDone?.();
            } catch (e: any) {
                toast.error(e?.message ?? "Failed to cancel");
            } finally {
                setActing(false);
            }
        },
        [onDone],
    );

    const reject = React.useCallback(
        async (request_id: number, reject_reason: string) => {
            setActing(true);
            try {
                await api.actionRequest({ action: "reject", request_id, reject_reason });
                toast.success("Rejected.");
                onDone?.();
            } catch (e: any) {
                toast.error(e?.message ?? "Failed to reject");
            } finally {
                setActing(false);
            }
        },
        [onDone],
    );

    return { acting, approve, cancel, reject };
}
