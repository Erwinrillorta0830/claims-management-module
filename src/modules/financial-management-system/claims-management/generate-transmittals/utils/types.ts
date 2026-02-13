export type CCMRow = {
    id: number;
    memo_number: string;
    reason: string | null;
    status: string | null;
    amount: number | string | null;
    supplier_id: number | null;
    customer_id: number | null;
    isPending?: any;
    isClaimed?: any;
    created_at?: string | null;
};

export type PickItem = { id: number; label: string };

export type CreateTransmittalResult = {
    id: number;
    transmittal_no: string;
    supplier_id: number;
    supplier_representative_id: number;
    status: string;
    total_amount: number;
    count: number;
};
