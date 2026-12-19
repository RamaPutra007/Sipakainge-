import { CheckCircle2, Clock, FileText, LogOut, PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ComplaintCard } from '@/components/features/complaint-card';
import { LogoutDialog } from '@/components/features/logout-dialog';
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
    const [searchParams] = useSearchParams();
    const activeTab = searchParams.get('tab');
    const [data, setData] = useState<CitizenDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>(
        'all',
    );
    const [logoutOpen, setLogoutOpen] = useState(false);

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
            <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-5 md:space-y-8 md:px-6 md:py-8">
                {/* Mobile Profile Welcome Card (mirrors dashboard_masyarakat_laporin) */}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-primary p-4 text-primary-foreground shadow-sm sm:hidden">
                    <div className="min-w-0">
                        <p className="text-xs opacity-90">
                            Selamat datang kembali,
                        </p>
                        <h1 className="mt-0.5 truncate font-display text-lg font-bold">
                            {user?.name ?? 'Warga Makassar'}
                        </h1>
                        <p className="mt-0.5 text-[11px] opacity-90">
                            Warga Kota Makassar
                        </p>
                    </div>
                    <Button
                        asChild
                        size="sm"
                        className="min-h-[40px] shrink-0 gap-1.5 bg-[#FEA619] px-3.5 font-semibold text-[#2A1700] hover:bg-[#F59E0B]"
                    >
                        <Link to="/buat-laporan">
                            <PlusCircle className="size-4" aria-hidden="true" />
                            <span>Lapor</span>
                        </Link>
                    </Button>
                </div>

                {/* Desktop Header */}
                <div className="hidden flex-col justify-between gap-4 sm:flex sm:flex-row sm:items-center">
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
                            type="button"
                            variant="outline"
                            onClick={() => setLogoutOpen(true)}
                            className="min-h-[44px] gap-2 text-destructive hover:text-destructive"
                        >
                            <LogOut className="size-4" aria-hidden="true" />
                            <span>Keluar</span>
                        </Button>
                    </div>
                </div>

                {/* Citizen Quick Menu (Dashboard · Buat Laporan · Laporan Saya · Detail · Peta · Notifikasi · Profil) */}
                <nav
                    aria-label="Menu Masyarakat"
                    className="flex items-center gap-2 overflow-x-auto pb-1"
                >
                    {[
                        { label: 'Dashboard', href: '/dashboard', tab: null },
                        { label: 'Buat Laporan', href: '/buat-laporan', tab: '__route__' },
                        {
                            label: 'Laporan Saya',
                            href: '/dashboard?tab=laporan-saya',
                            tab: 'laporan-saya',
                        },
                        { label: 'Detail Laporan', href: '/lacak', tab: '__route__' },
                        { label: 'Peta', href: '/peta', tab: '__route__' },
                        {
                            label: 'Notifikasi',
                            href: '/dashboard?tab=notifikasi',
                            tab: 'notifikasi',
                        },
                        {
                            label: 'Profil',
                            href: '/dashboard?tab=profil',
                            tab: 'profil',
                        },
                    ].map((menu) => {
                        const isActive =
                            menu.tab !== '__route__' && activeTab === menu.tab;

                        return (
                            <Link
                                key={menu.label}
                                to={menu.href}
                                className={cn(
                                    'inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                                    isActive
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-foreground hover:border-primary hover:text-primary',
                                )}
                            >
                                {menu.label}
                            </Link>
                        );
                    })}
                </nav>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {activeTab === 'profil' && (
                            <Card className="border-border bg-card">
                                <CardContent className="space-y-3 p-5">
                                    <h2 className="font-display text-lg font-bold text-foreground">
                                        Profil Warga
                                    </h2>
                                    <div className="space-y-1 text-sm">
                                        <p>
                                            <span className="text-muted-foreground">
                                                Nama:{' '}
                                            </span>
                                            <span className="font-semibold text-foreground">
                                                {user?.name ?? 'Warga Makassar'}
                                            </span>
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">
                                                Email:{' '}
                                            </span>
                                            <span className="font-semibold text-foreground">
                                                {user?.email ?? '-'}
                                            </span>
                                        </p>
                                        <p>
                                            <span className="text-muted-foreground">
                                                Peran:{' '}
                                            </span>
                                            <span className="font-semibold text-primary">
                                                Masyarakat (Warga)
                                            </span>
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {activeTab === 'notifikasi' && (
                            <Card className="border-border bg-card">
                                <CardContent className="space-y-3 p-5">
                                    <h2 className="font-display text-lg font-bold text-foreground">
                                        Notifikasi Pembaruan Status
                                    </h2>
                                    {data.complaints.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">
                                            Belum ada notifikasi pembaruan
                                            laporan.
                                        </p>
                                    ) : (
                                        <div className="space-y-2">
                                            {data.complaints.map((item) => (
                                                <Link
                                                    key={item.id}
                                                    to={`/lacak?q=${encodeURIComponent(item.ticket_number)}`}
                                                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-dim p-3 text-xs hover:border-primary"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="font-mono font-bold text-primary">
                                                            {item.ticket_number}
                                                        </p>
                                                        <p className="truncate font-medium text-foreground">
                                                            {item.title}
                                                        </p>
                                                    </div>
                                                    <span className="shrink-0 font-semibold text-primary">
                                                        {item.status}
                                                    </span>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Summary Cards */}
                        {activeTab === null && (
                        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                                            Total Aduan
                                        </p>
                                        <p className="mt-1 font-display text-lg font-bold text-foreground sm:text-2xl">
                                            {data.summary.total}
                                        </p>
                                    </div>
                                    <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary sm:flex">
                                        <FileText
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                                            Diproses
                                        </p>
                                        <p className="mt-1 font-display text-lg font-bold text-secondary sm:text-2xl">
                                            {data.summary.in_progress}
                                        </p>
                                    </div>
                                    <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-secondary sm:flex">
                                        <Clock
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                                            Selesai
                                        </p>
                                        <p className="mt-1 font-display text-lg font-bold text-primary sm:text-2xl">
                                            {data.summary.resolved}
                                        </p>
                                    </div>
                                    <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-brand-accent sm:flex">
                                        <CheckCircle2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                        )}

                        {/* Filter & List */}
                        {(activeTab === null ||
                            activeTab === 'laporan-saya') && (
                        <div
                            id="laporan-saya"
                            className="scroll-mt-20 space-y-4"
                        >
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
                        )}
                    </>
                )}
            </div>

            <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
        </PublicLayout>
    );
}
