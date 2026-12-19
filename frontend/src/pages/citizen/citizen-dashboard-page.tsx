import { CheckCircle2, Clock, FileText, LogOut, PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintCard } from '@/components/features/complaint-card';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import PublicLayout from '@/layouts/public-layout';
import { cn } from '@/lib/utils';
import {
    fetchCitizenDashboard,
    type CitizenDashboardData,
} from '@/services/dashboard-service';
import type { ComplaintStatus } from '@/types';

export default function CitizenDashboardPage() {
    const { user } = useAuth();
    const [data, setData] = useState<CitizenDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>(
        'all',
    );

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchCitizenDashboard();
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

    const filtered = useMemo(() => {
        const list = data?.complaints ?? [];
        if (statusFilter === 'all') {
            return list;
        }
        return list.filter((c) => c.status === statusFilter);
    }, [data, statusFilter]);

    return (
        <PublicLayout isAuthenticated>
            <div className="mx-auto w-full max-w-[1200px] space-y-8 px-4 py-8 md:px-6">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                            Dashboard Masyarakat
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Selamat datang,{' '}
                            <span className="font-semibold text-foreground">
                                {user?.name ?? 'Warga'}
                            </span>
                            . Pantau status seluruh pengaduan Anda di sini.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <Button
                            asChild
                            className="min-h-[44px] gap-2 bg-[#FEA619] font-semibold text-[#2A1700] hover:bg-[#F59E0B]"
                        >
                            <Link to="/buat-laporan">
                                <PlusCircle
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span>Buat Laporan Baru</span>
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            className="min-h-[44px] gap-2 text-destructive hover:text-destructive"
                        >
                            <Link to="/keluar">
                                <LogOut
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span>Keluar</span>
                            </Link>
                        </Button>
                    </div>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Total Laporan Saya
                                        </p>
                                        <p className="mt-1 font-display text-2xl font-bold text-foreground">
                                            {data.summary.total}
                                        </p>
                                    </div>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-surface-container text-primary">
                                        <FileText
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Sedang Berjalan
                                        </p>
                                        <p className="mt-1 font-display text-2xl font-bold text-foreground">
                                            {data.summary.in_progress}
                                        </p>
                                    </div>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-amber-100 text-secondary">
                                        <Clock
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between p-5">
                                    <div>
                                        <p className="text-xs font-medium text-muted-foreground">
                                            Selesai Ditangani
                                        </p>
                                        <p className="mt-1 font-display text-2xl font-bold text-foreground">
                                            {data.summary.resolved}
                                        </p>
                                    </div>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-green-100 text-brand-accent">
                                        <CheckCircle2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Filter & List */}
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                {[
                                    { value: 'all' as const, label: 'Semua' },
                                    {
                                        value: 'pending' as const,
                                        label: 'Menunggu',
                                    },
                                    {
                                        value: 'in_progress' as const,
                                        label: 'Diproses',
                                    },
                                    {
                                        value: 'on_hold' as const,
                                        label: 'Tertunda',
                                    },
                                    {
                                        value: 'resolved' as const,
                                        label: 'Selesai',
                                    },
                                ].map((tab) => (
                                    <button
                                        key={tab.value}
                                        type="button"
                                        onClick={() =>
                                            setStatusFilter(tab.value)
                                        }
                                        className={cn(
                                            'min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors',
                                            statusFilter === tab.value
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-surface-container text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {filtered.length === 0 ? (
                                <EmptyState
                                    title="Belum ada laporan pada filter ini"
                                    description="Laporan yang Anda buat saat login akan muncul di sini."
                                    action={
                                        <Button asChild variant="outline">
                                            <Link to="/buat-laporan">
                                                Buat Laporan
                                            </Link>
                                        </Button>
                                    }
                                />
                            ) : (
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {filtered.map((complaint) => (
                                        <ComplaintCard
                                            key={complaint.id}
                                            complaint={complaint}
                                            href={`/lacak?q=${encodeURIComponent(complaint.ticket_number)}`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </PublicLayout>
    );
}
