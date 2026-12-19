import { api } from '@/services/api';
import type {
    Complaint,
    ComplaintCategory,
    ComplaintStatus,
    ComplaintUrgency,
} from '@/types';

export type PublicSummary = {
    total: number;
    resolved: number;
    in_progress: number;
};

export type CreateAnonymousComplaintPayload = {
    category_id: number;
    title: string;
    description: string;
    urgency: ComplaintUrgency;
    latitude: number;
    longitude: number;
    address_text: string;
};

export type CreateAnonymousComplaintResponse = {
    data: Complaint;
    meta: {
        tracking_code: string | null;
    };
};

export async function fetchCategories(): Promise<ComplaintCategory[]> {
    const response = await api.get<{ data?: ComplaintCategory[] }>(
        '/categories',
    );
    if (!Array.isArray(response.data?.data)) {
        throw new Error('Respons kategori tidak valid.');
    }
    return response.data.data;
}

export async function fetchPublicSummary(): Promise<PublicSummary> {
    const response = await api.get<{ data?: PublicSummary }>(
        '/reports/summary',
    );
    if (!response.data?.data || typeof response.data.data.total !== 'number') {
        throw new Error('Respons ringkasan tidak valid.');
    }
    return response.data.data;
}

export async function fetchPublicComplaints(params?: {
    q?: string;
    status?: ComplaintStatus | 'all';
    urgency?: ComplaintUrgency | 'all';
}): Promise<Complaint[]> {
    const query: Record<string, string> = {};
    if (params?.q) {
        query.q = params.q;
    }
    if (params?.status && params.status !== 'all') {
        query.status = params.status;
    }
    if (params?.urgency && params.urgency !== 'all') {
        query.urgency = params.urgency;
    }

    const response = await api.get<{ data?: Complaint[] }>('/tracking', {
        params: query,
    });
    if (!Array.isArray(response.data?.data)) {
        throw new Error('Respons daftar laporan tidak valid.');
    }
    return response.data.data;
}

export async function trackComplaint(
    ticketOrCode: string,
): Promise<Complaint> {
    const response = await api.get<{ data?: Complaint }>(
        `/tracking/${encodeURIComponent(ticketOrCode)}`,
    );
    if (!response.data?.data) {
        throw new Error('Data laporan tidak ditemukan.');
    }
    return response.data.data;
}

export async function fetchMapLocations(params?: {
    status?: ComplaintStatus | 'all';
    q?: string;
}): Promise<Complaint[]> {
    const query: Record<string, string> = {};
    if (params?.status && params.status !== 'all') {
        query.status = params.status;
    }
    if (params?.q) {
        query.q = params.q;
    }

    const response = await api.get<{ data?: Complaint[] }>('/locations/map', {
        params: query,
    });
    if (!Array.isArray(response.data?.data)) {
        throw new Error('Respons lokasi peta tidak valid.');
    }
    return response.data.data;
}

export async function createAnonymousComplaint(
    payload: CreateAnonymousComplaintPayload,
): Promise<CreateAnonymousComplaintResponse> {
    const response = await api.post<CreateAnonymousComplaintResponse>(
        '/complaints/anonymous',
        payload,
    );
    return response.data;
}

export async function createAuthenticatedComplaint(
    payload: CreateAnonymousComplaintPayload & { is_anonymous?: boolean },
): Promise<CreateAnonymousComplaintResponse> {
    const response = await api.post<CreateAnonymousComplaintResponse>(
        '/complaints',
        payload,
    );
    return response.data;
}
