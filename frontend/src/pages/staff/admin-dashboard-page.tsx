import { AlertTriangle, Building2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
    const [searchParams] = useSearchParams();
    const activeTab = searchParams.get('tab');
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
                        {activeTab === 'semua-laporan'
                            ? 'Semua Laporan'
                            : activeTab === 'distribusi'
                              ? 'Distribusi Laporan ke OPD'
                              : activeTab === 'duplikat'
                                ? 'Deteksi Laporan Duplikat'
                                : activeTab === 'kelola-petugas'
                                  ? 'Kelola Petugas'
                                  : activeTab === 'kategori-instansi'
                                    ? 'Kelola Kategori & Instansi'
                                    : activeTab === 'audit-log'
                                      ? 'Audit Log Aktivitas'
                                      : 'Dashboard Admin'}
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
                        {(activeTab === null ||
                            activeTab === 'kelola-petugas') && (
                            <div
                                id="kelola-petugas"
                                className="scroll-mt-20 grid grid-cols-3 gap-2.5 sm:gap-4"
                            >
                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                            Overdue SLA
                                        </p>
                                        <p className="mt-0.5 font-display text-lg font-bold text-destructive sm:text-2xl">
                                            {data.summary.overdue}
                                        </p>
                                    </div>
                                    <AlertTriangle
                                        className="hidden size-5 shrink-0 text-destructive sm:block"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                            OPD Aktif
                                        </p>
                                        <p className="mt-0.5 font-display text-lg font-bold sm:text-2xl">
                                            {data.summary.departments}
                                        </p>
                                    </div>
                                    <Building2
                                        className="hidden size-5 shrink-0 text-primary sm:block"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                            Petugas Aktif
                                        </p>
                                        <p className="mt-0.5 font-display text-lg font-bold sm:text-2xl">
                                            {data.summary.officers}
                                        </p>
                                    </div>
                                    <Users
                                        className="hidden size-5 shrink-0 text-secondary sm:block"
                                        aria-hidden="true"
                                    />
                                </CardContent>
                            </Card>
                        </div>
                        )}

                        {/* Distribution Table */}
                        {(activeTab === null ||
                            activeTab === 'semua-laporan' ||
                            activeTab === 'distribusi') && (
                        <Card
                            id="semua-laporan"
                            className="scroll-mt-20 border-border bg-card"
                        >
                            <CardHeader
                                id="distribusi"
                                className="scroll-mt-20"
                            >
                                <CardTitle className="font-display text-lg">
                                    Semua Laporan &amp; Distribusi Instansi
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {/* Mobile Card Queue (mirrors dashboard_admin_opd_laporin) */}
                                <div className="space-y-3 md:hidden">
                                    {data.complaints.map((row) => (
                                        <article
                                            key={row.id}
                                            className="space-y-2.5 rounded-xl border border-border bg-surface-dim p-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <ComplaintBadge
                                                    type="urgency"
                                                    value={row.urgency}
                                                />
                                                <span className="font-mono text-xs font-bold text-primary">
                                                    {row.ticket_number}
                                                </span>
                                            </div>
                                            <p className="text-sm font-semibold text-foreground">
                                                {row.title}
                                            </p>
                                            <div className="flex items-center justify-between gap-2">
                                                <ComplaintBadge
                                                    type="status"
                                                    value={row.status}
                                                />
                                            </div>
                                            <Select
                                                value={
                                                    row.department?.id
                                                        ? String(
                                                              row.department.id,
                                                          )
                                                        : undefined
                                                }
                                                onValueChange={(val) =>
                                                    void handleAssign(
                                                        row.id,
                                                        val,
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="min-h-[44px] w-full bg-background">
                                                    <SelectValue placeholder="Tugaskan Instansi / OPD" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {data.departments.map(
                                                        (dept) => (
                                                            <SelectItem
                                                                key={dept.id}
                                                                value={String(
                                                                    dept.id,
                                                                )}
                                                            >
                                                                {dept.name}
                                                            </SelectItem>
                                                        ),
                                                    )}
                                                </SelectContent>
                                            </Select>
                                        </article>
                                    ))}
                                </div>

                                <div className="hidden overflow-x-auto md:block">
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
                        )}

                        {/* Duplikat & Instansi */}
                        {(activeTab === null ||
                            activeTab === 'duplikat' ||
                            activeTab === 'kategori-instansi') && (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {(activeTab === null ||
                                activeTab === 'duplikat') && (
                            <Card
                                id="duplikat"
                                className="scroll-mt-20 border-border bg-card"
                            >
                                <CardHeader>
                                    <CardTitle className="font-display text-lg">
                                        Deteksi Laporan Duplikat
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2.5 text-sm">
                                    {data.complaints.filter(
                                        (c) => String(c.status) === 'duplicate',
                                    ).length === 0 ? (
                                        <p className="text-xs text-muted-foreground">
                                            Tidak ada laporan berstatus duplikat
                                            saat ini.
                                        </p>
                                    ) : (
                                        data.complaints
                                            .filter(
                                                (c) =>
                                                    String(c.status) ===
                                                    'duplicate',
                                            )
                                            .map((dup) => (
                                                <div
                                                    key={dup.id}
                                                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs"
                                                >
                                                    <span className="font-mono font-bold text-primary">
                                                        {dup.ticket_number}
                                                    </span>
                                                    <span className="truncate font-medium text-foreground">
                                                        {dup.title}
                                                    </span>
                                                </div>
                                            ))
                                    )}
                                </CardContent>
                            </Card>
                            )}

                            {(activeTab === null ||
                                activeTab === 'kategori-instansi') && (
                            <Card
                                id="kategori-instansi"
                                className="scroll-mt-20 border-border bg-card"
                            >
                                <CardHeader>
                                    <CardTitle className="font-display text-lg">
                                        Instansi / OPD Aktif (
                                        {data.departments.length})
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {data.departments.map((dept) => (
                                        <div
                                            key={dept.id}
                                            className="flex items-center gap-2 rounded-lg border border-border bg-surface-dim px-3 py-2 text-xs font-medium text-foreground"
                                        >
                                            <Building2
                                                className="size-3.5 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span className="truncate">
                                                {dept.name}
                                            </span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                            )}
                        </div>
                        )}

                        {/* Audit Log */}
                        {(activeTab === null ||
                            activeTab === 'audit-log') && (
                        <Card
                            id="audit-log"
                            className="scroll-mt-20 border-border bg-card"
                        >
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
                        )}
                    </>
                )}
            </div>
        </StaffLayout>
    );
}
