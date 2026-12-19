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

export type AdminDashboardData = {
    summary: {
        overdue: number;
        departments: number;
        officers: number;
    };
    complaints: Complaint[];
    departments: Department[];
    audit_logs: Array<{
        id: number;
        action: string;
        auditable_type: string | null;
        auditable_id: number | null;
        metadata: Record<string, unknown> | null;
        created_at: string;
    }>;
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
    integrations: Array<{
        name: string;
        status: string;
    }>;
};

export async function fetchCitizenDashboard(): Promise<CitizenDashboardData> {
    const res = await api.get<{ data: CitizenDashboardData }>(
        '/dashboard/citizen',
    );
    return res.data.data;
}

export async function fetchOfficerDashboard(): Promise<OfficerDashboardData> {
    const res = await api.get<{ data: OfficerDashboardData }>(
        '/dashboard/officer',
    );
    return res.data.data;
}

export async function updateComplaintStatus(
    complaintId: number,
    payload: {
        status: ComplaintStatus;
        note?: string;
        reason?: string;
        estimated_follow_up_at?: string;
    },
): Promise<Complaint> {
    const res = await api.patch<{ data: Complaint }>(
        `/complaints/${complaintId}/status`,
        payload,
    );
    return res.data.data;
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
    const res = await api.get<{ data: AdminDashboardData }>('/dashboard/admin');
    return res.data.data;
}

export async function assignComplaintDepartment(
    complaintId: number,
    departmentId: number,
): Promise<Complaint> {
    const res = await api.post<{ data: Complaint }>(
        `/admin/complaints/${complaintId}/assign`,
        { department_id: departmentId },
    );
    return res.data.data;
}

export async function fetchSuperAdminDashboard(): Promise<SuperAdminDashboardData> {
    const res = await api.get<{ data: SuperAdminDashboardData }>(
        '/dashboard/super-admin',
    );
    return res.data.data;
}
