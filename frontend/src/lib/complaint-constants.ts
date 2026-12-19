import type {
    ComplaintChannel,
    ComplaintStatus,
    ComplaintUrgency,
} from '@/types';

export type StatusMeta = {
    label: string;
    description: string;
    badgeClassName: string;
    dotColor: string;
};

export const COMPLAINT_STATUS_META: Record<ComplaintStatus, StatusMeta> = {
    pending: {
        label: 'Menunggu',
        description: 'Laporan diterima dan menunggu verifikasi petugas.',
        badgeClassName:
            'border-slate-200 bg-[#F1F5F9] text-[#334155]',
        dotColor: '#64748B',
    },
    verified: {
        label: 'Diverifikasi',
        description: 'Laporan dinyatakan valid dan siap ditindaklanjuti.',
        badgeClassName:
            'border-blue-200 bg-[#DBEAFE] text-[#1E3A8A]',
        dotColor: '#2563EB',
    },
    in_progress: {
        label: 'Diproses',
        description: 'Laporan sedang ditangani oleh petugas lapangan.',
        badgeClassName:
            'border-cyan-200 bg-[#CFFAFE] text-[#164E63]',
        dotColor: '#0891B2',
    },
    on_hold: {
        label: 'Tertunda',
        description: 'Penanganan mengalami kendala; alasan wajib tercatat.',
        badgeClassName:
            'border-amber-200 bg-[#FEF3C7] text-[#78350F]',
        dotColor: '#D97706',
    },
    resolved: {
        label: 'Selesai',
        description: 'Penanganan tuntas disertai catatan dan bukti.',
        badgeClassName:
            'border-green-200 bg-[#DCFCE7] text-[#14532D]',
        dotColor: '#16A34A',
    },
    rejected: {
        label: 'Ditolak',
        description: 'Laporan tidak dapat diproses sesuai ketentuan.',
        badgeClassName:
            'border-red-200 bg-[#FEE2E2] text-[#7F1D1D]',
        dotColor: '#DC2626',
    },
};

export type UrgencyMeta = {
    label: string;
    description: string;
    badgeClassName: string;
};

export const COMPLAINT_URGENCY_META: Record<ComplaintUrgency, UrgencyMeta> = {
    low: {
        label: 'Rendah',
        description: 'Gangguan ringan, tidak menghambat aktivitas utama.',
        badgeClassName: 'border-[#64748B]/40 text-[#475569] bg-transparent',
    },
    medium: {
        label: 'Sedang',
        description: 'Perlu penanganan terjadwal dalam batas SLA standar.',
        badgeClassName: 'border-[#2563EB]/40 text-[#1E40AF] bg-transparent',
    },
    high: {
        label: 'Tinggi',
        description: 'Berdampak luas pada masyarakat dan butuh respons cepat.',
        badgeClassName: 'border-[#EA580C]/50 text-[#C2410C] bg-transparent',
    },
    critical: {
        label: 'Kritis',
        description: 'Ancaman keselamatan jiwa, bencana, atau darurat publik.',
        badgeClassName: 'border-[#B91C1C]/60 text-[#B91C1C] bg-red-50/60',
    },
};

export const COMPLAINT_CHANNEL_LABELS: Record<ComplaintChannel, string> = {
    web: 'Website',
    android_webview: 'Aplikasi Android',
    whatsapp: 'Bot WhatsApp',
    telegram: 'Bot Telegram',
};

export function formatIndonesianDateTime(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return isoString;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Makassar',
    }).format(date);
}
