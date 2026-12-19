import {
    AlertTriangle,
    Bell,
    Camera,
    CheckCircle2,
    ChevronRight,
    Clock,
    Construction,
    FileText,
    HelpCircle,
    LayoutGrid,
    Lightbulb,
    LogOut,
    MapPin,
    PlusCircle,
    Shield,
    Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ComplaintCard } from '@/components/features/complaint-card';
import { LeafletMap } from '@/components/features/leaflet-map';
import { LogoutDialog } from '@/components/features/logout-dialog';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import StaffLayout from '@/layouts/staff-layout';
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
    const [defaultAnonymous, setDefaultAnonymous] = useState(false);
    const [selectedMapId, setSelectedMapId] = useState<number | null>(null);

    useEffect(() => {
        if (user?.id) {
            setDefaultAnonymous(
                localStorage.getItem(
                    `laporin:citizen-default-anonymous:${user.id}`,
                ) === 'true',
            );
        }
    }, [user?.id]);

    function handleToggleDefaultAnonymous(nextValue: boolean) {
        setDefaultAnonymous(nextValue);
        if (user?.id) {
            localStorage.setItem(
                `laporin:citizen-default-anonymous:${user.id}`,
                String(nextValue),
            );
        }
    }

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
        <StaffLayout role="citizen">
            <div className="space-y-6">
                {/* Mobile Header Greeting & Location (mirrors beranda_aplikasi_masyarakat_laporin) */}
                <div className="flex items-start justify-between gap-3 sm:hidden">
                    <div className="space-y-1.5">
                        <p className="text-xs text-muted-foreground">
                            Selamat datang kembali,
                        </p>
                        <h1 className="font-display text-2xl font-bold text-foreground">
                            Halo, {user?.name?.split(' ')[0] ?? 'Warga'}
                        </h1>
                        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 shadow-xs">
                            <MapPin
                                className="size-3.5 text-primary"
                                aria-hidden="true"
                            />
                            <span className="text-xs font-medium text-muted-foreground">
                                Makassar, Sulawesi Selatan
                            </span>
                        </div>
                    </div>
                    <Link
                        to="/dashboard?tab=notifikasi"
                        aria-label="Notifikasi"
                        className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs hover:bg-surface-container"
                    >
                        <Bell className="size-5" aria-hidden="true" />
                        {data && data.summary.in_progress > 0 && (
                            <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
                        )}
                    </Link>
                </div>

                {/* Mobile Primary CTA & Quick Categories (mirrors beranda_mobile_masyarakat_interaktif_laporin) */}
                {activeTab === null && (
                    <div className="space-y-5 sm:hidden">
                        <Link
                            to="/buat-laporan"
                            className="flex w-full items-center justify-between gap-4 rounded-xl bg-primary p-5 text-primary-foreground shadow-md transition-transform active:scale-[0.99]"
                        >
                            <div className="space-y-1">
                                <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                                    Layanan Cepat 24 Jam
                                </span>
                                <p className="font-display text-lg font-bold">
                                    Buat Laporan Baru
                                </p>
                                <p className="text-xs text-primary-foreground/85">
                                    Foto &amp; laporkan masalah di sekitar Anda
                                </p>
                            </div>
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
                                <Camera
                                    className="size-6"
                                    aria-hidden="true"
                                />
                            </div>
                        </Link>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <h2 className="font-display text-base font-bold text-foreground">
                                    Kategori Cepat
                                </h2>
                                <span className="text-xs text-muted-foreground">
                                    Pilih jenis aduan
                                </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2.5">
                                {[
                                    {
                                        key: 'infrastruktur',
                                        label: 'Infrastruktur',
                                        icon: Construction,
                                        bg: 'bg-primary/10 text-primary',
                                    },
                                    {
                                        key: 'sampah',
                                        label: 'Sampah',
                                        icon: Trash2,
                                        bg: 'bg-green-100 text-green-700',
                                    },
                                    {
                                        key: 'lalu-lintas',
                                        label: 'Lalu Lintas',
                                        icon: AlertTriangle,
                                        bg: 'bg-amber-100 text-amber-700',
                                    },
                                    {
                                        key: 'keamanan',
                                        label: 'Keamanan',
                                        icon: Shield,
                                        bg: 'bg-red-100 text-red-700',
                                    },
                                    {
                                        key: 'penerangan',
                                        label: 'Penerangan',
                                        icon: Lightbulb,
                                        bg: 'bg-sky-100 text-sky-700',
                                    },
                                    {
                                        key: 'lainnya',
                                        label: 'Lainnya',
                                        icon: LayoutGrid,
                                        bg: 'bg-surface-container text-foreground',
                                    },
                                ].map((cat) => {
                                    const Icon = cat.icon;

                                    return (
                                        <Link
                                            key={cat.label}
                                            to={`/buat-laporan?quick=${cat.key}`}
                                            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-3 text-center shadow-xs transition-transform active:scale-95"
                                        >
                                            <span
                                                className={cn(
                                                    'flex size-10 items-center justify-center rounded-full',
                                                    cat.bg,
                                                )}
                                            >
                                                <Icon
                                                    className="size-5"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                            <span className="text-[11px] font-semibold text-foreground">
                                                {cat.label}
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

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

                {/* Citizen Quick Menu (Mobile only; Desktop uses Sidebar in StaffLayout) */}
                <nav
                    aria-label="Menu Masyarakat"
                    className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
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
                        {
                            label: 'Peta',
                            href: '/dashboard?tab=peta',
                            tab: 'peta',
                        },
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
                        {activeTab === 'peta' && (
                            <div className="space-y-4">
                                <Card className="overflow-hidden border-border bg-card shadow-xs">
                                    <CardContent className="p-0">
                                        <LeafletMap
                                            mode="viewer"
                                            complaints={data.complaints}
                                            selectedId={
                                                selectedMapId ??
                                                data.complaints[0]?.id ??
                                                null
                                            }
                                            onSelectComplaint={(id) =>
                                                setSelectedMapId(id)
                                            }
                                            className="h-[420px] w-full"
                                        />
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {activeTab === 'profil' && (
                            <div className="space-y-4">
                                <Card className="border-border bg-card">
                                    <CardContent className="flex items-center gap-4 p-4">
                                        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-xl font-bold text-primary">
                                            {(user?.name ?? 'W')
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h2 className="truncate font-display text-base font-bold text-foreground">
                                                {user?.name ?? 'Warga Makassar'}
                                            </h2>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {user?.email ?? '-'}
                                            </p>
                                            <p className="mt-0.5 text-xs font-semibold text-primary">
                                                Warga Terverifikasi
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>

                                <div className="grid grid-cols-3 gap-2.5">
                                    <Card className="border-border bg-card">
                                        <CardContent className="p-3.5 text-center">
                                            <p className="font-display text-xl font-bold text-foreground">
                                                {data.summary.total}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Total
                                            </p>
                                        </CardContent>
                                    </Card>
                                    <Card className="border-border bg-card">
                                        <CardContent className="p-3.5 text-center">
                                            <p className="font-display text-xl font-bold text-secondary">
                                                {data.summary.in_progress}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Diproses
                                            </p>
                                        </CardContent>
                                    </Card>
                                    <Card className="border-border bg-card">
                                        <CardContent className="p-3.5 text-center">
                                            <p className="font-display text-xl font-bold text-primary">
                                                {data.summary.resolved}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Selesai
                                            </p>
                                        </CardContent>
                                    </Card>
                                </div>

                                <Card className="border-border bg-card">
                                    <CardContent className="space-y-3 p-4">
                                        <div>
                                            <p className="font-display text-sm font-semibold text-foreground">
                                                Preferensi Identitas Saat
                                                Melapor
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Atur tampilan default nama Anda
                                                saat membuat laporan baru.
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleToggleDefaultAnonymous(
                                                        false,
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                                                    !defaultAnonymous
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-surface-dim text-foreground',
                                                )}
                                            >
                                                Tampilkan Nama
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleToggleDefaultAnonymous(
                                                        true,
                                                    )
                                                }
                                                className={cn(
                                                    'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                                                    defaultAnonymous
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-border bg-surface-dim text-foreground',
                                                )}
                                            >
                                                Selalu Anonim
                                            </button>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="divide-y divide-border border-border bg-card">
                                    <Link
                                        to="/peta"
                                        className="flex items-center justify-between px-4 py-3.5 text-sm font-medium text-foreground hover:bg-surface-dim"
                                    >
                                        <span className="flex items-center gap-3">
                                            <MapPin
                                                className="size-4 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span>Peta Kejadian Makassar</span>
                                        </span>
                                        <ChevronRight
                                            className="size-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                    <a
                                        href="tel:112"
                                        className="flex items-center justify-between px-4 py-3.5 text-sm font-medium text-foreground hover:bg-surface-dim"
                                    >
                                        <span className="flex items-center gap-3">
                                            <HelpCircle
                                                className="size-4 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Bantuan &amp; Layanan Darurat
                                                112
                                            </span>
                                        </span>
                                        <ChevronRight
                                            className="size-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setLogoutOpen(true)}
                                        className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-destructive hover:bg-red-50"
                                    >
                                        <span className="flex items-center gap-3">
                                            <LogOut
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Keluar dari Akun</span>
                                        </span>
                                        <ChevronRight
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </Card>
                            </div>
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
        </StaffLayout>
    );
}
