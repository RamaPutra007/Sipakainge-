import { supabase } from '@/lib/supabase';
import { api } from '@/services/api';
import type {
    Complaint,
    ComplaintCategory,
    ComplaintStatus,
    ComplaintUrgency,
} from '@/types';

const useSupabaseDirect =
    !import.meta.env.VITE_API_BASE_URL && supabase !== null;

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
        tracking_code: string;
    };
};

export async function fetchCategories(): Promise<ComplaintCategory[]> {
    if (useSupabaseDirect && supabase) {
        const { data, error } = await supabase
            .from('complaint_categories')
            .select('*, department:departments(id, name, code)')
            .eq('is_active', true)
            .order('name');
        if (error) {
            throw new Error(error.message);
        }
        return (data ?? []) as ComplaintCategory[];
    }

    const response = await api.get<{ data?: ComplaintCategory[] }>(
        '/categories',
    );
    if (!Array.isArray(response.data?.data)) {
        throw new Error('Respons kategori tidak valid.');
    }
    return response.data.data;
}

export async function fetchPublicSummary(): Promise<PublicSummary> {
    if (useSupabaseDirect && supabase) {
        const { data, error } = await supabase
            .from('complaints')
            .select('status');
        if (error) {
            throw new Error(error.message);
        }
        const rows = data ?? [];
        const resolved = rows.filter((r) => r.status === 'resolved').length;
        const inProgress = rows.filter((r) =>
            ['pending', 'verified', 'in_progress', 'on_hold'].includes(
                String(r.status),
            ),
        ).length;

        return {
            total: rows.length,
            resolved,
            in_progress: inProgress,
        };
    }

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
    if (useSupabaseDirect && supabase) {
        let query = supabase
            .from('complaints')
            .select(
                '*, category:complaint_categories(*), department:departments(*), location:complaint_locations(*), histories:complaint_histories(*)',
            )
            .order('submitted_at', { ascending: false })
            .limit(30);

        if (params?.status && params.status !== 'all') {
            query = query.eq('status', params.status);
        }
        if (params?.urgency && params.urgency !== 'all') {
            query = query.eq('urgency', params.urgency);
        }

        const { data, error } = await query;
        if (error) {
            throw new Error(error.message);
        }

        let items = (data ?? []) as Complaint[];
        if (params?.q) {
            const term = params.q.trim().toLowerCase();
            items = items.filter(
                (item) =>
                    item.ticket_number.toLowerCase().includes(term) ||
                    item.title.toLowerCase().includes(term) ||
                    (item.location?.address_text
                        .toLowerCase()
                        .includes(term) ??
                        false),
            );
        }
        return items;
    }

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
    if (useSupabaseDirect && supabase) {
        const { data, error } = await supabase
            .from('complaints')
            .select(
                '*, category:complaint_categories(*), department:departments(*), location:complaint_locations(*), histories:complaint_histories(*)',
            )
            .eq('ticket_number', ticketOrCode)
            .maybeSingle();
        if (error || !data) {
            throw new Error('Data laporan tidak ditemukan.');
        }
        return data as Complaint;
    }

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
    if (useSupabaseDirect && supabase) {
        return fetchPublicComplaints({
            status: params?.status,
            q: params?.q,
        });
    }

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
    if (useSupabaseDirect && supabase) {
        const now = new Date();
        const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
        const rand = String(Math.floor(100000 + Math.random() * 900000));
        const ticketNumber = `LPR-${ym}-${rand}`;
        const trackingCode = `TRK-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

        const { data: created, error } = await supabase
            .from('complaints')
            .insert({
                ticket_number: ticketNumber,
                category_id: payload.category_id,
                title: payload.title,
                description: payload.description,
                urgency: payload.urgency,
                status: 'pending',
                channel: 'web',
                is_anonymous: true,
                submitted_at: now.toISOString(),
            })
            .select()
            .single();

        if (error || !created) {
            throw new Error(error?.message ?? 'Gagal menyimpan laporan.');
        }

        await supabase.from('complaint_locations').insert({
            complaint_id: created.id,
            latitude: payload.latitude,
            longitude: payload.longitude,
            public_latitude: Number(payload.latitude.toFixed(3)),
            public_longitude: Number(payload.longitude.toFixed(3)),
            address_text: payload.address_text,
        });

        return {
            data: created as Complaint,
            meta: { tracking_code: trackingCode },
        };
    }

    const response = await api.post<CreateAnonymousComplaintResponse>(
        '/complaints/anonymous',
        payload,
    );
    return response.data;
}
