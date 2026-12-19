import {
    AlertTriangle,
    Building2,
    CheckCircle2,
    Clock,
    Filter,
    Inbox,
    MapPin,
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
import { LeafletMap } from '@/components/features/leaflet-map';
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
import type { ComplaintStatus } from '@/types';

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
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [urgencyFilter, setUrgencyFilter] = useState<string>('all');
    const [officerFilter, setOfficerFilter] = useState<string>('all');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [assignDeptId, setAssignDeptId] = useState<string>('');
    const [assignStatus, setAssignStatus] =
        useState<ComplaintStatus>('verified');
    const [assignReason, setAssignReason] = useState('');
    const [assignNote, setAssignNote] = useState('');
    const [assigning, setAssigning] = useState(false);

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
            if (
                categoryFilter !== 'all' &&
                String(item.category?.id ?? '') !== categoryFilter
            ) {
                return false;
            }
            if (urgencyFilter !== 'all' && item.urgency !== urgencyFilter) {
                return false;
            }
            if (officerFilter === 'unassigned' && item.assigned_officer) {
                return false;
            }
            if (
                officerFilter !== 'all' &&
                officerFilter !== 'unassigned' &&
                String(item.assigned_officer?.id ?? '') !== officerFilter
            ) {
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
    }, [
        data?.complaints,
        statusFilter,
        categoryFilter,
        urgencyFilter,
        officerFilter,
        searchQuery,
    ]);

    const categoryOptions = useMemo(() => {
        const map = new Map<number, string>();
        for (const item of data?.complaints ?? []) {
            if (item.category) {
                map.set(item.category.id, item.category.name);
            }
        }
        return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [data?.complaints]);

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
            setAssignStatus(selected.status);
            setAssignReason('');
        }
    }, [selected]);

    async function handleVerifyAndAssign(e: React.FormEvent) {
        e.preventDefault();
        if (!selected) {
            return;
        }
        const statusChanged = assignStatus !== selected.status;
        if (!assignDeptId && !statusChanged) {
            toast.error(
                'Pilih Petugas Lapangan atau ubah Status Laporan terlebih dahulu.',
            );
            return;
        }
        if (
            (assignStatus === 'on_hold' || assignStatus === 'rejected') &&
            !assignReason.trim()
        ) {
            toast.error(
                'Alasan wajib diisi saat mengubah status ke Tertunda atau Ditolak.',
            );
            return;
        }
        setAssigning(true);
        try {
            let updated = selected;
            if (assignDeptId) {
                updated = await assignComplaintOfficer(
                    selected.id,
                    Number(assignDeptId),
                );
            }
            const targetStatus =
                statusChanged
                    ? assignStatus
                    : selected.status === 'pending' && assignDeptId
                      ? 'verified'
                      : null;

            if (targetStatus) {
                updated = await updateComplaintStatus(selected.id, {
                    status: targetStatus,
                    note:
                        assignNote.trim() ||
                        'Diperbarui oleh Admin melalui Manajemen Laporan Masuk.',
                    reason: assignReason.trim() || undefined,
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
            setAssignReason('');
            toast.success(
                `Tiket ${selected.ticket_number} berhasil diperbarui.`,
            );
        } catch {
            toast.error('Gagal memperbarui status atau penugasan tiket.');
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
                                : activeTab === 'peta'
                                  ? 'Peta Wilayah Kejadian'
                                  : activeTab === 'analitik'
                                    ? 'Analitik Kinerja & SLA'
                                    : activeTab === 'pengaturan'
                                      ? 'Pengaturan OPD & Audit Log'
                                      : 'Dasbor Admin'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {activeTab === 'laporan-masuk'
                                ? 'Pantau, verifikasi, dan tugaskan laporan infrastruktur masyarakat secara real-time.'
                                : activeTab === 'peta'
                                  ? 'Pantau sebaran titik lokasi pengaduan masyarakat di Kota Makassar.'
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
                    </div>
                </div>

                {showAdvancedFilter && (
                    <Card className="border-border bg-card shadow-xs">
                        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div className="relative lg:col-span-2">
                                <Search
                                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari nomor tiket, judul laporan, atau lokasi..."
                                    className="min-h-[40px] bg-background pl-10 text-xs"
                                />
                            </div>

                            <Select
                                value={categoryFilter}
                                onValueChange={setCategoryFilter}
                            >
                                <SelectTrigger className="min-h-[40px] bg-background text-xs">
                                    <SelectValue placeholder="Semua Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Kategori
                                    </SelectItem>
                                    {categoryOptions.map((cat) => (
                                        <SelectItem
                                            key={cat.id}
                                            value={String(cat.id)}
                                        >
                                            {cat.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select
                                value={urgencyFilter}
                                onValueChange={setUrgencyFilter}
                            >
                                <SelectTrigger className="min-h-[40px] bg-background text-xs">
                                    <SelectValue placeholder="Semua Urgensi" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Urgensi
                                    </SelectItem>
                                    <SelectItem value="low">Rendah</SelectItem>
                                    <SelectItem value="medium">
                                        Sedang
                                    </SelectItem>
                                    <SelectItem value="high">Tinggi</SelectItem>
                                    <SelectItem value="critical">
                                        Kritis / Darurat
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <div className="flex gap-2">
                                <Select
                                    value={officerFilter}
                                    onValueChange={setOfficerFilter}
                                >
                                    <SelectTrigger className="min-h-[40px] flex-1 bg-background text-xs">
                                        <SelectValue placeholder="Semua Petugas" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            Semua Petugas
                                        </SelectItem>
                                        <SelectItem value="unassigned">
                                            Belum Ditugaskan
                                        </SelectItem>
                                        {(data?.officers ?? []).map(
                                            (officer) => (
                                                <SelectItem
                                                    key={officer.id}
                                                    value={String(officer.id)}
                                                >
                                                    {officer.name}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setCategoryFilter('all');
                                        setUrgencyFilter('all');
                                        setOfficerFilter('all');
                                        setStatusFilter('all');
                                    }}
                                    className="min-h-[40px] shrink-0 text-xs"
                                >
                                    Reset
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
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
                                                Kelola Laporan Masuk â†’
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
                                                                {item
                                                                    .assigned_officer
                                                                    ?.name ??
                                                                    item
                                                                        .department
                                                                        ?.name ??
                                                                    'Belum Ditugaskan'}
                                                            </p>
                                                        </div>
                                                        <Link
                                                            to="/admin?tab=laporan-masuk"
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
                                                to="/admin?tab=laporan-masuk"
                                                className="text-xs font-semibold text-primary hover:underline"
                                            >
                                                Kelola Laporan â†’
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
                                                                â€¢{' '}
                                                                {row.location
                                                                    ?.address_text ??
                                                                    '-'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Select
                                                        value={
                                                            row.assigned_officer
                                                                ?.id
                                                                ? String(
                                                                      row
                                                                          .assigned_officer
                                                                          .id,
                                                                  )
                                                                : undefined
                                                        }
                                                        onValueChange={async (
                                                            val,
                                                        ) => {
                                                            try {
                                                                const updated =
                                                                    await assignComplaintOfficer(
                                                                        row.id,
                                                                        Number(
                                                                            val,
                                                                        ),
                                                                    );
                                                                setData((prev) =>
                                                                    prev
                                                                        ? {
                                                                              ...prev,
                                                                              complaints:
                                                                                  prev.complaints.map(
                                                                                      (
                                                                                          c,
                                                                                      ) =>
                                                                                          c.id ===
                                                                                          updated.id
                                                                                              ? updated
                                                                                              : c,
                                                                                  ),
                                                                          }
                                                                        : prev,
                                                                );
                                                                toast.success(
                                                                    'Penugasan petugas berhasil diperbarui.',
                                                                );
                                                            } catch {
                                                                toast.error(
                                                                    'Gagal menugaskan petugas.',
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        <SelectTrigger className="min-h-[44px] w-full bg-background">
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
                                                                </SelectItem>
                                                            ))}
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
                                                            â€¢{' '}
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
                                                    <Label>Status Laporan</Label>
                                                    <Select
                                                        value={assignStatus}
                                                        onValueChange={(val) =>
                                                            setAssignStatus(
                                                                val as ComplaintStatus,
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger className="min-h-[42px]">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="pending">
                                                                Menunggu
                                                            </SelectItem>
                                                            <SelectItem value="verified">
                                                                Diverifikasi
                                                            </SelectItem>
                                                            <SelectItem value="in_progress">
                                                                Diproses
                                                            </SelectItem>
                                                            <SelectItem value="on_hold">
                                                                Tertunda
                                                            </SelectItem>
                                                            <SelectItem value="resolved">
                                                                Selesai
                                                            </SelectItem>
                                                            <SelectItem value="rejected">
                                                                Ditolak
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                {(assignStatus === 'on_hold' ||
                                                    assignStatus ===
                                                        'rejected') && (
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="admin-assign-reason">
                                                            Alasan{' '}
                                                            {assignStatus ===
                                                            'on_hold'
                                                                ? 'Penundaan'
                                                                : 'Penolakan'}{' '}
                                                            <span className="text-destructive">
                                                                *
                                                            </span>
                                                        </Label>
                                                        <textarea
                                                            id="admin-assign-reason"
                                                            rows={2}
                                                            value={assignReason}
                                                            onChange={(e) =>
                                                                setAssignReason(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Jelaskan alasan perubahan status..."
                                                            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                        />
                                                    </div>
                                                )}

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
                                                            : 'Simpan Status & Penugasan'}
                                                    </span>
                                                </Button>
                                            </form>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}

                        {/* Peta Wilayah (activeTab === 'peta') */}
                        {activeTab === 'peta' && (
                            <div className="space-y-4">
                                <Card className="overflow-hidden border-border bg-card shadow-xs">
                                    <CardContent className="p-0">
                                        <LeafletMap
                                            mode="viewer"
                                            complaints={filteredComplaints}
                                            selectedId={selected?.id ?? null}
                                            onSelectComplaint={(id) =>
                                                setSelectedId(id)
                                            }
                                            className="h-[440px] w-full"
                                        />
                                    </CardContent>
                                </Card>

                                {selected && (
                                    <Card className="border-border bg-card shadow-xs">
                                        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-xs font-bold text-primary">
                                                        {selected.ticket_number}
                                                    </span>
                                                    <ComplaintBadge
                                                        type="status"
                                                        value={selected.status}
                                                    />
                                                    <ComplaintBadge
                                                        type="urgency"
                                                        value={selected.urgency}
                                                    />
                                                </div>
                                                <p className="font-display text-base font-bold text-foreground">
                                                    {selected.title}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {selected.location
                                                        ?.address_text ??
                                                        'Alamat belum tersedia'}{' '}
                                                    • Petugas:{' '}
                                                    <strong className="text-foreground">
                                                        {selected
                                                            .assigned_officer
                                                            ?.name ??
                                                            'Belum Ditugaskan'}
                                                    </strong>
                                                </p>
                                            </div>
                                            <Button
                                                asChild
                                                className="shrink-0 bg-primary text-primary-foreground hover:bg-primary-hover"
                                            >
                                                <Link to="/admin?tab=laporan-masuk">
                                                    Kelola &amp; Tugaskan
                                                </Link>
                                            </Button>
                                        </CardContent>
                                    </Card>
                                )}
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
