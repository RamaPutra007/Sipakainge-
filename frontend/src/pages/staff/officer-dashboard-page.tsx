import axios from 'axios';
import { AlertTriangle, CheckCircle2, Clock, Wrench } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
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
import StaffLayout from '@/layouts/staff-layout';
import {
    fetchOfficerDashboard,
    updateComplaintStatus,
    type OfficerDashboardData,
} from '@/services/dashboard-service';
import type { ComplaintStatus } from '@/types';

export default function OfficerDashboardPage() {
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

        setUpdating(true);
        try {
            const updated = await updateComplaintStatus(selected.id, {
                status: nextStatus,
                note: note.trim() || undefined,
                reason: reason.trim() || undefined,
                estimated_follow_up_at: followUpDate || undefined,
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

    return (
        <StaffLayout role="officer">
            <div className="space-y-6">
                <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                        {activeTab === 'tugas-saya'
                            ? 'Tugas Saya'
                            : activeTab === 'tinjau-verifikasi'
                              ? 'Tinjau dan Verifikasi Laporan'
                              : activeTab === 'detail-penanganan'
                                ? 'Detail Penanganan Laporan'
                                : activeTab === 'notifikasi'
                                  ? 'Notifikasi Tugas Lapangan'
                                  : 'Dashboard & Antrean Petugas'}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Verifikasi laporan masuk, perbarui status penanganan,
                        catat alasan penundaan, dan unggah bukti selesai.
                    </p>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* KPI / Notifikasi Tugas */}
                        {(activeTab === null || activeTab === 'notifikasi') && (
                            <div
                                id="notifikasi"
                                className="scroll-mt-20 grid grid-cols-3 gap-2.5 sm:gap-4"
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

                        {activeTab === 'notifikasi' && (
                            <Card className="border-border bg-card">
                                <CardHeader>
                                    <CardTitle className="font-display text-base">
                                        Daftar Tugas Perlu Perhatian (
                                        {queue.length})
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2.5">
                                    {queue.map((item) => (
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
                                                type="urgency"
                                                value={item.urgency}
                                            />
                                        </button>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        {activeTab !== 'notifikasi' &&
                            (queue.length === 0 ? (
                            <EmptyState
                                title="Antrean tugas kosong"
                                description="Belum ada laporan yang ditugaskan ke instansi Anda."
                            />
                        ) : (
                            <div
                                id="tugas-saya"
                                className="scroll-mt-20 grid grid-cols-1 gap-6 lg:grid-cols-12"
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
                                            className={`w-full rounded-xl border bg-card p-4 text-left transition-all ${
                                                selected?.id === item.id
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
        </StaffLayout>
    );
}
