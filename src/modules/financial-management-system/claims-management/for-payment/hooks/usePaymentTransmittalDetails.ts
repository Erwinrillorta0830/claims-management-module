"use client";

import * as React from "react";
import type { TransmittalDetailRow } from "../utils/types";
import { fetchTransmittalDetails } from "../providers/paymentApi";

function isAbortLikeError(e: any) {
    const name = String(e?.name ?? "");
    const msg = String(e?.message ?? e ?? "");
    return name === "AbortError" || /aborted/i.test(msg);
}

export function usePaymentTransmittalDetails(
    transmittalId: number | null,
    enabled: boolean
) {
    const [rows, setRows] = React.useState<TransmittalDetailRow[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string>("");

    const reload = React.useCallback(async () => {
        if (!enabled || !transmittalId) return;

        let disposed = false;

        try {
            setLoading(true);
            setError("");

            const data = await fetchTransmittalDetails(transmittalId);

            if (disposed) return;
            setRows(Array.isArray(data) ? data : []);
        } catch (e: any) {
            if (disposed) return;
            if (isAbortLikeError(e)) return;

            setRows([]);
            setError(String(e?.message ?? e));
        } finally {
            if (!disposed) setLoading(false);
        }

        return () => {
            disposed = true;
        };
    }, [enabled, transmittalId]);

    React.useEffect(() => {
        let disposed = false;

        (async () => {
            if (!enabled || !transmittalId) {
                setRows([]);
                setError("");
                return;
            }

            try {
                setLoading(true);
                setError("");

                const data = await fetchTransmittalDetails(transmittalId);
                if (disposed) return;

                setRows(Array.isArray(data) ? data : []);
            } catch (e: any) {
                if (disposed) return;
                if (isAbortLikeError(e)) return;

                setRows([]);
                setError(String(e?.message ?? e));
            } finally {
                if (!disposed) setLoading(false);
            }
        })();

        return () => {
            disposed = true;
        };
    }, [enabled, transmittalId, reload]);

    return { rows, loading, error, reload };
}
