export type PickItem = { id: number; label: string };

export type TransmittalRow = {
    id: number;
    transmittal_no: string;
    supplier_id: number;
    supplier_representative_id: number;
    total_amount: number | string;
    status: string;
    created_at?: string | null;

    supplier_name?: string;
    representative_name?: string;

    // ✅ new: list API already provides this (so you can drop useTransmittalCounts later)
    ccm_count?: number;
};

export type TransmittalDetailRow = {
    id: number;
    claims_transmittal_id: number;
    customer_memo_id: number;
    amount: number | string;
    remarks?: string | null;
    received_at?: string | null;

    memo_number?: string;
    reason?: string | null;
    memo_status?: string | null;
};

export type CCMRow = {
    id: number;
    memo_number?: string | null;
    reason?: string | null;
    amount?: string | number | null;

    supplier_id?: number | null;
    customer_id?: number | null;
    customer_name?: string | null;
};
