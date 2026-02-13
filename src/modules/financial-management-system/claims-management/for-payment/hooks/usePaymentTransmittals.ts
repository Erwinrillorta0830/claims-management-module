"use client";

import * as React from "react";
import type { TransmittalRow } from "../utils/types";
import { fetchForPaymentTransmittals } from "../providers/paymentApi";

function isAbortLikeError(e: any) {
    const name = String(e?.name ?? "");
    const msg = String(e?.message ?? e ?? "");
    return name === "AbortError" || /aborted/i.test(msg);
}

export function usePaymentTransmittals() {
    const [rows, setRows] = React.useState<TransmittalRow[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string>("");

    const reload = React.useCallback(async () => {
        let disposed = false;

        try {
            setLoading(true);
            setError("");

            const data = await fetchForPaymentTransmittals();

            if (disposed) return;
            setRows(Array.isArray(data) ? data : []);
        } catch (e: any) {
            if (disposed) return;

            // ✅ Ignore abort-like noise (dev navigation / StrictMode)
            if (isAbortLikeError(e)) return;

            setRows([]);
            setError(String(e?.message ?? e));
        } finally {
            if (!disposed) setLoading(false);
        }

        return () => {
            disposed = true;
        };
    }, []);

    React.useEffect(() => {
        let disposed = false;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const data = await fetchForPaymentTransmittals();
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
    }, [reload]);

    return { rows, loading, error, reload };
}
