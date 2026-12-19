import axios from 'axios';
import {
    AlertTriangle,
    ArrowLeft,
    BookOpen,
    Camera,
    Check,
    CheckCircle2,
    Clock,
    ExternalLink,
    LogOut,
    Map,
    Navigation,
    Save,
    User,
    Users,
    Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { LeafletMap } from '@/components/features/leaflet-map';
import { LogoutDialog } from '@/components/features/logout-dialog';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { UploadField } from '@/components/features/upload-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/auth-context';
import StaffLayout from '@/layouts/staff-layout';
import { cn } from '@/lib/utils';
import {
    fetchOfficerDashboard,
    updateComplaintStatus,
    type OfficerDashboardData,
} from '@/services/dashboard-service';
import type { ComplaintStatus } from '@/types';

type MobileFilterKey =
    | 'all'
    | 'urgent'
    | 'in_progress'
    | 'on_hold'
    | 'resolved';

export default function OfficerDashboardPage() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get('tab');
    const [data, setData] = useState<OfficerDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [note, setNote] = useState('');
    const [reason, setReason] = useState('');
    const [followUpDate, setFollowUpDate] = useState('');
    const [proofFiles, setProofFiles] = useState<File[]>([]);
    const [updating, setUpdating] = useState(false);
    const [isOnDuty, setIsOnDuty] = useState(true);
    const [mobileFilter, setMobileFilter] = useState<MobileFilterKey>('all');
    const [mobileProgressOpen, setMobileProgressOpen] = useState(false);
    const [mobileProgressStatus, setMobileProgressStatus] = useState<
        'in_progress' | 'on_hold' | 'resolved'
    >('in_progress');
    const [logoutOpen, setLogoutOpen] = useState(false);
    const mobileFileInputRef = useRef<HTMLInputElement | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchOfficerDashboard();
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

    const queue = data?.complaints ?? [];
    const selected = queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;

    async function handleStatusUpdate(nextStatus: ComplaintStatus) {
        if (!selected) {
            return;
        }
        if (
            (nextStatus === 'on_hold' || nextStatus === 'rejected') &&
            !reason.trim()
        ) {
            toast.error(
                'Alasan wajib diisi saat menunda (on_hold) atau menolak (rejected) laporan.',
            );
            return;
        }
        if (proofFiles.length === 0) {
            toast.error(
                'Foto bukti penanganan wajib dilampirkan saat memperbarui status laporan.',
            );
            return;
        }

        setUpdating(true);
        try {
            const updated = await updateComplaintStatus(selected.id, {
                status: nextStatus,
                note: note.trim() || undefined,
                reason: reason.trim() || undefined,
                estimated_follow_up_at: followUpDate || undefined,
                photos: proofFiles,
            });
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
            setReason('');
            setNote('');
            setFollowUpDate('');
            setProofFiles([]);
            toast.success(
                `Status laporan ${selected.ticket_number} diperbarui ke ${nextStatus}.`,
            );
            setMobileProgressOpen(false);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const msg =
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal memperbarui status laporan.';
                toast.error(msg);
            } else {
                toast.error('Gagal memperbarui status laporan.');
            }
        } finally {
            setUpdating(false);
        }
    }

    const mobileNewCount = queue.filter(
        (q) => q.status === 'pending' || q.status === 'verified',
    ).length;
    const mobileInProgressCount = queue.filter(
        (q) => q.status === 'in_progress',
    ).length;
    const mobileResolvedCount = queue.filter(
        (q) => q.status === 'resolved',
    ).length;

    const mobileFilteredQueue = queue.filter((item) => {
        if (mobileFilter === 'urgent') {
            return item.urgency === 'high' || item.urgency === 'critical';
        }
        if (mobileFilter === 'in_progress') {
            return item.status === 'in_progress';
        }
        if (mobileFilter === 'on_hold') {
            return item.status === 'on_hold';
        }
        if (mobileFilter === 'resolved') {
            return item.status === 'resolved';
        }
        return true;
    });

    const departmentLabel =
        (user?.department as { name?: string } | undefined)?.name ??
        'Tim Lapangan';
    const userInitials = (user?.name ?? 'PT')
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <StaffLayout role="officer">
            <div className="space-y-6">
                <div className={cn(activeTab === null && 'hidden lg:block')}>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                        {activeTab === 'riwayat'
                            ? 'Riwayat Selesai'
                            : activeTab === 'peta'
                                ? 'Peta Rute & Lokasi Tugas'
                                : activeTab === 'panduan'
                                    ? 'Panduan Lapangan Petugas'
                                    : activeTab === 'profil'
                                        ? 'Profil Petugas'
                                        : activeTab === 'detail-penanganan'
                                            ? 'Detail Penanganan Laporan'
                                            : 'Tugas Saya'}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {activeTab === 'peta'
                            ? 'Lihat sebaran titik lokasi laporan yang ditugaskan dan buka navigasi rute.'
                            : activeTab === 'panduan'
                                ? 'Standar operasional penanganan laporan, dokumentasi bukti, dan batas waktu SLA.'
                                : 'Verifikasi laporan masuk, perbarui status penanganan, catat alasan penundaan, dan unggah bukti selesai.'}
                    </p>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : activeTab === 'profil' ? (
                    <Card className="border-border bg-card shadow-xs">
                        <CardContent className="space-y-5 p-5">
                            <div className="flex items-center gap-3.5">
                                <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-lg font-bold text-primary">
                                    {userInitials}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate font-display text-lg font-bold text-foreground">
                                        {user?.name ?? 'Petugas Lapangan'}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {user?.email ?? '-'}
                                    </p>
                                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                                        <Users className="size-3" />
                                        {departmentLabel}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-dim p-3.5">
                                <div>
                                    <p className="text-sm font-semibold text-foreground">
                                        Status Bertugas
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {isOnDuty
                                            ? 'Aktif menerima penugasan lapangan'
                                            : 'Sedang tidak bertugas'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={isOnDuty}
                                    onClick={() => setIsOnDuty((v) => !v)}
                                    className={cn(
                                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                                        isOnDuty
                                            ? 'bg-emerald-500'
                                            : 'bg-slate-300',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm transition-transform',
                                            isOnDuty
                                                ? 'translate-x-5'
                                                : 'translate-x-0',
                                        )}
                                    />
                                </button>
                            </div>

                            <Button
                                type="button"
                                variant="destructive"
                                onClick={() => setLogoutOpen(true)}
                                className="w-full min-h-[44px] gap-2"
                            >
                                <LogOut className="size-4" aria-hidden="true" />
                                <span>Keluar dari Akun</span>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Mobile Officer View (Tugas Saya) */}
                        {(activeTab === null ||
                            activeTab === 'tugas-saya') && (
                                <div className="space-y-4 lg:hidden">
                                    {/* Profile & Active Duty Card */}
                                    <Card className="rounded-2xl border-border bg-card shadow-xs">
                                        <CardContent className="flex items-center justify-between gap-3 p-3.5">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-bold text-primary">
                                                    {userInitials}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="truncate font-display text-sm font-bold text-foreground">
                                                        {user?.name ??
                                                            'Petugas Lapangan'}
                                                    </p>
                                                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                                                        <User className="size-3" />
                                                        <span className="truncate">
                                                            {departmentLabel}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 flex-col items-end gap-1">
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={isOnDuty}
                                                    onClick={() =>
                                                        setIsOnDuty((v) => !v)
                                                    }
                                                    className={cn(
                                                        'relative inline-flex h-6 w-11 cursor-pointer rounded-full border-2 border-transparent transition-colors',
                                                        isOnDuty
                                                            ? 'bg-emerald-500'
                                                            : 'bg-slate-300',
                                                    )}
                                                >
                                                    <span
                                                        className={cn(
                                                            'pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm transition-transform',
                                                            isOnDuty
                                                                ? 'translate-x-5'
                                                                : 'translate-x-0',
                                                        )}
                                                    />
                                                </button>
                                                <span
                                                    className={cn(
                                                        'text-[11px] font-semibold',
                                                        isOnDuty
                                                            ? 'text-emerald-600'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    {isOnDuty
                                                        ? 'Aktif Bertugas'
                                                        : 'Nonaktif'}
                                                </span>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {/* Section Header */}
                                    <div className="flex items-center justify-between">
                                        <h2 className="font-display text-lg font-bold text-foreground">
                                            Tugas Lapangan Saya
                                        </h2>
                                        <span className="text-xs text-muted-foreground">
                                            Hari ini
                                        </span>
                                    </div>

                                    {/* 3 Summary Cards */}
                                    <div className="grid grid-cols-3 gap-2.5">
                                        <Card className="rounded-xl border-border bg-card shadow-xs">
                                            <CardContent className="p-3">
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    Tugas Baru
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-teal-800">
                                                    {mobileNewCount}
                                                </p>
                                            </CardContent>
                                        </Card>
                                        <Card className="rounded-xl border-border bg-card shadow-xs">
                                            <CardContent className="p-3">
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    Sedang Dikerjakan
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-blue-600">
                                                    {mobileInProgressCount}
                                                </p>
                                            </CardContent>
                                        </Card>
                                        <Card className="rounded-xl border-border bg-card shadow-xs">
                                            <CardContent className="p-3">
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    Selesai Hari Ini
                                                </p>
                                                <p className="mt-1 font-display text-2xl font-bold text-emerald-600">
                                                    {mobileResolvedCount}
                                                </p>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    {/* Filter Pills */}
                                    <div className="flex gap-2 overflow-x-auto pb-1">
                                        {(
                                            [
                                                { key: 'all', label: 'Semua' },
                                                {
                                                    key: 'urgent',
                                                    label: 'Mendesak',
                                                },
                                                {
                                                    key: 'in_progress',
                                                    label: 'Diproses',
                                                },
                                                {
                                                    key: 'on_hold',
                                                    label: 'Tertunda',
                                                },
                                                {
                                                    key: 'resolved',
                                                    label: 'Selesai',
                                                },
                                            ] as const
                                        ).map((pill) => (
                                            <button
                                                key={pill.key}
                                                type="button"
                                                onClick={() =>
                                                    setMobileFilter(pill.key)
                                                }
                                                className={cn(
                                                    'shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
                                                    mobileFilter === pill.key
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                                )}
                                            >
                                                {pill.label}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Task Cards */}
                                    {mobileFilteredQueue.length === 0 ? (
                                        <EmptyState
                                            title="Tidak ada tugas pada filter ini"
                                            description="Belum ada laporan yang sesuai dengan filter yang dipilih."
                                        />
                                    ) : (
                                        <div className="space-y-3">
                                            {mobileFilteredQueue.map((item) => {
                                                const urgencyBadge =
                                                    item.urgency === 'critical' ||
                                                        item.urgency === 'high'
                                                        ? {
                                                            label: 'Tinggi',
                                                            cls: 'bg-red-50 text-red-600',
                                                            dot: 'bg-red-500',
                                                        }
                                                        : item.urgency === 'medium'
                                                            ? {
                                                                label: 'Sedang',
                                                                cls: 'bg-amber-50 text-amber-600',
                                                                dot: 'bg-amber-500',
                                                            }
                                                            : {
                                                                label: 'Rendah',
                                                                cls: 'bg-blue-50 text-blue-600',
                                                                dot: 'bg-blue-500',
                                                            };

                                                return (
                                                    <Card
                                                        key={item.id}
                                                        className="rounded-2xl border-border bg-card shadow-xs"
                                                    >
                                                        <CardContent className="space-y-3 p-4">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                                                        urgencyBadge.cls,
                                                                    )}
                                                                >
                                                                    <span
                                                                        className={cn(
                                                                            'size-1.5 rounded-full',
                                                                            urgencyBadge.dot,
                                                                        )}
                                                                    />
                                                                    {
                                                                        urgencyBadge.label
                                                                    }
                                                                </span>
                                                                <span className="font-mono text-xs font-medium text-muted-foreground">
                                                                    {
                                                                        item.ticket_number
                                                                    }
                                                                </span>
                                                            </div>

                                                        <div>
                                                            <h3 className="font-display text-base font-bold text-foreground">
                                                                {item.title}
                                                            </h3>
                                                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                                {item.location
                                                                    ?.address_text ??
                                                                    'Alamat belum tersedia'}
                                                            </p>
                                                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                                                                <Navigation className="size-3.5 text-teal-700" />
                                                                <span>
                                                                    {item
                                                                        .category
                                                                        ?.name ??
                                                                        'Kota Makassar'}
                                                                </span>
                                                            </p>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedId(
                                                                        item.id,
                                                                    );
                                                                    setSearchParams({
                                                                        tab: 'peta',
                                                                    });
                                                                    window.scrollTo(
                                                                        {
                                                                            top: 0,
                                                                            behavior:
                                                                                'smooth',
                                                                        },
                                                                    );
                                                                }}
                                                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-surface-dim"
                                                            >
                                                                <Map className="size-4" />
                                                                <span>
                                                                    Lihat Peta
                                                                </span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedId(
                                                                        item.id,
                                                                    );
                                                                    setMobileProgressStatus(
                                                                        item.status ===
                                                                            'resolved'
                                                                            ? 'resolved'
                                                                            : item.status ===
                                                                                'on_hold'
                                                                              ? 'on_hold'
                                                                              : 'in_progress',
                                                                    );
                                                                    setNote('');
                                                                    setReason('');
                                                                    setFollowUpDate('');
                                                                    setProofFiles(
                                                                        [],
                                                                    );
                                                                    setMobileProgressOpen(
                                                                        true,
                                                                    );
                                                                }}
                                                                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                                                            >
                                                                <Wrench className="size-3.5" />
                                                                <span>
                                                                    Update
                                                                    Status
                                                                </span>
                                                            </button>
                                                        </div>
                                                    </CardContent>
                                                    </Card>
                                    );
                                            })}
                                </div>
                            )}
                    </div>
                            )}

                {/* KPI / Notifikasi Tugas (Desktop) */}
                {(activeTab === null || activeTab === 'notifikasi') && (
                    <div
                        id="notifikasi"
                        className={cn(
                            'scroll-mt-20 grid-cols-3 gap-2.5 sm:gap-4',
                            activeTab === null
                                ? 'hidden lg:grid'
                                : 'grid',
                        )}
                    >
                        <Card className="border-border bg-card">
                            <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                                <div className="min-w-0">
                                    <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                        Tugas Aktif
                                    </p>
                                    <p className="mt-0.5 font-display text-lg font-bold text-secondary sm:text-2xl">
                                        {data.summary.total_active}
                                    </p>
                                </div>
                                <Wrench
                                    className="hidden size-5 shrink-0 text-primary sm:block"
                                    aria-hidden="true"
                                />
                            </CardContent>
                        </Card>
                        <Card className="border-border bg-card">
                            <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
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
                            <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                                <div className="min-w-0">
                                    <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                        Verifikasi
                                    </p>
                                    <p className="mt-0.5 font-display text-lg font-bold text-primary sm:text-2xl">
                                        {data.summary.pending_verification}
                                    </p>
                                </div>
                                <Clock
                                    className="hidden size-5 shrink-0 text-secondary sm:block"
                                    aria-hidden="true"
                                />
                            </CardContent>
                        </Card>
                    </div>
                )}

                {activeTab === 'riwayat' && (
                    <Card className="border-border bg-card">
                        <CardHeader>
                            <CardTitle className="font-display text-base">
                                Riwayat Laporan Selesai (
                                {
                                    queue.filter(
                                        (q) => q.status === 'resolved',
                                    ).length
                                }
                                )
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {queue.filter(
                                (q) => q.status === 'resolved',
                            ).length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    Belum ada laporan yang selesai
                                    ditangani.
                                </p>
                            ) : (
                                queue
                                    .filter(
                                        (q) => q.status === 'resolved',
                                    )
                                    .map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedId(item.id);
                                                setSearchParams({
                                                    tab: 'detail-penanganan',
                                                });
                                            }}
                                            className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-surface-dim p-3 text-left hover:border-primary"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-mono text-xs font-bold text-primary">
                                                    {item.ticket_number}
                                                </p>
                                                <p className="truncate text-sm font-medium text-foreground">
                                                    {item.title}
                                                </p>
                                            </div>
                                            <ComplaintBadge
                                                type="status"
                                                value={item.status}
                                            />
                                        </button>
                                    ))
                            )}
                        </CardContent>
                    </Card>
                )}

                {activeTab === 'peta' && (
                    <div className="space-y-4">
                        <Card className="overflow-hidden border-border bg-card shadow-xs">
                            <CardContent className="p-0">
                                <LeafletMap
                                    mode="viewer"
                                    complaints={queue}
                                    selectedId={selected?.id ?? null}
                                    onSelectComplaint={(id) =>
                                        setSelectedId(id)
                                    }
                                    className="h-[380px] w-full sm:h-[460px]"
                                />
                            </CardContent>
                        </Card>

                        {selected ? (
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
                                                'Alamat belum tersedia'}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        {selected.location?.latitude !=
                                            null &&
                                            selected.location
                                                ?.longitude != null && (
                                                <Button
                                                    asChild
                                                    variant="outline"
                                                    className="gap-1.5"
                                                >
                                                    <a
                                                        href={`https://www.google.com/maps/dir/?api=1&destination=${selected.location.latitude},${selected.location.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        <ExternalLink className="size-4" />
                                                        <span>
                                                            Buka Rute
                                                        </span>
                                                    </a>
                                                </Button>
                                            )}
                                        <Button
                                            type="button"
                                            onClick={() =>
                                                setSearchParams({
                                                    tab: 'detail-penanganan',
                                                })
                                            }
                                            className="bg-primary text-primary-foreground hover:bg-primary-hover"
                                        >
                                            Detail &amp; Update
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <EmptyState
                                title="Belum ada lokasi tugas"
                                description="Belum ada laporan dengan titik lokasi yang ditugaskan."
                            />
                        )}
                    </div>
                )}

                {activeTab === 'panduan' && (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Card className="border-border bg-card shadow-xs">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 font-display text-base">
                                    <BookOpen className="size-4 text-primary" />
                                    <span>
                                        Alur Penanganan Tugas Lapangan
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
                                <div className="rounded-xl border border-border bg-surface-dim p-3">
                                    <p className="font-semibold text-foreground">
                                        1. Verifikasi Lokasi &amp; Kondisi
                                    </p>
                                    <p className="mt-1">
                                        Pastikan titik kejadian sesuai
                                        dengan koordinat pada menu Peta
                                        Rute sebelum memulai pengerjaan.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border bg-surface-dim p-3">
                                    <p className="font-semibold text-foreground">
                                        2. Ubah Status ke Diproses
                                    </p>
                                    <p className="mt-1">
                                        Saat tim tiba di lokasi, ubah
                                        status menjadi{' '}
                                        <strong>Sedang Dikerjakan</strong>{' '}
                                        agar warga dan admin menerima
                                        pembaruan real-time.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border bg-surface-dim p-3">
                                    <p className="font-semibold text-foreground">
                                        3. Wajib Foto &amp; Catatan Bukti
                                    </p>
                                    <p className="mt-1">
                                        Saat menandai{' '}
                                        <strong>Selesai</strong>,
                                        lampirkan foto hasil penanganan
                                        (JPG/PNG maks. 5 MB) serta
                                        catatan ringkas pekerjaan.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-xs">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 font-display text-base">
                                    <Clock className="size-4 text-primary" />
                                    <span>
                                        Ketentuan Penundaan &amp; SLA
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
                                <div className="rounded-xl border border-border bg-surface-dim p-3">
                                    <p className="font-semibold text-foreground">
                                        Status Tertunda (On Hold)
                                    </p>
                                    <p className="mt-1">
                                        Wajib mengisi alasan teknis yang
                                        jelas dan estimasi tanggal
                                        tindak lanjut apabila pekerjaan
                                        membutuhkan material atau
                                        koordinasi lintas OPD.
                                    </p>
                                </div>
                                <div className="rounded-xl border border-border bg-surface-dim p-3">
                                    <p className="font-semibold text-foreground">
                                        Prioritas Urgensi Tinggi
                                    </p>
                                    <p className="mt-1">
                                        Tiket berlabel{' '}
                                        <strong>Tinggi / Kritis</strong>{' '}
                                        harus ditangani terlebih dahulu
                                        untuk menjaga kepatuhan SLA di
                                        bawah 4 jam respon awal.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {activeTab !== 'riwayat' &&
                    activeTab !== 'peta' &&
                    activeTab !== 'panduan' &&
                    (queue.length === 0 ? (
                        <div className="hidden lg:block">
                            <EmptyState
                                title="Antrean tugas kosong"
                                description="Belum ada laporan yang ditugaskan ke instansi Anda."
                            />
                        </div>
                    ) : (
                        <div
                            id="tugas-saya"
                            className={cn(
                                'scroll-mt-20 grid-cols-1 gap-6 lg:grid-cols-12',
                                activeTab === null ||
                                    activeTab === 'tugas-saya'
                                    ? 'hidden lg:grid'
                                    : 'grid',
                            )}
                        >
                            {(activeTab === null ||
                                activeTab === 'tugas-saya' ||
                                activeTab === 'tinjau-verifikasi') && (
                                    <div
                                        className={`space-y-3 ${activeTab === 'tugas-saya' ? 'lg:col-span-12' : 'lg:col-span-5'}`}
                                    >
                                        {(activeTab === 'tinjau-verifikasi'
                                            ? queue.filter(
                                                (q) =>
                                                    q.status === 'pending' ||
                                                    q.status === 'verified',
                                            )
                                            : queue
                                        ).map((item) => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedId(item.id);
                                                    if (activeTab === 'tugas-saya') {
                                                        setSearchParams({
                                                            tab: 'detail-penanganan',
                                                        });
                                                    }
                                                }}
                                                className={`w-full rounded-xl border bg-card p-4 text-left transition-all ${selected?.id === item.id
                                                    ? 'border-2 border-primary shadow-sm'
                                                    : 'border-border hover:bg-surface-dim'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-mono text-xs font-bold text-primary">
                                                        {item.ticket_number}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <ComplaintBadge
                                                            type="status"
                                                            value={item.status}
                                                        />
                                                        <ComplaintBadge
                                                            type="urgency"
                                                            value={item.urgency}
                                                        />
                                                    </div>
                                                </div>
                                                <p className="mt-2 font-display text-sm font-semibold text-foreground">
                                                    {item.title}
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {item.location?.address_text}
                                                </p>
                                            </button>
                                        ))}
                                    </div>
                                )}

                            {(activeTab === null ||
                                activeTab === 'tinjau-verifikasi' ||
                                activeTab === 'detail-penanganan') &&
                                selected && (
                                    <Card
                                        id="tinjau-verifikasi"
                                        className={`scroll-mt-20 border-border bg-card ${activeTab === 'detail-penanganan' ? 'lg:col-span-12' : 'lg:col-span-7'}`}
                                    >
                                        <CardHeader
                                            id="detail-penanganan"
                                            className="scroll-mt-20 border-b border-border pb-4"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <span className="font-mono text-sm font-bold text-primary">
                                                    {selected.ticket_number}
                                                </span>
                                                <ComplaintBadge
                                                    type="status"
                                                    value={selected.status}
                                                />
                                            </div>
                                            <CardTitle className="mt-2 font-display text-lg">
                                                {selected.title}
                                            </CardTitle>
                                            <p className="text-sm text-muted-foreground">
                                                {selected.description}
                                            </p>
                                        </CardHeader>

                                        <CardContent className="space-y-4 pt-5">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="officer-note">
                                                    Catatan Tindak Lanjut
                                                    (Publik)
                                                </Label>
                                                <Input
                                                    id="officer-note"
                                                    value={note}
                                                    onChange={(e) =>
                                                        setNote(e.target.value)
                                                    }
                                                    placeholder="Jelaskan progres penanganan di lapangan..."
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="officer-reason">
                                                        Alasan (Wajib untuk
                                                        Tunda / Tolak)
                                                    </Label>
                                                    <Input
                                                        id="officer-reason"
                                                        value={reason}
                                                        onChange={(e) =>
                                                            setReason(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Contoh: Menunggu armada vactor"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="follow-up-date">
                                                        Perkiraan Tindak Lanjut
                                                    </Label>
                                                    <Input
                                                        id="follow-up-date"
                                                        type="date"
                                                        value={followUpDate}
                                                        onChange={(e) =>
                                                            setFollowUpDate(
                                                                e.target.value,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label>
                                                    Foto Bukti Penyelesaian
                                                </Label>
                                                <UploadField
                                                    files={proofFiles}
                                                    onChange={setProofFiles}
                                                    maxFiles={3}
                                                />
                                            </div>

                                            <div className="flex flex-wrap gap-2.5 border-t border-border pt-4">
                                                {selected.status ===
                                                    'pending' && (
                                                        <Button
                                                            type="button"
                                                            disabled={updating}
                                                            onClick={() =>
                                                                void handleStatusUpdate(
                                                                    'verified',
                                                                )
                                                            }
                                                            className="bg-blue-600 text-white hover:bg-blue-700"
                                                        >
                                                            Verifikasi (Valid)
                                                        </Button>
                                                    )}
                                                <Button
                                                    type="button"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        void handleStatusUpdate(
                                                            'in_progress',
                                                        )
                                                    }
                                                    className="bg-primary text-primary-foreground hover:bg-primary-hover"
                                                >
                                                    Mulai / Proses
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        void handleStatusUpdate(
                                                            'on_hold',
                                                        )
                                                    }
                                                    className="border-amber-400 text-amber-800 hover:bg-amber-50"
                                                >
                                                    Tunda (Wajib Alasan)
                                                </Button>
                                                <Button
                                                    type="button"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        void handleStatusUpdate(
                                                            'resolved',
                                                        )
                                                    }
                                                    className="gap-1.5 bg-green-600 text-white hover:bg-green-700"
                                                >
                                                    <CheckCircle2
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>Selesai</span>
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        void handleStatusUpdate(
                                                            'rejected',
                                                        )
                                                    }
                                                >
                                                    Tolak (Wajib Alasan)
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                        </div>
                    ))}
            </>
                )}
        </div>

            {/* Mobile Fullscreen Overlay: Update Progres Tugas */ }
    {
        mobileProgressOpen && selected && (
            <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 lg:hidden">
                <div className="border-b border-border bg-card px-4 py-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileProgressOpen(false)}
                            className="flex size-9 items-center justify-center rounded-full text-foreground hover:bg-surface-dim"
                            aria-label="Kembali"
                        >
                            <ArrowLeft className="size-5" />
                        </button>
                        <h2 className="font-display text-lg font-bold text-foreground">
                            Update Progres Tugas
                        </h2>
                    </div>
                    <div className="mt-2.5">
                        <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-teal-800">
                            {selected.ticket_number} • {selected.title}
                        </span>
                    </div>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-4 pb-24">
                    {/* Status Pengerjaan */}
                    <Card className="rounded-2xl border-border bg-card shadow-xs">
                        <CardContent className="space-y-3 p-4">
                            <div className="flex items-center justify-between">
                                <p className="font-display text-sm font-bold text-foreground">
                                    Status Pengerjaan
                                </p>
                                <span className="text-xs text-muted-foreground">
                                    Wajib dipilih
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setMobileProgressStatus('in_progress')
                                }
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                                    mobileProgressStatus === 'in_progress'
                                        ? 'border-primary bg-emerald-50/50 ring-1 ring-primary'
                                        : 'border-border bg-card',
                                )}
                            >
                                <span
                                    className={cn(
                                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                                        mobileProgressStatus ===
                                            'in_progress'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-slate-100 text-muted-foreground',
                                    )}
                                >
                                    <Wrench className="size-4" />
                                </span>
                                <div className="flex-1">
                                    <p className="font-display text-sm font-bold text-foreground">
                                        Sedang Dikerjakan
                                    </p>
                                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                        Tim berada di lokasi dan sedang
                                        melakukan penanganan.
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
                                        mobileProgressStatus ===
                                            'in_progress'
                                            ? 'border-primary bg-primary text-white'
                                            : 'border-slate-300',
                                    )}
                                >
                                    {mobileProgressStatus ===
                                        'in_progress' && (
                                            <Check className="size-3" />
                                        )}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setMobileProgressStatus('on_hold')
                                }
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                                    mobileProgressStatus === 'on_hold'
                                        ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500'
                                        : 'border-border bg-card',
                                )}
                            >
                                <span
                                    className={cn(
                                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                                        mobileProgressStatus === 'on_hold'
                                            ? 'bg-amber-500 text-white'
                                            : 'bg-slate-100 text-muted-foreground',
                                    )}
                                >
                                    <Clock className="size-4" />
                                </span>
                                <div className="flex-1">
                                    <p className="font-display text-sm font-bold text-foreground">
                                        Tertunda
                                    </p>
                                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                        Penanganan ditunda sementara karena
                                        kendala teknis atau menunggu koordinasi.
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
                                        mobileProgressStatus === 'on_hold'
                                            ? 'border-amber-500 bg-amber-500 text-white'
                                            : 'border-slate-300',
                                    )}
                                >
                                    {mobileProgressStatus === 'on_hold' && (
                                        <Check className="size-3" />
                                    )}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setMobileProgressStatus('resolved')
                                }
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                                    mobileProgressStatus === 'resolved'
                                        ? 'border-primary bg-emerald-50/50 ring-1 ring-primary'
                                        : 'border-border bg-card',
                                )}
                            >
                                <span
                                    className={cn(
                                        'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
                                        mobileProgressStatus === 'resolved'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-slate-100 text-muted-foreground',
                                    )}
                                >
                                    <CheckCircle2 className="size-4" />
                                </span>
                                <div className="flex-1">
                                    <p className="font-display text-sm font-bold text-foreground">
                                        Selesai
                                    </p>
                                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                        Pekerjaan telah rampung dan siap
                                        diverifikasi.
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
                                        mobileProgressStatus === 'resolved'
                                            ? 'border-primary bg-primary text-white'
                                            : 'border-slate-300',
                                    )}
                                >
                                    {mobileProgressStatus ===
                                        'resolved' && (
                                            <Check className="size-3" />
                                        )}
                                </span>
                            </button>
                        </CardContent>
                    </Card>

                    {mobileProgressStatus === 'on_hold' && (
                        <Card className="rounded-2xl border-amber-300 bg-amber-50/40 shadow-xs">
                            <CardContent className="space-y-3 p-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label
                                            htmlFor="mobile-hold-reason"
                                            className="font-display text-sm font-bold text-foreground"
                                        >
                                            Alasan Penundaan{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </Label>
                                        <span className="text-[11px] font-medium text-amber-700">
                                            Wajib diisi
                                        </span>
                                    </div>
                                    <textarea
                                        id="mobile-hold-reason"
                                        value={reason}
                                        onChange={(e) =>
                                            setReason(e.target.value)
                                        }
                                        maxLength={500}
                                        rows={3}
                                        placeholder="Jelaskan kendala di lapangan (mis. menunggu material, cuaca ekstrem, atau koordinasi OPD)..."
                                        className="w-full resize-none rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="mobile-hold-date"
                                        className="text-xs font-semibold text-foreground"
                                    >
                                        Target Tindak Lanjut (Opsional)
                                    </Label>
                                    <Input
                                        id="mobile-hold-date"
                                        type="date"
                                        value={followUpDate}
                                        onChange={(e) =>
                                            setFollowUpDate(e.target.value)
                                        }
                                        className="bg-card"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Foto Bukti Penanganan */}
                    <Card className="rounded-2xl border-border bg-card shadow-xs">
                        <CardContent className="space-y-3 p-4">
                            <div className="flex items-center justify-between">
                                <p className="font-display text-sm font-bold text-foreground">
                                    Foto Bukti Penanganan{' '}
                                    <span className="text-destructive">*</span>
                                </p>
                                <span className="text-xs font-medium text-amber-700">
                                    Wajib • Maks. 5 MB
                                </span>
                            </div>

                            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-6 text-center">
                                <div className="flex size-11 items-center justify-center rounded-full bg-emerald-50 text-teal-700">
                                    <Camera className="size-5" />
                                </div>
                                <p className="mt-2 text-xs text-muted-foreground">
                                    Format JPG/PNG, maks 5 MB
                                </p>
                                <input
                                    ref={mobileFileInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            setProofFiles([file]);
                                        }
                                    }}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        mobileFileInputRef.current?.click()
                                    }
                                    className="mt-3 gap-2 rounded-xl bg-card text-xs font-semibold"
                                >
                                    <Camera className="size-4 text-teal-700" />
                                    <span>
                                        {proofFiles[0]
                                            ? proofFiles[0].name
                                            : 'Ambil / Unggah Foto Bukti'}
                                    </span>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Catatan Petugas */}
                    <Card className="rounded-2xl border-border bg-card shadow-xs">
                        <CardContent className="space-y-2.5 p-4">
                            <div className="flex items-center justify-between">
                                <p className="font-display text-sm font-bold text-foreground">
                                    Catatan Petugas
                                </p>
                                <span className="text-xs text-muted-foreground">
                                    {note.length} / 500
                                </span>
                            </div>
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                maxLength={500}
                                rows={4}
                                placeholder="Tuliskan catatan penanganan di lapangan..."
                                className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </CardContent>
                    </Card>
                </div>

                <div className="border-t border-border bg-card p-4">
                    <Button
                        type="button"
                        disabled={updating}
                        onClick={() =>
                            void handleStatusUpdate(mobileProgressStatus)
                        }
                        className="w-full min-h-[46px] gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                        <Save className="size-4" />
                        <span>
                            {updating ? 'Menyimpan...' : 'Simpan Progres'}
                        </span>
                    </Button>
                </div>
            </div>
        )
    }

    <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
        </StaffLayout >
    );
}
