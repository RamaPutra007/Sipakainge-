import {
    ChevronDown,
    Clock,
    Globe,
    HelpCircle,
    Lock,
    MessageCircle,
    Send,
    ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PublicLayout from '@/layouts/public-layout';
import { cn } from '@/lib/utils';

const GUIDES = [
    {
        title: 'Cara Melapor di Web',
        icon: Globe,
        steps: [
            'Klik tombol Buat Laporan pada bilah navigasi atau halaman Beranda.',
            'Isi detail masalah, kategori, tingkat urgensi, dan unggah foto bukti.',
            'Tandai titik lokasi pada peta atau gunakan lokasi perangkat Anda.',
            'Pilih opsi Lapor secara Anonim bila ingin menyembunyikan identitas, lalu kirim untuk memperoleh nomor tiket.',
        ],
    },
    {
        title: 'Cara Melapor lewat Bot WhatsApp (0882022131402)',
        icon: MessageCircle,
        steps: [
            'Simpan atau buka WhatsApp resmi Laporin+ di nomor 0882022131402 lalu kirim pesan "Lapor" atau "Halo".',
            'Pilih kategori masalah dari daftar menu yang dikirimkan bot.',
            'Kirim deskripsi singkat, bagikan pin lokasi (Share Location), dan lampirkan foto.',
            'Pilih mode anonim jika diperlukan, konfirmasi laporan, dan simpan nomor tiket Anda.',
        ],
    },
    {
        title: 'Cara Melapor lewat Bot Telegram (Laporin Plus)',
        icon: Send,
        steps: [
            'Cari dan mulai percakapan dengan Bot Telegram "Laporin Plus" menggunakan perintah /start.',
            'Ikuti panduan interaktif untuk memilih kategori dan tingkat urgensi.',
            'Kirim lokasi kejadian dan deskripsi singkat masalah Anda.',
            'Bot akan menerbitkan nomor tiket dan mengirimkan notifikasi pembaruan status secara otomatis.',
        ],
    },
    {
        title: 'Cara Memantau Status & Alasan Keterlambatan',
        icon: Clock,
        steps: [
            'Buka halaman Lacak Laporan dan masukkan nomor tiket atau kode pelacakan anonim.',
            'Periksa status terkini (Menunggu, Diverifikasi, Diproses, Tertunda, Selesai, atau Ditolak).',
            'Jika laporan berstatus Tertunda, sistem wajib menampilkan alasan kendala dan perkiraan tindak lanjut.',
        ],
    },
];

const FAQ_ITEMS = [
    {
        question: 'Apakah identitas pelapor anonim benar-benar aman?',
        answer: 'Ya. Pada laporan anonim, identitas dan kontak pelapor dipisahkan secara terenkripsi dan tidak pernah ditampilkan kepada petugas lapangan, admin, maupun publik. Metadata EXIF pada foto (seperti koordinat GPS kamera) juga dibersihkan.',
    },
    {
        question:
            'Bagaimana cara melacak laporan jika saya melapor secara anonim?',
        answer: 'Setelah mengirim laporan anonim, Anda akan menerima nomor tiket dan kode pelacakan unik. Simpan kode tersebut dengan baik karena tidak dapat dipulihkan jika hilang, lalu gunakan pada halaman Lacak Laporan.',
    },
    {
        question: 'Berapa lama laporan saya akan ditanggapi?',
        answer: 'Usulan target SLA respons awal adalah maksimal 24 jam untuk urgensi Tinggi/Kritis dan maksimal 72 jam untuk urgensi Sedang/Rendah.',
    },
    {
        question:
            'Apa yang harus dilakukan jika laporan sudah ditandai Selesai tetapi masalah belum tuntas?',
        answer: 'Pelapor dapat memeriksa foto bukti penyelesaian pada detail laporan, memberikan rating/umpan balik, atau menggunakan opsi Buka Kembali (Reopen) sesuai ketentuan yang berlaku.',
    },
];

export default function GuideFaqPage() {
    const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

    return (
        <PublicLayout>
            <div className="mx-auto w-full max-w-[1200px] space-y-12 px-4 py-10 md:px-6">
                {/* Header */}
                <section className="max-w-2xl space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        <HelpCircle className="size-4" aria-hidden="true" />
                        <span>Pusat Bantuan Laporin+</span>
                    </span>
                    <h1 className="font-display text-3xl font-bold text-foreground">
                        Panduan &amp; Pertanyaan Umum (FAQ)
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        Pelajari cara menyampaikan pengaduan melalui Web maupun
                        Bot, cara melacak progres, dan perlindungan privasi
                        pelapor anonim.
                    </p>
                </section>

                {/* Step by step guides */}
                <section className="space-y-6">
                    <h2 className="font-display text-2xl font-bold text-foreground">
                        Panduan Langkah demi Langkah
                    </h2>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {GUIDES.map((guide) => {
                            const Icon = guide.icon;

                            return (
                                <Card
                                    key={guide.title}
                                    className="border-border bg-card shadow-sm"
                                >
                                    <CardContent className="space-y-4 p-6">
                                        <div className="flex items-center gap-3">
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                <Icon
                                                    className="size-5"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                            <h3 className="font-display text-lg font-semibold text-foreground">
                                                {guide.title}
                                            </h3>
                                        </div>
                                        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
                                            {guide.steps.map((step) => (
                                                <li key={step}>{step}</li>
                                            ))}
                                        </ol>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                {/* Privacy Section */}
                <section
                    id="privasi"
                    className="rounded-xl border border-primary/20 bg-primary/5 p-6 md:p-8"
                >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Lock className="size-6" aria-hidden="true" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="font-display text-xl font-bold text-foreground">
                                Kebijakan Privasi Pelapor Anonim
                            </h2>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Laporin+ menerapkan pemisahan data identitas
                                untuk pelapor anonim. Tidak ada peran di dalam
                                aplikasi—termasuk Petugas, Admin, maupun Super
                                Admin—yang dapat melihat identitas atau alamat IP
                                pelapor anonim.
                            </p>
                            <div className="flex flex-wrap gap-3 pt-2">
                                <Button
                                    asChild
                                    className="min-h-[44px] bg-primary text-primary-foreground hover:bg-primary-hover"
                                >
                                    <Link to="/buat-laporan">
                                        Buat Laporan Sekarang
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* FAQ Accordion */}
                <section className="space-y-5">
                    <h2 className="font-display text-2xl font-bold text-foreground">
                        Pertanyaan yang Sering Diajukan (FAQ)
                    </h2>
                    <div className="space-y-3">
                        {FAQ_ITEMS.map((faq, index) => {
                            const isOpen = openFaqIndex === index;

                            return (
                                <div
                                    key={faq.question}
                                    className="rounded-xl border border-border bg-card"
                                >
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                            setOpenFaqIndex(
                                                isOpen ? null : index,
                                            )
                                        }
                                        className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground"
                                    >
                                        <span>{faq.question}</span>
                                        <ChevronDown
                                            className={cn(
                                                'size-4 shrink-0 text-muted-foreground transition-transform',
                                                isOpen && 'rotate-180',
                                            )}
                                            aria-hidden="true"
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                                            {faq.answer}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Help CTA */}
                <section className="rounded-xl border border-border bg-surface-dim p-6 text-center md:p-8">
                    <ShieldCheck
                        className="mx-auto mb-3 size-8 text-primary"
                        aria-hidden="true"
                    />
                    <h2 className="font-display text-xl font-bold text-foreground">
                        Masih butuh bantuan? Hubungi Bot WA / Telegram
                    </h2>
                    <p className="mx-auto mt-1 max-w-lg text-sm text-muted-foreground">
                        Gunakan tombol <strong>Lapor via Bot</strong> di pojok
                        kanan bawah atau langsung lapor lewat formulir web.
                    </p>
                </section>
            </div>
        </PublicLayout>
    );
}
