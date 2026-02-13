import type { TransmittalDetailRow, TransmittalRow } from "../utils/types";

export async function fetchForPaymentTransmittals(): Promise<TransmittalRow[]> {
    const res = await fetch(`/api/claims/for-payments/transmittals?status=FOR%20PAYMENT`, {
        cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error || "Failed to fetch transmittals");
    return json.data ?? [];
}

export async function fetchTransmittalDetails(transmittalId: number): Promise<TransmittalDetailRow[]> {
    const res = await fetch(`/api/claims/for-payments/transmittal-details?transmittal_id=${transmittalId}`, {
        cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error || "Failed to fetch details");
    return json.data ?? [];
}

export async function updateCustomerMemoFlags(args: {
    memoId: number;
    isPending: 0 | 1;
    isClaimed: 0 | 1;
}): Promise<void> {
    const res = await fetch(`/api/claims/for-payments/customer-memo-flags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            memo_id: args.memoId,
            isPending: args.isPending,
            isClaimed: args.isClaimed,
        }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || "Failed to update memo flags");
}

export async function markTransmittalPosted(args: {
    transmittalId: number;
    includedMemoIds: number[];
    excludedMemoIds: number[];
}): Promise<void> {
    const res = await fetch(`/api/claims/for-payments/transmittal-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            id: args.transmittalId,
            status: "POSTED",
            included_memo_ids: args.includedMemoIds,
            excluded_memo_ids: args.excludedMemoIds,
        }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || "Failed to update status");
}
