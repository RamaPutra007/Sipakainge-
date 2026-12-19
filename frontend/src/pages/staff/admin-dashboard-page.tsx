import {
    AlertTriangle,
    Building2,
    CheckCircle2,
    Clock,
    Filter,
    Inbox,
    MapPin,
    Plus,
    Search,
    User,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { ErrorState, LoadingState } from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import StaffLayout from '@/layouts/staff-layout';
import { formatIndonesianDateTime } from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import {
    assignComplaintOfficer,
    fetchAdminDashboard,
    updateComplaintStatus,
    type AdminDashboardData,
} from '@/services/dashboard-service';

export default function AdminDashboardPage() {
    const [searchParams] = useSearchParams();
    const activeTab = searchParams.get('tab');
    const [data, setData] = useState<AdminDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [statusFilter, setStatusFilter] = useState<
        'all' | 'pending' | 'in_progress' | 'urgent' | 'resolved'
    >('all');
    const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [assignDeptId, setAssignDeptId] = useState<string>('');
    const [assignNote, setAssignNote] = useState('');
    const [assigning, setAssigning] = useState(false);
    const [assignmentFilter, setAssignmentFilter] = useState<
        'all' | 'unassigned' | 'assigned'
    >('all');
    const [inlineAssignMap, setInlineAssignMap] = useState<
        Record<number, string>
    >({});
    const [inlineAssigningId, setInlineAssigningId] = useState<number | null>(
        null,
    );

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchAdminDashboard();
            setData(res);
            setSelectedId((prev) =>
                prev && res.complaints.some((c) => c.id === prev)
                    ? prev
                    : (res.complaints[0]?.id ?? null),
            );
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const filteredComplaints = useMemo(() => {
        const list = data?.complaints ?? [];
        return list.filter((item) => {
            if (statusFilter === 'pending' && item.status !== 'pending') {
                return false;
            }
            if (
                statusFilter === 'in_progress' &&
                item.status !== 'in_progress'
            ) {
                return false;
            }
            if (
                statusFilter === 'urgent' &&
                item.urgency !== 'critical' &&
                item.urgency !== 'high'
            ) {
                return false;
            }
            if (statusFilter === 'resolved' && item.status !== 'resolved') {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const match =
                    item.ticket_number.toLowerCase().includes(q) ||
                    item.title.toLowerCase().includes(q) ||
                    (item.location?.address_text ?? '')
                        .toLowerCase()
                        .includes(q);
                if (!match) {
                    return false;
                }
            }
            return true;
        });
    }, [data?.complaints, statusFilter, searchQuery]);

    const selected =
        filteredComplaints.find((c) => c.id === selectedId) ??
        (selectedId === null ? null : (filteredComplaints[0] ?? null));

    useEffect(() => {
        if (selected) {
            setAssignDeptId(
                selected.assigned_officer?.id
                    ? String(selected.assigned_officer.id)
                    : '',
            );
        }
    }, [selected]);

    async function handleAssign(complaintId: number, officerId: string) {
        try {
            const updated = await assignComplaintOfficer(
                complaintId,
                Number(officerId),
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
            toast.success('Penugasan petugas lapangan berhasil diperbarui.');
        } catch {
            toast.error('Gagal menugaskan petugas lapangan.');
        }
    }

    async function handleVerifyAndAssign(e: React.FormEvent) {
        e.preventDefault();
        if (!selected) {
            return;
        }
        if (!assignDeptId) {
            toast.error('Pilih Petugas Lapangan terlebih dahulu.');
            return;
        }
        setAssigning(true);
        try {
            let updated = await assignComplaintOfficer(
                selected.id,
                Number(assignDeptId),
            );
            if (selected.status === 'pending') {
                updated = await updateComplaintStatus(selected.id, {
                    status: 'verified',
                    note:
                        assignNote.trim() ||
                        'Laporan diverifikasi dan ditugaskan ke OPD terkait.',
                });
            }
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
            setAssignNote('');
            toast.success(
                `Tiket ${selected.ticket_number} diverifikasi dan ditugaskan.`,
            );
        } catch {
            toast.error('Gagal memverifikasi dan menugaskan tiket.');
        } finally {
            setAssigning(false);
        }
    }

    const totalComplaints = data?.complaints.length ?? 0;
    const pendingCount =
        data?.complaints.filter((c) => c.status === 'pending').length ?? 0;
    const inProgressCount =
        data?.complaints.filter((c) => c.status === 'in_progress').length ?? 0;

    return (
        <StaffLayout role="admin">
            <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="font-display text-2xl font-bold text-foreground">
                            {activeTab === 'laporan-masuk'
                                ? 'Manajemen Laporan Masuk'
                                : activeTab === 'penugasan'
                                  ? 'Penugasan & Distribusi Instansi'
                                  : activeTab === 'analitik'
                                    ? 'Analitik Kinerja & SLA'
                                    : activeTab === 'pengaturan'
                                      ? 'Pengaturan OPD & Audit Log'
                                      : 'Dasbor Admin'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {activeTab === 'laporan-masuk'
                                ? 'Pantau, verifikasi, dan tinjau laporan infrastruktur masyarakat secara real-time.'
                                : activeTab === 'penugasan'
                                  ? 'Distribusikan tiket laporan ke Instansi / OPD pelaksana secara cepat dan terukur.'
                                  : activeTab === 'analitik'
                                    ? 'Pantau kepatuhan SLA, laporan tertunda, dan deteksi duplikasi.'
                                    : activeTab === 'pengaturan'
                                      ? 'Daftar Instansi / OPD aktif serta catatan audit log sistem.'
                                      : 'Ringkasan operasional pengaduan, status SLA, dan aktivitas terbaru.'}
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setShowAdvancedFilter((prev) => !prev)
                            }
                            className="min-h-[40px] gap-2"
                        >
                            <Filter className="size-4" aria-hidden="true" />
                            <span>Filter Lanjutan</span>
                        </Button>
                        <Button
                            asChild
                            className="min-h-[40px] gap-2 bg-primary text-primary-foreground hover:bg-primary-hover"
                        >
                            <Link to="/buat-laporan">
                                <Plus className="size-4" aria-hidden="true" />
                                <span>Buat Laporan</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {showAdvancedFilter && (
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nomor tiket, judul laporan, atau lokasi..."
                            className="min-h-[44px] bg-card pl-10"
                        />
                    </div>
                )}

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* 4 KPI Cards (mirrors Manajemen Laporan Masuk) */}
                        {(activeTab === null ||
                            activeTab === 'laporan-masuk' ||
                            activeTab === 'analitik') && (
                            <div
                                id="kelola-petugas"
                                className="scroll-mt-20 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4"
                            >
                                <Card className="border-border bg-card shadow-xs">
                                    <CardContent className="space-y-2 p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Total Laporan Masuk
                                            </span>
                                            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                <Inbox
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </div>
                                        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                                            {totalComplaints.toLocaleString(
                                                'id-ID',
                                            )}
                                        </p>
                                        <p className="text-[11px] font-medium text-primary">
                                            Terpantau real-time
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card className="border-border bg-card shadow-xs">
                                    <CardContent className="space-y-2 p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Menunggu Verifikasi
                                            </span>
                                            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-secondary">
                                                <Clock
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </div>
                                        <p className="font-display text-2xl font-bold text-secondary sm:text-3xl">
                                            {pendingCount}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            Perlu ditinjau segera
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card className="border-border bg-card shadow-xs">
                                    <CardContent className="space-y-2 p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Sedang Diproses
                                            </span>
                                            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                                                <Users
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </div>
                                        <p className="font-display text-2xl font-bold text-blue-600 sm:text-3xl">
                                            {inProgressCount}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            {data.summary.officers} petugas
                                            lapangan aktif
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card className="border-border bg-card shadow-xs">
                                    <CardContent className="space-y-2 p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-medium text-muted-foreground">
                                                Overdue SLA / Respon
                                            </span>
                                            <div className="flex size-8 items-center justify-center rounded-lg bg-green-100 text-green-700">
                                                <AlertTriangle
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </div>
                                        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                                            2,4 Jam
                                        </p>
                                        <p className="flex items-center gap-1 text-[11px] font-medium text-primary">
                                            <CheckCircle2
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {data.summary.overdue} melewati
                                                SLA
                                            </span>
                                        </p>
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Dasbor Admin Overview (activeTab === null) */}
                        {activeTab === null && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                                <Card className="border-border bg-card shadow-xs lg:col-span-7">
                                    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                                        <div>
                                            <CardTitle className="font-display text-base">
                                                Laporan Terbaru Membutuhkan
                                                Tindakan
                                            </CardTitle>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Ringkasan 5 tiket terbaru dari
                                                masyarakat
                                            </p>
                                        </div>
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0 text-xs"
                                        >
                                            <Link to="/admin?tab=laporan-masuk">
                                                Kelola Laporan Masuk →
                                            </Link>
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="space-y-2.5">
                                        {data.complaints.slice(0, 5).length ===
                                        0 ? (
                                            <p className="text-xs text-muted-foreground">
                                                Belum ada laporan masuk.
                                            </p>
                                        ) : (
                                            data.complaints
                                                .slice(0, 5)
                                                .map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-dim p-3"
                                                    >
                                                        <div className="min-w-0 space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-mono text-xs font-bold text-primary">
                                                                    {
                                                                        item.ticket_number
                                                                    }
                                                                </span>
                                                                <ComplaintBadge
                                                                    type="status"
                                                                    value={
                                                                        item.status
                                                                    }
                                                                />
                                                                <ComplaintBadge
                                                                    type="urgency"
                                                                    value={
                                                                        item.urgency
                                                                    }
                                                                />
                                                            </div>
                                                            <p className="truncate text-sm font-semibold text-foreground">
                                                                {item.title}
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {item.department
                                                                    ?.name ??
                                                                    'Belum Ditugaskan'}
                                                            </p>
                                                        </div>
                                                        <Link
                                                            to="/admin?tab=penugasan"
                                                            className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
                                                        >
                                                            Tugaskan
                                                        </Link>
                                                    </div>
                                                ))
                                        )}
                                    </CardContent>
                                </Card>

                                <div className="space-y-5 lg:col-span-5">
                                    <Card className="border-border bg-card shadow-xs">
                                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                                            <CardTitle className="font-display text-base">
                                                Kesiapan OPD &amp; Petugas
                                            </CardTitle>
                                            <Link
                                                to="/admin?tab=penugasan"
                                                className="text-xs font-semibold text-primary hover:underline"
                                            >
                                                Buka Penugasan →
                                            </Link>
                                        </CardHeader>
                                        <CardContent className="grid grid-cols-2 gap-3">
                                            <div className="rounded-xl border border-border bg-surface-dim p-3.5">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <Building2 className="size-4 text-primary" />
                                                    <span>OPD Aktif</span>
                                                </div>
                                                <p className="mt-1.5 font-display text-2xl font-bold text-foreground">
                                                    {data.summary.departments}
                                                </p>
                                            </div>
                                            <div className="rounded-xl border border-border bg-surface-dim p-3.5">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <Users className="size-4 text-primary" />
                                                    <span>Petugas Aktif</span>
                                                </div>
                                                <p className="mt-1.5 font-display text-2xl font-bold text-foreground">
                                                    {data.summary.officers}
                                                </p>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    <Card className="border-border bg-card shadow-xs">
                                        <CardHeader className="pb-3">
                                            <CardTitle className="font-display text-base">
                                                Aktivitas Audit Terbaru
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-2">
                                            {data.audit_logs
                                                .slice(0, 4)
                                                .map((log) => (
                                                    <div
                                                        key={log.id}
                                                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-dim px-3 py-2 text-xs"
                                                    >
                                                        <span className="truncate font-mono font-semibold text-primary">
                                                            {log.action}
                                                        </span>
                                                        <span className="shrink-0 text-muted-foreground">
                                                            {formatIndonesianDateTime(
                                                                log.created_at,
                                                            )}
                                                        </span>
                                                    </div>
                                                ))}
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        )}

                        {/* Manajemen Laporan Masuk: 2-Column Split Table + Detail Panel */}
                        {activeTab === 'laporan-masuk' && (
                            <div
                                id="semua-laporan"
                                className="scroll-mt-20 grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
                            >
                                <Card
                                    id="distribusi"
                                    className={cn(
                                        'scroll-mt-20 border-border bg-card',
                                        selected
                                            ? 'lg:col-span-8'
                                            : 'lg:col-span-12',
                                    )}
                                >
                                    <CardHeader className="space-y-3 pb-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {[
                                                    {
                                                        value: 'all' as const,
                                                        label: 'Semua',
                                                    },
                                                    {
                                                        value: 'pending' as const,
                                                        label: 'Menunggu',
                                                    },
                                                    {
                                                        value: 'in_progress' as const,
                                                        label: 'Diproses',
                                                    },
                                                    {
                                                        value: 'urgent' as const,
                                                        label: 'Mendesak',
                                                    },
                                                    {
                                                        value: 'resolved' as const,
                                                        label: 'Selesai',
                                                    },
                                                ].map((pill) => (
                                                    <button
                                                        key={pill.value}
                                                        type="button"
                                                        onClick={() =>
                                                            setStatusFilter(
                                                                pill.value,
                                                            )
                                                        }
                                                        className={cn(
                                                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                                                            statusFilter ===
                                                                pill.value
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-surface-container text-muted-foreground hover:text-foreground',
                                                        )}
                                                    >
                                                        {pill.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                Menampilkan{' '}
                                                {filteredComplaints.length}{' '}
                                                laporan
                                            </span>
                                        </div>
                                    </CardHeader>

                                    <CardContent>
                                        {/* Mobile Card Queue */}
                                        <div className="space-y-3 md:hidden">
                                            {filteredComplaints.map((row) => (
                                                <article
                                                    key={row.id}
                                                    onClick={() =>
                                                        setSelectedId(row.id)
                                                    }
                                                    className={cn(
                                                        'cursor-pointer space-y-2.5 rounded-xl border bg-surface-dim p-3.5',
                                                        selected?.id === row.id
                                                            ? 'border-2 border-primary'
                                                            : 'border-border',
                                                    )}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-mono text-xs font-bold text-primary">
                                                            {row.ticket_number}
                                                        </span>
                                                        <ComplaintBadge
                                                            type="status"
                                                            value={row.status}
                                                        />
                                                    </div>
                                                    <div className="flex items-start gap-3">
                                                        {row.attachments?.[0]
                                                            ?.url && (
                                                            <img
                                                                src={
                                                                    row
                                                                        .attachments[0]
                                                                        .url
                                                                }
                                                                alt={row.title}
                                                                className="size-14 shrink-0 rounded-lg border border-border object-cover"
                                                            />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-sm font-semibold text-foreground">
                                                                {row.title}
                                                            </p>
                                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                                {row.category
                                                                    ?.name ??
                                                                    '-'}{' '}
                                                                •{' '}
                                                                {row.location
                                                                    ?.address_text ??
                                                                    '-'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Select
                                                        value={
                                                            row.department?.id
                                                                ? String(
                                                                      row
                                                                          .department
                                                                          .id,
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
                                                </article>
                                            ))}
                                        </div>

                                        {/* Desktop Table */}
                                        <div className="hidden overflow-x-auto md:block">
                                            <table className="w-full text-left text-sm">
                                                <thead>
                                                    <tr className="border-b border-border bg-surface-dim text-xs font-semibold text-muted-foreground">
                                                        <th className="px-3 py-3">
                                                            ID Tiket
                                                        </th>
                                                        <th className="px-3 py-3">
                                                            Foto &amp; Judul
                                                            Laporan
                                                        </th>
                                                        <th className="px-3 py-3">
                                                            Kategori
                                                        </th>
                                                        <th className="px-3 py-3">
                                                            Lokasi
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border">
                                                    {filteredComplaints.map(
                                                        (row) => (
                                                            <tr
                                                                key={row.id}
                                                                onClick={() =>
                                                                    setSelectedId(
                                                                        row.id,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    'cursor-pointer transition-colors hover:bg-surface-dim',
                                                                    selected?.id ===
                                                                        row.id &&
                                                                        'bg-primary/5',
                                                                )}
                                                            >
                                                                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-bold text-primary">
                                                                    {
                                                                        row.ticket_number
                                                                    }
                                                                </td>
                                                                <td className="px-3 py-3">
                                                                    <div className="flex items-center gap-3">
                                                                        {row
                                                                            .attachments?.[0]
                                                                            ?.url ? (
                                                                            <img
                                                                                src={
                                                                                    row
                                                                                        .attachments[0]
                                                                                        .url
                                                                                }
                                                                                alt={
                                                                                    row.title
                                                                                }
                                                                                className="size-10 shrink-0 rounded-lg border border-border object-cover"
                                                                            />
                                                                        ) : (
                                                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-dim text-muted-foreground">
                                                                                <Inbox
                                                                                    className="size-4"
                                                                                    aria-hidden="true"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                        <span className="line-clamp-2 text-xs font-semibold text-foreground">
                                                                            {
                                                                                row.title
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                                                                    {row
                                                                        .category
                                                                        ?.name ??
                                                                        '-'}
                                                                </td>
                                                                <td className="px-3 py-3 text-xs text-muted-foreground">
                                                                    <span className="line-clamp-2">
                                                                        {row
                                                                            .location
                                                                            ?.address_text ??
                                                                            '-'}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Right: Verification & Assignment Drawer */}
                                {selected && (
                                    <Card className="border-border bg-card shadow-sm lg:col-span-4">
                                        <CardHeader className="border-b border-border pb-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <span className="font-mono text-sm font-bold text-primary">
                                                        {selected.ticket_number}
                                                    </span>
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        Verifikasi &amp;
                                                        Penugasan Tiket
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <ComplaintBadge
                                                        type="status"
                                                        value={selected.status}
                                                    />
                                                    <button
                                                        type="button"
                                                        aria-label="Tutup detail tiket"
                                                        onClick={() =>
                                                            setSelectedId(null)
                                                        }
                                                        className="rounded-md p-1 text-muted-foreground hover:bg-surface-container hover:text-foreground"
                                                    >
                                                        <X
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4 pt-4">
                                            {selected.attachments?.[0]?.url && (
                                                <div className="overflow-hidden rounded-xl border border-border bg-surface-dim">
                                                    <img
                                                        src={
                                                            selected
                                                                .attachments[0]
                                                                .url
                                                        }
                                                        alt={selected.title}
                                                        className="h-44 w-full object-cover"
                                                    />
                                                </div>
                                            )}

                                            <div>
                                                <h3 className="font-display text-base font-bold leading-snug text-foreground">
                                                    {selected.title}
                                                </h3>
                                                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                                                    {selected.description}
                                                </p>
                                            </div>

                                            <div className="space-y-2 rounded-xl border border-border bg-surface-dim p-3.5 text-xs">
                                                <div className="flex items-start gap-2">
                                                    <MapPin
                                                        className="mt-0.5 size-3.5 shrink-0 text-primary"
                                                        aria-hidden="true"
                                                    />
                                                    <div>
                                                        <p className="font-medium text-muted-foreground">
                                                            Lokasi Kejadian
                                                        </p>
                                                        <p className="font-semibold text-foreground">
                                                            {selected.location
                                                                ?.address_text ??
                                                                '-'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <User
                                                        className="mt-0.5 size-3.5 shrink-0 text-primary"
                                                        aria-hidden="true"
                                                    />
                                                    <div>
                                                        <p className="font-medium text-muted-foreground">
                                                            Pelapor
                                                        </p>
                                                        <p className="font-semibold text-foreground">
                                                            {selected.is_anonymous
                                                                ? 'Anonim'
                                                                : (selected
                                                                      .reporter
                                                                      ?.name ??
                                                                  'Warga')}{' '}
                                                            •{' '}
                                                            {formatIndonesianDateTime(
                                                                selected.submitted_at,
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <form
                                                onSubmit={handleVerifyAndAssign}
                                                className="space-y-3"
                                            >
                                                <div className="space-y-1.5">
                                                    <Label>
                                                        Petugas Lapangan
                                                    </Label>
                                                    <Select
                                                        value={assignDeptId}
                                                        onValueChange={
                                                            setAssignDeptId
                                                        }
                                                    >
                                                        <SelectTrigger className="min-h-[42px]">
                                                            <SelectValue placeholder="-- Pilih Petugas Lapangan --" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {(
                                                                data.officers ??
                                                                []
                                                            ).map((officer) => (
                                                                <SelectItem
                                                                    key={
                                                                        officer.id
                                                                    }
                                                                    value={String(
                                                                        officer.id,
                                                                    )}
                                                                >
                                                                    {
                                                                        officer.name
                                                                    }
                                                                    {officer.department_name
                                                                        ? ` (${officer.department_name})`
                                                                        : ''}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <Label htmlFor="admin-assign-note">
                                                        Catatan Instruksi
                                                        (Opsional)
                                                    </Label>
                                                    <textarea
                                                        id="admin-assign-note"
                                                        rows={3}
                                                        value={assignNote}
                                                        onChange={(e) =>
                                                            setAssignNote(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Tambahkan arahan penanganan untuk petugas..."
                                                        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    />
                                                </div>

                                                <Button
                                                    type="submit"
                                                    disabled={assigning}
                                                    className="min-h-[44px] w-full gap-2 bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
                                                >
                                                    <UserCheck
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {assigning
                                                            ? 'Memproses...'
                                                            : 'Verifikasi & Tugaskan'}
                                                    </span>
                                                </Button>
                                            </form>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}

                        {/* Penugasan & Distribusi Instansi (activeTab === 'penugasan') */}
                        {activeTab === 'penugasan' && (
                            <div className="space-y-5">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                                    <Card className="border-border bg-card shadow-xs">
                                        <CardContent className="flex items-center justify-between p-4">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Belum Ditugaskan
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-amber-600">
                                                    {
                                                        data.complaints.filter(
                                                            (c) =>
                                                                !c.assigned_officer,
                                                        ).length
                                                    }
                                                </p>
                                            </div>
                                            <AlertTriangle className="size-5 text-amber-600" />
                                        </CardContent>
                                    </Card>
                                    <Card className="border-border bg-card shadow-xs">
                                        <CardContent className="flex items-center justify-between p-4">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Sudah Ditugaskan
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-emerald-600">
                                                    {
                                                        data.complaints.filter(
                                                            (c) =>
                                                                !!c.assigned_officer,
                                                        ).length
                                                    }
                                                </p>
                                            </div>
                                            <UserCheck className="size-5 text-emerald-600" />
                                        </CardContent>
                                    </Card>
                                    <Card className="border-border bg-card shadow-xs">
                                        <CardContent className="flex items-center justify-between p-4">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Instansi / OPD Aktif
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-primary">
                                                    {data.departments.length}
                                                </p>
                                            </div>
                                            <Building2 className="size-5 text-primary" />
                                        </CardContent>
                                    </Card>
                                </div>

                                <Card className="border-border bg-card shadow-xs">
                                    <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <CardTitle className="font-display text-base">
                                                Daftar Penugasan Tiket ke
                                                Petugas Lapangan
                                            </CardTitle>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Pilih nama petugas lapangan dan
                                                klik Tugaskan secara langsung.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {(
                                                [
                                                    {
                                                        key: 'all',
                                                        label: 'Semua',
                                                    },
                                                    {
                                                        key: 'unassigned',
                                                        label: 'Belum Ditugaskan',
                                                    },
                                                    {
                                                        key: 'assigned',
                                                        label: 'Sudah Ditugaskan',
                                                    },
                                                ] as const
                                            ).map((pill) => (
                                                <button
                                                    key={pill.key}
                                                    type="button"
                                                    onClick={() =>
                                                        setAssignmentFilter(
                                                            pill.key,
                                                        )
                                                    }
                                                    className={cn(
                                                        'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                                                        assignmentFilter ===
                                                            pill.key
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-surface-dim text-muted-foreground hover:text-foreground',
                                                    )}
                                                >
                                                    {pill.label}
                                                </button>
                                            ))}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="divide-y divide-border p-0">
                                        {filteredComplaints
                                            .filter((item) => {
                                                if (
                                                    assignmentFilter ===
                                                    'unassigned'
                                                ) {
                                                    return !item.assigned_officer;
                                                }
                                                if (
                                                    assignmentFilter ===
                                                    'assigned'
                                                ) {
                                                    return !!item.assigned_officer;
                                                }
                                                return true;
                                            })
                                            .map((item) => {
                                                const currentOfficer =
                                                    inlineAssignMap[item.id] ??
                                                    (item.assigned_officer?.id
                                                        ? String(
                                                              item
                                                                  .assigned_officer
                                                                  .id,
                                                          )
                                                        : '');
                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                                                    >
                                                        <div className="min-w-0 space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-mono text-xs font-bold text-primary">
                                                                    {
                                                                        item.ticket_number
                                                                    }
                                                                </span>
                                                                <ComplaintBadge
                                                                    type="status"
                                                                    value={
                                                                        item.status
                                                                    }
                                                                />
                                                                <ComplaintBadge
                                                                    type="urgency"
                                                                    value={
                                                                        item.urgency
                                                                    }
                                                                />
                                                            </div>
                                                            <p className="font-display text-sm font-semibold text-foreground">
                                                                {item.title}
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {item.location
                                                                    ?.address_text ??
                                                                    '-'}{' '}
                                                                • Petugas:{' '}
                                                                <strong className="text-foreground">
                                                                    {item
                                                                        .assigned_officer
                                                                        ?.name ??
                                                                        'Belum Ditugaskan'}
                                                                </strong>
                                                            </p>
                                                        </div>

                                                        <div className="flex shrink-0 items-center gap-2">
                                                            <Select
                                                                value={
                                                                    currentOfficer
                                                                }
                                                                onValueChange={(
                                                                    val,
                                                                ) =>
                                                                    setInlineAssignMap(
                                                                        (
                                                                            prev,
                                                                        ) => ({
                                                                            ...prev,
                                                                            [item.id]:
                                                                                val,
                                                                        }),
                                                                    )
                                                                }
                                                            >
                                                                <SelectTrigger className="w-56 bg-background text-xs">
                                                                    <SelectValue placeholder="-- Pilih Petugas Lapangan --" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {(
                                                                        data.officers ??
                                                                        []
                                                                    ).map(
                                                                        (
                                                                            officer,
                                                                        ) => (
                                                                            <SelectItem
                                                                                key={
                                                                                    officer.id
                                                                                }
                                                                                value={String(
                                                                                    officer.id,
                                                                                )}
                                                                            >
                                                                                {
                                                                                    officer.name
                                                                                }
                                                                            </SelectItem>
                                                                        ),
                                                                    )}
                                                                </SelectContent>
                                                            </Select>
                                                            <Button
                                                                type="button"
                                                                disabled={
                                                                    !currentOfficer ||
                                                                    inlineAssigningId ===
                                                                        item.id
                                                                }
                                                                onClick={async () => {
                                                                    setInlineAssigningId(
                                                                        item.id,
                                                                    );
                                                                    await handleAssign(
                                                                        item.id,
                                                                        currentOfficer,
                                                                    );
                                                                    setInlineAssigningId(
                                                                        null,
                                                                    );
                                                                }}
                                                                className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                                                            >
                                                                {inlineAssigningId ===
                                                                item.id
                                                                    ? 'Menyimpan...'
                                                                    : 'Tugaskan'}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Duplikat & Instansi */}
                        {(activeTab === 'analitik' ||
                            activeTab === 'pengaturan') && (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {activeTab === 'analitik' && (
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

                            {activeTab === 'pengaturan' && (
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
                        {activeTab === 'pengaturan' && (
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
