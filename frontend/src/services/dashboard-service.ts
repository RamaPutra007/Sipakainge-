import { api } from '@/services/api';
import type { Complaint, ComplaintStatus, Department } from '@/types';

export type CitizenDashboardData = {
    summary: {
        total: number;
        in_progress: number;
        resolved: number;
    };
    complaints: Complaint[];
};

export type OfficerDashboardData = {
    summary: {
        total_active: number;
        overdue: number;
        pending_verification: number;
    };
    complaints: Complaint[];
};

export type AdminOfficerOption = {
    id: number;
    name: string;
    department_id: number | null;
    department_name: string | null;
};

export type AdminDashboardData = {
    summary: {
        overdue: number;
        departments: number;
        officers: number;
    };
    complaints: Complaint[];
    departments: Department[];
    officers: AdminOfficerOption[];
    audit_logs: Array<{
        id: number;
        action: string;
        auditable_type: string | null;
        auditable_id: number | null;
        metadata: Record<string, unknown> | null;
        created_at: string;
    }>;
};

export type IntegrationKey = 'whatsapp' | 'telegram' | 'map' | 'database';

export type IntegrationItem = {
    key: IntegrationKey;
    name: string;
    status: string;
    active: boolean;
    webhook_path?: string;
    configured_fields?: Record<string, boolean>;
};

export type StaffUserItem = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: 'super_admin' | 'admin' | 'officer' | 'citizen';
    is_active: boolean;
    department: {
        id: number;
        name: string;
    } | null;
};

export type SuperAdminDashboardData = {
    settings: Array<{
        key: string;
        value: string | null;
        group: string;
    }>;
    user_counts: {
        citizen: number;
        officer: number;
        admin: number;
        super_admin: number;
    };
    staff_users: StaffUserItem[];
    departments: Array<{
        id: number;
        name: string;
    }>;
    recent_complaints: Complaint[];
    audit_logs: Array<{
        id: number;
        action: string;
        auditable_type: string | null;
        auditable_id: number | null;
        created_at: string;
    }>;
    overview?: {
        kpis: {
            total_reports: number;
            reports_growth_pct: number;
            completion_rate: number;
            completion_growth_pct: number;
            active_departments: number;
            new_departments_30d: number;
            total_users: number;
            users_growth_pct: number;
        };
        trend: Array<{
            label: string;
            incoming: number;
            resolved: number;
        }>;
        category_distribution: Array<{
            id: number;
            name: string;
            count: number;
            percentage: number;
        }>;
        department_performance: Array<{
            id: number;
            name: string;
            total_tickets: number;
            resolved_tickets: number;
            completion_rate: number;
            avg_sla_hours: number;
            status: 'Aktif' | 'Review';
        }>;
    };
    integrations: IntegrationItem[];
};

export async function fetchCitizenDashboard(): Promise<CitizenDashboardData> {
    const res = await api.get<{ data?: CitizenDashboardData }>(
        '/dashboard/citizen',
    );
    if (!res.data?.data || !Array.isArray(res.data.data.complaints)) {
        throw new Error('Respons dashboard masyarakat tidak valid.');
    }
    return res.data.data;
}

export async function fetchOfficerDashboard(): Promise<OfficerDashboardData> {
    const res = await api.get<{ data?: OfficerDashboardData }>(
        '/dashboard/officer',
    );
    if (!res.data?.data || !Array.isArray(res.data.data.complaints)) {
        throw new Error('Respons dashboard petugas tidak valid.');
    }
    return res.data.data;
}

export async function updateComplaintStatus(
    complaintId: number,
    payload: {
        status: ComplaintStatus;
        note?: string;
        reason?: string;
        estimated_follow_up_at?: string;
        photos?: File[];
    },
): Promise<Complaint> {
    if (payload.photos && payload.photos.length > 0) {
        const formData = new FormData();
        formData.append('_method', 'PATCH');
        formData.append('status', payload.status);
        if (payload.note) {
            formData.append('note', payload.note);
        }
        if (payload.reason) {
            formData.append('reason', payload.reason);
        }
        if (payload.estimated_follow_up_at) {
            formData.append(
                'estimated_follow_up_at',
                payload.estimated_follow_up_at,
            );
        }
        for (const file of payload.photos) {
            formData.append('photos[]', file);
        }
        const res = await api.post<{ data: Complaint }>(
            `/complaints/${complaintId}/status`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            },
        );
        return res.data.data;
    }

    const res = await api.patch<{ data: Complaint }>(
        `/complaints/${complaintId}/status`,
        payload,
    );
    return res.data.data;
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
    const res = await api.get<{ data?: AdminDashboardData }>(
        '/dashboard/admin',
    );
    if (!res.data?.data || !Array.isArray(res.data.data.complaints)) {
        throw new Error('Respons dashboard admin tidak valid.');
    }
    return res.data.data;
}

