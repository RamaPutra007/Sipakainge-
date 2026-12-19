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
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ComplaintCard } from '@/components/features/complaint-card';
import { EmptyState } from '@/components/features/state-feedback';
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

const SAMPLE_RECENT_COMPLAINTS: Complaint[] = [
    {
        id: 1,
        ticket_number: 'LPR-202604-000089',
        title: 'Pohon Tumbang Menutup Sebagian Badan Jalan A. P. Pettarani',
        description:
            'Pohon berukuran besar tumbang akibat angin kencang dan menutup jalur lambat arah selatan.',
        status: 'in_progress',
        urgency: 'critical',
        channel: 'web',
        is_anonymous: false,
        is_overdue: false,
        sla_due_at: null,
        submitted_at: '2026-04-18T08:15:00+08:00',
        verified_at: '2026-04-18T08:30:00+08:00',
        resolved_at: null,
        rating: null,
        rating_feedback: null,
        duplicate_of_id: null,
        category: {
            id: 1,
            department_id: 1,
            name: 'Jalan & Jembatan',
            slug: 'jalan-jembatan',
            description: null,
            icon: null,
            default_urgency: 'high',
            is_active: true,
        },
        location: {
            id: 1,
            complaint_id: 1,
            region_id: null,
            latitude: -5.1476,
            longitude: 119.4327,
            address_text: 'Jl. A. P. Pettarani, Panakkukang',
        },
    },
    {
        id: 2,
        ticket_number: 'LPR-202604-000084',
        title: 'Saluran Drainase Tersumbat Menimbulkan Genangan di Jl. Perintis',
        description:
            'Air meluap ke badan jalan setiap hujan deras karena saluran tertutup sedimen.',
        status: 'on_hold',
        urgency: 'high',
        channel: 'whatsapp',
        is_anonymous: true,
        is_overdue: false,
        sla_due_at: null,
        submitted_at: '2026-04-17T14:20:00+08:00',
        verified_at: '2026-04-17T16:00:00+08:00',
        resolved_at: null,
        rating: null,
        rating_feedback: null,
        duplicate_of_id: null,
        category: {
            id: 2,
            department_id: 2,
            name: 'Drainase & Banjir',
            slug: 'drainase-banjir',
            description: null,
            icon: null,
            default_urgency: 'high',
            is_active: true,
        },
        location: {
            id: 2,
            complaint_id: 2,
            region_id: null,
            latitude: -5.1342,
            longitude: 119.4882,
            address_text: 'Jl. Perintis Kemerdekaan KM 9, Tamalanrea',
        },
    },
    {
        id: 3,
        ticket_number: 'LPR-202604-000078',
        title: 'Lampu Penerangan Jalan Umum Padam di Sekitar Jl. Penghibur',
        description:
            'Beberapa titik lampu jalan padam total sejak 2 malam terakhir.',
        status: 'resolved',
        urgency: 'medium',
        channel: 'telegram',
        is_anonymous: false,
        is_overdue: false,
        sla_due_at: null,
        submitted_at: '2026-04-15T19:45:00+08:00',
        verified_at: '2026-04-15T21:00:00+08:00',
        resolved_at: '2026-04-16T17:10:00+08:00',
        rating: 5,
        rating_feedback: 'Cepat ditangani oleh petugas.',
        duplicate_of_id: null,
        category: {
            id: 3,
            department_id: 3,
            name: 'Lampu Jalan (PJU)',
            slug: 'lampu-jalan',
            description: null,
            icon: null,
            default_urgency: 'medium',
            is_active: true,
        },
        location: {
            id: 3,
            complaint_id: 3,
            region_id: null,
            latitude: -5.1436,
            longitude: 119.4071,
            address_text: 'Jl. Penghibur, Ujung Pandang',
        },
    },
];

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
    const [recentComplaints, setRecentComplaints] = useState<Complaint[]>(
        SAMPLE_RECENT_COMPLAINTS,
    );

    useEffect(() => {
        void fetchPublicSummary()
            .then(setSummary)
            .catch(() => {
                // Keep fallback display when API is not running
            });
        void fetchPublicComplaints()
            .then((items) => {
                if (items.length > 0) {
                    setRecentComplaints(items.slice(0, 3));
                }
            })
            .catch(() => {
                // Keep fallback display when API is not running
            });
    }, []);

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
            <section className="relative overflow-hidden bg-background pt-10 pb-14 md:pt-14 md:pb-20">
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
                            <div className="relative overflow-hidden rounded-xl border border-border bg-surface-dim shadow-lg">
                                <img
                                    src="/images/hero-makassar.png"
                                    alt="Petugas pelayanan publik dan warga Kota Makassar berkolaborasi di sekitar Pantai Losari"
                                    className="h-[320px] w-full object-cover sm:h-[380px]"
                                />
                                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-xl border border-border bg-background/95 p-4 shadow-md backdrop-blur-sm">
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
                                Ringkasan penanganan laporan warga Kota Makassar
                                *(data contoh sebelum terhubung API)*.
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground sm:self-auto">
                            <span className="size-2 animate-pulse rounded-full bg-primary" />
                            Diperbarui Hari Ini
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-4 p-5 md:p-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-muted-foreground">
                                        Total Laporan Masuk
                                    </span>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-surface-container text-primary">
                                        <Inbox
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-3xl font-bold text-foreground">
                                        {summary
                                            ? summary.total.toLocaleString(
                                                  'id-ID',
                                              )
                                            : '12.480'}
                                    </p>
                                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
                                        <TrendingUp
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                        <span>+142 laporan minggu ini</span>
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-4 p-5 md:p-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-muted-foreground">
                                        Dalam Penanganan
                                    </span>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-amber-100 text-secondary">
                                        <Clock
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-3xl font-bold text-foreground">
                                        {summary
                                            ? summary.in_progress.toLocaleString(
                                                  'id-ID',
                                              )
                                            : '318'}
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Sedang ditindaklanjuti petugas
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-4 p-5 md:p-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-muted-foreground">
                                        Selesai
                                    </span>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-green-100 text-brand-accent">
                                        <CheckCircle2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-3xl font-bold text-foreground">
                                        {summary
                                            ? summary.resolved.toLocaleString(
                                                  'id-ID',
                                              )
                                            : '11.940'}
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-primary">
                                        95,6% tingkat penyelesaian
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex flex-col justify-between gap-4 p-5 md:p-6">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-muted-foreground">
                                        Rata-rata Respons
                                    </span>
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-surface-container text-primary">
                                        <Zap
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <p className="font-display text-3xl font-bold text-foreground">
                                        2,4 Jam
                                    </p>
                                    <p className="mt-1 text-xs text-muted-foreground">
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
                                            Bot WhatsApp Laporin+
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Alur terpandu singkat: pilih
                                            kategori, kirim foto, bagikan lokasi,
                                            dan opsi pelaporan anonim.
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
                                            Bot Telegram Laporin+
                                        </h3>
                                        <p className="text-sm text-muted-foreground">
                                            Gunakan tombol interaktif Telegram
                                            untuk melapor dan mengecek nomor
                                            tiket kapan saja.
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
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {POPULAR_CATEGORIES.map((category) => {
                            const Icon = category.icon;

                            return (
                                <Link
                                    key={category.name}
                                    to={`/lacak?kategori=${encodeURIComponent(category.name)}`}
                                    className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

                    {recentComplaints.length === 0 ? (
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
