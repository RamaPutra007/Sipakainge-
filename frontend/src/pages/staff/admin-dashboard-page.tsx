import { AlertTriangle, Building2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { ErrorState, LoadingState } from '@/components/features/state-feedback';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import StaffLayout from '@/layouts/staff-layout';
import { formatIndonesianDateTime } from '@/lib/complaint-constants';
import {
    assignComplaintDepartment,
    fetchAdminDashboard,
    type AdminDashboardData,
} from '@/services/dashboard-service';

export default function AdminDashboardPage() {
    const [data, setData] = useState<AdminDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchAdminDashboard();
            setData(res);
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function handleAssign(complaintId: number, departmentId: string) {
        try {
            const updated = await assignComplaintDepartment(
                complaintId,
                Number(departmentId),
            );
            setData((prev) =>
                prev
                    ? {
                          ...prev,
                          complaints: prev.complaints.map((c) =>
                              c.id === updated.id ? updated : c,
                          ),
                      }
                    : prev,
            );
            toast.success('Distribusi instansi berhasil diperbarui.');
        } catch {
            toast.error('Gagal mendistribusikan laporan.');
        }
    }

    return (
        <StaffLayout role="admin">
            <div className="space-y-6">
                <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                        Dashboard Admin
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Pantau distribusi laporan ke instansi, kepatuhan SLA, dan
                        jejak audit aktivitas.
                    </p>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* KPI */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Laporan Overdue SLA
                                        </p>
                                        <p className="font-display text-2xl font-bold text-destructive">
                                            {data.summary.overdue}
                                        </p>
                                    </div>
                                    <AlertTriangle
                                        className="size-5 text-destructive"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Instansi / OPD Aktif
                                        </p>
                                        <p className="font-display text-2xl font-bold">
                                            {data.summary.departments}
                                        </p>
                                    </div>
                                    <Building2
                                        className="size-5 text-primary"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Petugas Aktif
                                        </p>
                                        <p className="font-display text-2xl font-bold">
                                            {data.summary.officers}
                                        </p>
                                    </div>
                                    <Users
                                        className="size-5 text-secondary"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>
                        </div>

                        {/* Distribution Table */}
                        <Card className="border-border bg-card">
                            <CardHeader>
                                <CardTitle className="font-display text-lg">
                                    Semua Laporan &amp; Distribusi Instansi
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-border bg-surface-dim text-xs font-semibold text-muted-foreground">
                                                <th className="px-4 py-3">
                                                    Tiket
                                                </th>
                                                <th className="px-4 py-3">
                                                    Judul
                                                </th>
                                                <th className="px-4 py-3">
                                                    Status
                                                </th>
                                                <th className="px-4 py-3">
                                                    Urgensi
                                                </th>
                                                <th className="px-4 py-3">
                                                    Distribusi Instansi
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {data.complaints.map((row) => (
                                                <tr key={row.id}>
                                                    <td className="px-4 py-3 font-mono text-xs font-bold text-primary">
                                                        {row.ticket_number}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {row.title}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ComplaintBadge
                                                            type="status"
                                                            value={row.status}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <ComplaintBadge
                                                            type="urgency"
                                                            value={row.urgency}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Select
                                                            value={
                                                                row.department
                                                                    ?.id
                                                                    ? String(
                                                                          row
                                                                              .department
                                                                              .id,
                                                                      )
                                                                    : undefined
                                                            }
                                                            onValueChange={(
                                                                val,
                                                            ) =>
                                                                void handleAssign(
                                                                    row.id,
                                                                    val,
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger className="w-56">
                                                                <SelectValue placeholder="Pilih Instansi" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {data.departments.map(
                                                                    (dept) => (
                                                                        <SelectItem
                                                                            key={
                                                                                dept.id
                                                                            }
                                                                            value={String(
                                                                                dept.id,
                                                                            )}
                                                                        >
                                                                            {
                                                                                dept.name
                                                                            }
                                                                        </SelectItem>
                                                                    ),
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Audit Log */}
                        <Card className="border-border bg-card">
                            <CardHeader>
                                <CardTitle className="font-display text-lg">
                                    Audit Log Terbaru (Append-Only)
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {data.audit_logs.map((log) => (
                                    <div
                                        key={log.id}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-dim px-4 py-2.5 text-xs"
                                    >
                                        <div className="space-x-2">
                                            <span className="font-mono font-semibold text-primary">
                                                {log.action}
                                            </span>
                                            <span className="text-muted-foreground">
                                                #{log.auditable_id ?? '-'}
                                            </span>
                                        </div>
                                        <span className="text-muted-foreground">
                                            {formatIndonesianDateTime(
                                                log.created_at,
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </StaffLayout>
    );
}
