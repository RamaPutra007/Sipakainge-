import {
    CheckCircle2,
    ClipboardList,
    Clock,
    Construction,
    Droplets,
    Inbox,
    Lightbulb,
    MapPin,
    Megaphone,
    MessageCircle,
    Search,
    SearchCheck,
    Send,
    Trash2,
    TrendingUp,
    Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ComplaintCard } from '@/components/features/complaint-card';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import PublicLayout from '@/layouts/public-layout';
import {
    fetchPublicComplaints,
    fetchPublicSummary,
    type PublicSummary,
} from '@/services/complaint-service';
import type { Complaint } from '@/types';

const POPULAR_CATEGORIES = [
    {
        name: 'Jalan & Jembatan',
        count: '3.420 laporan',
        icon: Construction,
    },
    {
        name: 'Drainase & Banjir',
        count: '2.890 laporan',
        icon: Droplets,
    },
    {
        name: 'Lampu Jalan (PJU)',
        count: '2.150 laporan',
        icon: Lightbulb,
    },
    {
        name: 'Kebersihan & Sampah',
        count: '1.940 laporan',
        icon: Trash2,
    },
];

export default function HomePage() {
    const navigate = useNavigate();
    const [ticketQuery, setTicketQuery] = useState('');
    const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
    const [summary, setSummary] = useState<PublicSummary | null>(null);
    const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [loadError, setLoadError] = useState(false);

    const loadHomeData = useCallback(async () => {
        setLoadingData(true);
        setLoadError(false);
        try {
            const [sum, items] = await Promise.all([
                fetchPublicSummary(),
                fetchPublicComplaints(),
            ]);
            setSummary(sum);
            setRecentComplaints(items.slice(0, 3));
        } catch {
            setLoadError(true);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        void loadHomeData();
    }, [loadHomeData]);

    function handleTicketSearch(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = ticketQuery.trim();
        if (!trimmed) {
            setSearchFeedback(
                'Silakan masukkan nomor tiket atau kode pelacakan (contoh: LPR-202604-000089).',
            );
            return;
        }
        setSearchFeedback(null);
        navigate(`/lacak?q=${encodeURIComponent(trimmed)}`);
    }

    return (
        <PublicLayout>
            {/* Hero Section */}
            <section className="relative overflow-hidden bg-background pt-6 pb-10 md:pt-14 md:pb-20">
                <div className="pointer-events-none absolute inset-0 opacity-40">
                    <div className="absolute -right-24 -top-24 size-96 rounded-full bg-primary/15 blur-3xl" />
                    <div className="absolute -left-24 top-1/2 size-72 rounded-full bg-amber-300/20 blur-3xl" />
                </div>

                <div className="relative mx-auto max-w-[1200px] px-4 md:px-6">
                    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                        {/* Left Column */}
                        <div className="space-y-6 lg:col-span-7">
                            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
                                <MapPin className="size-4" aria-hidden="true" />
                                <span>
                                    Layanan Pengaduan Resmi Pemerintah Kota
                                    Makassar
                                </span>
                            </div>

                            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground md:text-5xl md:leading-[1.15]">
                                Sampaikan Aduan Kota Makassar dengan Cepat &amp;
                                Transparan
                            </h1>

                            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                                Laporkan jalan rusak, lampu jalan padam, sampah
                                menumpuk, atau kendala fasilitas umum lainnya.
                                Pantau proses penanganan secara langsung hingga
                                tuntas.
                            </p>

                            {/* Quick Ticket Search */}
                            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
                                <label
                                    htmlFor="ticket-search"
                                    className="block text-sm font-semibold text-foreground"
                                >
                                    Lacak Status Laporan Anda
                                </label>
                                <form
                                    onSubmit={handleTicketSearch}
                                    className="flex flex-col gap-3 sm:flex-row"
                                >
                                    <div className="relative flex-1">
                                        <Search
                                            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <Input
                                            id="ticket-search"
                                            type="text"
                                            value={ticketQuery}
                                            onChange={(e) =>
                                                setTicketQuery(e.target.value)
                                            }
                                            placeholder="Masukkan Nomor Tiket (contoh: LPR-202604-000089)"
                                            className="min-h-[44px] pl-10"
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        className="min-h-[44px] gap-2 bg-primary px-6 text-primary-foreground hover:bg-primary-hover"
                                    >
                                        <SearchCheck
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        <span>Lacak Laporan</span>
                                    </Button>
                                </form>
                                {searchFeedback && (
                                    <p
                                        role="alert"
                                        className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary"
                                    >
                                        {searchFeedback}
                                    </p>
                                )}
                            </div>

                            {/* Primary CTAs */}
                            <div className="flex flex-col items-stretch gap-3.5 pt-1 sm:flex-row sm:items-center">
                                <Button
                                    asChild
                                    className="min-h-[48px] gap-2.5 bg-[#FEA619] px-6 text-sm font-semibold text-[#2A1700] shadow-sm hover:bg-[#F59E0B]"
                                >
                                    <Link to="/buat-laporan">
                                        <Megaphone
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                        <span>Buat Laporan Sekarang</span>
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="min-h-[48px] gap-2.5 border-2 border-primary px-6 text-sm font-semibold text-primary hover:bg-primary/5"
                                >
                                    <a href="#laporan-terbaru">
                                        <ClipboardList
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                        <span>Lihat Laporan Sekitar</span>
                                    </a>
                                </Button>
                            </div>
                        </div>

                        {/* Right Column: Civic Photo */}
                        <div className="lg:col-span-5">
                            <div className="overflow-hidden rounded-xl border border-border bg-surface-dim shadow-lg">
                                <img
                                    src="/images/hero.png"
                                    alt="Petugas pelayanan publik dan warga Kota Makassar berkolaborasi di sekitar Pantai Losari"
                                    className="block h-auto w-full object-contain"
                                />
                                <div className="flex items-center gap-3 border-t border-border bg-background/95 p-4">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                        <CheckCircle2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-foreground">
                                            100% Transparan &amp; Terpantau
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Terhubung langsung ke OPD Kota
                                            Makassar
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4 KPI Cards */}
            <section className="bg-surface-neutral py-10 md:py-12">
                <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="font-display text-2xl font-bold text-foreground">
                                Transparansi Kinerja Real-Time
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Ringkasan penanganan laporan warga Kota
                                Makassar.
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground sm:self-auto">
                            <span className="size-2 animate-pulse rounded-full bg-primary" />
                            Diperbarui Hari Ini
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 md:gap-6">
                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-3 p-4 md:gap-4 md:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground md:text-sm">
                                        Total Laporan Masuk
                                    </span>
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary md:size-10">
                                        <Inbox
                                            className="size-4 md:size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-2xl font-bold text-foreground md:text-3xl">
                                        {loadingData
                                            ? '...'
                                            : summary
                                                ? summary.total.toLocaleString(
                                                    'id-ID',
                                                )
                                                : '-'}
                                    </p>
                                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-primary md:text-xs">
                                        <TrendingUp
                                            className="size-3.5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <span>+142 laporan minggu ini</span>
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-3 p-4 md:gap-4 md:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground md:text-sm">
                                        Dalam Penanganan
                                    </span>
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-secondary md:size-10">
                                        <Clock
                                            className="size-4 md:size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-2xl font-bold text-foreground md:text-3xl">
                                        {loadingData
                                            ? '...'
                                            : summary
                                                ? summary.in_progress.toLocaleString(
                                                    'id-ID',
                                                )
                                                : '-'}
                                    </p>
                                    <p className="mt-1 text-[11px] text-muted-foreground md:text-xs">
                                        Sedang ditindaklanjuti petugas
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-3 p-4 md:gap-4 md:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground md:text-sm">
                                        Selesai
                                    </span>
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-100 text-brand-accent md:size-10">
                                        <CheckCircle2
                                            className="size-4 md:size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-2xl font-bold text-foreground md:text-3xl">
                                        {loadingData
                                            ? '...'
                                            : summary
                                                ? summary.resolved.toLocaleString(
                                                    'id-ID',
                                                )
                                                : '-'}
                                    </p>
                                    <p className="mt-1 text-[11px] font-medium text-primary md:text-xs">
                                        95,6% tingkat penyelesaian
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-3 p-4 md:gap-4 md:p-6">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground md:text-sm">
                                        Rata-rata Respons
                                    </span>
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary md:size-10">
                                        <Zap
                                            className="size-4 md:size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-2xl font-bold text-foreground md:text-3xl">
                                        2,4 Jam
                                    </p>
                                    <p className="mt-1 text-[11px] text-muted-foreground md:text-xs">
                                        Target SLA urgensi tinggi ≤ 24 jam
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Bot Channels Section */}
            <section className="bg-background py-10 md:py-12">
                <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                    <div className="mb-6">
                        <h2 className="font-display text-2xl font-bold text-foreground">
                            Lapor Lebih Cepat Tanpa Buka Web
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Kirim pengaduan, bagikan pin lokasi, dan terima
                            notifikasi status langsung lewat aplikasi pesan.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <Card className="border-border bg-surface-dim shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-5 p-6">
                                <div className="flex items-start gap-4">
                                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <MessageCircle
                                            className="size-6"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="font-display text-lg font-semibold text-foreground">
                                            Bot WhatsApp (0882022131402)
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Kirim &quot;Lapor&quot; ke WhatsApp
                                            0882022131402: pilih kategori, kirim
                                            foto, bagikan pin lokasi, dan opsi
                                            pelaporan anonim.
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="min-h-[44px] w-fit border-primary text-primary hover:bg-primary/5"
                                >
                                    <Link to="/panduan">
                                        Lihat Panduan WhatsApp
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-surface-dim shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-5 p-6">
                                <div className="flex items-start gap-4">
                                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <Send
                                            className="size-6"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="font-display text-lg font-semibold text-foreground">
                                            Bot Telegram (Laporin Plus)
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Cari &quot;Laporin Plus&quot; di
                                            Telegram untuk melapor cepat dan
                                            memantau nomor tiket kapan saja.
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="min-h-[44px] w-fit border-primary text-primary hover:bg-primary/5"
                                >
                                    <Link to="/panduan">
                                        Lihat Panduan Telegram
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            {/* Popular Categories */}
            <section className="bg-surface-neutral py-10 md:py-12">
                <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                    <h2 className="mb-6 font-display text-2xl font-bold text-foreground">
                        Kategori Laporan Populer
                    </h2>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 md:gap-4">
                        {POPULAR_CATEGORIES.map((category) => {
                            const Icon = category.icon;

                            return (
                                <Link
                                    key={category.name}
                                    to={`/lacak?kategori=${encodeURIComponent(category.name)}`}
                                    className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-4 text-center shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:text-left"
                                >
                                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <div>
                                        <p className="font-display text-sm font-semibold text-foreground">
                                            {category.name}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {category.count}
                                        </p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Recent Complaints */}
            <section id="laporan-terbaru" className="bg-background py-10 md:py-14">
                <div className="mx-auto max-w-[1200px] px-4 md:px-6">
                    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                        <div>
                            <h2 className="font-display text-2xl font-bold text-foreground">
                                Laporan Terbaru di Sekitar Anda
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Pantau tindak lanjut masalah publik di Kota
                                Makassar.
                            </p>
                        </div>
                        <Button asChild variant="outline" className="min-h-[44px] w-fit">
                            <Link to="/lacak">Lihat Semua Laporan</Link>
                        </Button>
                    </div>

                    {loadingData ? (
                        <LoadingState rows={3} />
                    ) : loadError ? (
                        <ErrorState onRetry={() => void loadHomeData()} />
                    ) : recentComplaints.length === 0 ? (
                        <EmptyState
                            title="Belum ada laporan"
                            description="Jadilah warga pertama yang melaporkan masalah di sekitar Anda."
                        />
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
                            {recentComplaints.map((complaint) => (
                                <ComplaintCard
                                    key={complaint.id}
                                    complaint={complaint}
                                    href={`/lacak?q=${encodeURIComponent(complaint.ticket_number)}`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
