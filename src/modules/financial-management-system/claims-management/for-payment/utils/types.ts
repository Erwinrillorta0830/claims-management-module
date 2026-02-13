export type TransmittalRow = {
    id: number;
    transmittal_no?: string | null;
    status?: string | null;
    created_at?: string | null;
    total_amount?: string | number | null;

    supplier_id?: number | null;
    supplier_name?: string | null;

    supplier_representative_id?: number | null;
    representative_name?: string | null;
};

export type TransmittalDetailRow = {
    id: number;
    claims_transmittal_id: number;

    customer_memo_id: number;
    memo_number?: string | null;
    reason?: string | null;

    amount?: string | number | null;
};
