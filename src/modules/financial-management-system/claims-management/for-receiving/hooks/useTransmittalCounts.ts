"use client";

import * as React from "react";
import { fetchTransmittalDetails } from "../providers/receivingApi";

export function useTransmittalCounts(transmittalIds: number[]) {
    const [counts, setCounts] = React.useState<Record<number, number>>({});
    const [loadingIds, setLoadingIds] = React.useState<Record<number, boolean>>({});

    React.useEffect(() => {
        if (!transmittalIds.length) {
            setCounts({});
            setLoadingIds({});
            return;
        }

        const ac = new AbortController();
        const ids = transmittalIds.slice(0, 200);

        (async () => {
            const nextLoading: Record<number, boolean> = {};
            ids.forEach((id) => (nextLoading[id] = true));
            setLoadingIds(nextLoading);

            const nextCounts: Record<number, number> = {};

            // light parallel fetch
            await Promise.allSettled(
                ids.map(async (id) => {
                    const rows = await fetchTransmittalDetails(id, ac.signal);
                    nextCounts[id] = rows.length;
                })
            );

            if (!ac.signal.aborted) {
                setCounts(nextCounts);
                setLoadingIds({});
            }
        })();

        return () => ac.abort();
    }, [transmittalIds.join(",")]);

    return { counts, loadingIds };
}