export async function assignComplaintOfficer(
    complaintId: number,
    officerId: number,
): Promise<Complaint> {
    const res = await api.post<{ data?: Complaint }>(
        `/admin/complaints/${complaintId}/assign`,
        { officer_id: officerId },
    );
    if (!res.data?.data) {
        throw new Error('Respons penugasan petugas tidak valid.');
    }
    return res.data.data;
}

export async function assignComplaintDepartment(
    complaintId: number,
    departmentId: number,
): Promise<Complaint> {
    const res = await api.post<{ data?: Complaint }>(
        `/admin/complaints/${complaintId}/assign`,
        { department_id: departmentId },
    );
    if (!res.data?.data) {
        throw new Error('Respons distribusi laporan tidak valid.');
    }
    return res.data.data;
}

export async function fetchSuperAdminDashboard(): Promise<SuperAdminDashboardData> {
    const res = await api.get<{ data?: SuperAdminDashboardData }>(
        '/dashboard/super-admin',
    );
    if (!res.data?.data || !Array.isArray(res.data.data.settings)) {
        throw new Error('Respons dashboard super admin tidak valid.');
    }
    return res.data.data;
}

export async function updateSuperAdminIntegrations(
    channel: 'whatsapp' | 'telegram',
    settings: Record<string, string>,
): Promise<string> {
    const res = await api.post<{ message?: string }>(
        '/super-admin/integrations',
        { channel, settings },
    );
    return res.data?.message ?? 'Konfigurasi berhasil disimpan.';
}

export async function testSuperAdminIntegration(
    key: IntegrationKey,
): Promise<{ ok: boolean; message: string }> {
    const res = await api.post<{ data?: { ok: boolean; message: string } }>(
        '/super-admin/integrations/test',
        { key },
    );
    return (
        res.data?.data ?? {
            ok: false,
            message: 'Respons uji koneksi tidak valid.',
        }
    );
}

export async function setTelegramWebhook(
    publicUrl?: string,
): Promise<{ ok: boolean; message: string }> {
    const res = await api.post<{ data?: { ok: boolean; message: string } }>(
        '/super-admin/integrations/telegram/webhook',
        { public_url: publicUrl || undefined },
    );
    return (
        res.data?.data ?? {
            ok: false,
            message: 'Respons aktivasi webhook tidak valid.',
        }
    );
}

export async function simulateBotMessage(
    channel: 'whatsapp' | 'telegram',
    message: string,
): Promise<string> {
    const res = await api.post<{ data?: { reply: string } }>(
        '/super-admin/integrations/simulate',
        { channel, message },
    );
    return res.data?.data?.reply ?? 'Tidak ada balasan.';
}

export async function createStaffUser(payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    role: 'super_admin' | 'admin' | 'officer' | 'citizen';
    department_id?: number | null;
}): Promise<StaffUserItem> {
    const res = await api.post<{ data: StaffUserItem }>(
        '/super-admin/staff-users',
        payload,
    );
    return res.data.data;
}

export async function updateStaffUser(
    userId: number,
    payload: {
        name: string;
        email: string;
        phone?: string | null;
        password?: string;
        role: 'super_admin' | 'admin' | 'officer' | 'citizen';
        department_id?: number | null;
        is_active: boolean;
    },
): Promise<StaffUserItem> {
    const res = await api.put<{ data: StaffUserItem }>(
        `/super-admin/staff-users/${userId}`,
        payload,
    );
    return res.data.data;
}

export async function toggleStaffUserStatus(
    userId: number,
    isActive: boolean,
): Promise<StaffUserItem> {
    const res = await api.patch<{ data: StaffUserItem }>(
        `/super-admin/staff-users/${userId}/status`,
        { is_active: isActive },
    );
    return res.data.data;
}

export async function deleteStaffUser(userId: number): Promise<void> {
    await api.delete(`/super-admin/staff-users/${userId}`);
}

export async function createDepartment(payload: {
    name: string;
    code: string;
}): Promise<{ id: number; name: string }> {
    const res = await api.post<{ data: { id: number; name: string } }>(
        '/super-admin/departments',
        payload,
    );
    return res.data.data;
}

export async function updateSystemSettings(
    settings: Record<string, string>,
): Promise<string> {
    const res = await api.post<{ message?: string }>(
        '/super-admin/settings',
        { settings },
    );
    return res.data?.message ?? 'Konfigurasi sistem berhasil diperbarui.';
}
