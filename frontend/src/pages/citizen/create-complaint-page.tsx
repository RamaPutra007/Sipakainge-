import axios from 'axios';
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Construction,
    Copy,
    ExternalLink,
    LayoutGrid,
    Lightbulb,
    LocateFixed,
    MapPin,
    MessageCircle,
    Save,
    Search,
    Send,
    Shield,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { LeafletMap } from '@/components/features/leaflet-map';
import { UploadField } from '@/components/features/upload-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/auth-context';
import PublicLayout from '@/layouts/public-layout';
import { COMPLAINT_URGENCY_META } from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import {
    createAnonymousComplaint,
    createAuthenticatedComplaint,
    fetchCategories,
} from '@/services/complaint-service';
import type { ComplaintCategory, ComplaintUrgency } from '@/types';

const FALLBACK_CATEGORIES: ComplaintCategory[] = [
    {
        id: 1,
        department_id: 1,
        name: 'Jalan & Jembatan',
        slug: 'jalan-jembatan',
        description: null,
        icon: 'construction',
        default_urgency: 'high',
        is_active: true,
    },
    {
        id: 2,
        department_id: 1,
        name: 'Drainase & Banjir',
        slug: 'drainase-banjir',
        description: null,
        icon: 'droplets',
        default_urgency: 'high',
        is_active: true,
    },
    {
        id: 3,
        department_id: 2,
        name: 'Lampu Jalan (PJU)',
        slug: 'lampu-jalan',
        description: null,
        icon: 'lightbulb',
        default_urgency: 'medium',
        is_active: true,
    },
    {
        id: 4,
        department_id: 3,
        name: 'Kebersihan & Sampah',
        slug: 'kebersihan-sampah',
        description: null,
        icon: 'trash-2',
        default_urgency: 'medium',
        is_active: true,
    },
];

type QuickProblemTemplate = {
    label: string;
    title: string;
    description: string;
    urgency: ComplaintUrgency;
};

const CATEGORY_QUICK_TEMPLATES: Record<string, QuickProblemTemplate[]> = {
    jalan: [
        {
            label: 'Jalan berlubang',
            title: 'Jalan berlubang parah membahayakan pengendara',
            description:
                'Terdapat lubang cukup dalam dan lebar di badan jalan yang membahayakan pengendara roda dua maupun roda empat, terutama saat malam hari atau hujan.',
            urgency: 'high',
        },
        {
            label: 'Aspal rusak / terkelupas',
            title: 'Permukaan aspal rusak dan terkelupas',
            description:
                'Kondisi aspal jalan rusak berat dan berkerikil sehingga menghambat arus lalu lintas dan rawan menyebabkan kecelakaan.',
            urgency: 'medium',
        },
        {
            label: 'Trotoar / gorong-gorong rusak',
            title: 'Trotoar rusak dan penutup gorong-gorong amblas',
            description:
                'Penutup saluran di trotoar rusak atau berlubang sehingga membahayakan pejalan kaki di sekitar lokasi.',
            urgency: 'high',
        },
    ],
    drainase: [
        {
            label: 'Drainase tersumbat',
            title: 'Saluran drainase tersumbat memicu genangan air',
            description:
                'Saluran drainase dipenuhi sedimen lumpur dan sampah sehingga air tidak mengalir lancar dan meluap ke jalan saat hujan.',
            urgency: 'high',
        },
        {
            label: 'Banjir / genangan tinggi',
            title: 'Genangan air tinggi menggenangi akses jalan warga',
            description:
                'Air menggenangi badan jalan dan permukiman warga dengan ketinggian cukup mengganggu aktivitas serta berisiko merusak kendaraan.',
            urgency: 'critical',
        },
        {
            label: 'Gorong-gorong jebol',
            title: 'Dinding saluran / gorong-gorong jebol',
            description:
                'Struktur beton saluran air mengalami keretakan atau jebol sehingga air merembes ke area sekitar.',
            urgency: 'high',
        },
    ],
    lampu: [
        {
            label: 'Lampu jalan padam',
            title: 'Lampu penerangan jalan umum (PJU) padam total',
            description:
                'Lampu PJU di sepanjang ruas jalan ini padam total pada malam hari sehingga kondisi jalan gelap dan rawan kecelakaan maupun tindak kriminal.',
            urgency: 'medium',
        },
        {
            label: 'Tiang miring / kabel terjuntai',
            title: 'Tiang PJU miring dan kabel listrik menjuntai',
            description:
                'Tiang lampu jalan tampak miring disertai kabel yang menjuntai rendah sehingga berpotensi membahayakan pengguna jalan.',
            urgency: 'high',
        },
        {
            label: 'Lampu berkedip / redup',
            title: 'Lampu penerangan jalan berkedip dan sangat redup',
            description:
                'Penerangan jalan tidak stabil (berkedip-kedip) sehingga pencahayaan di sekitar lokasi tidak memadai saat malam hari.',
            urgency: 'low',
        },
    ],
    sampah: [
        {
            label: 'Sampah menumpuk',
            title: 'Tumpukan sampah menumpuk belum terangkut',
            description:
                'Sampah rumah tangga menumpuk di pinggir jalan/TPS selama beberapa hari, menimbulkan bau menyengat dan mengganggu kenyamanan warga.',
            urgency: 'medium',
        },
        {
            label: 'TPS meluber ke jalan',
            title: 'Bak sampah / TPS penuh hingga meluber ke badan jalan',
            description:
                'Kapasitas tempat penampungan sampah sudah penuh sehingga sampah berserakan ke badan jalan dan berpotensi menyumbat drainase.',
            urgency: 'high',
        },
        {
            label: 'Pembuangan sampah liar',
            title: 'Pembuangan sampah liar di lahan kosong / bantaran saluran',
            description:
                'Terdapat tumpukan sampah liar yang dibuang sembarangan di area publik dan berisiko mencemari lingkungan sekitar.',
            urgency: 'medium',
        },
    ],
};

function getTemplatesForCategory(
    category?: ComplaintCategory,
): QuickProblemTemplate[] {
    if (!category) {
        return CATEGORY_QUICK_TEMPLATES.jalan;
    }
    const key = `${category.slug} ${category.name}`.toLowerCase();
    if (key.includes('drainase') || key.includes('banjir')) {
        return CATEGORY_QUICK_TEMPLATES.drainase;
    }
    if (key.includes('lampu') || key.includes('pju')) {
        return CATEGORY_QUICK_TEMPLATES.lampu;
    }
    if (key.includes('sampah') || key.includes('kebersihan')) {
        return CATEGORY_QUICK_TEMPLATES.sampah;
    }
    return CATEGORY_QUICK_TEMPLATES.jalan;
}

type QuickCategoryPreset = {
    key:
        | 'infrastruktur'
        | 'sampah'
        | 'lalu-lintas'
        | 'keamanan'
        | 'penerangan'
        | 'lainnya';
    label: string;
    icon: typeof Construction;
    bg: string;
    matchKeywords: string[];
    defaultTitle: string;
    defaultDescription: string;
    defaultUrgency: ComplaintUrgency;
};

const QUICK_CATEGORIES: QuickCategoryPreset[] = [
    {
        key: 'infrastruktur',
        label: 'Infrastruktur',
        icon: Construction,
        bg: 'bg-primary/10 text-primary',
        matchKeywords: ['jalan', 'jembatan', 'infrastruktur', 'drainase'],
        defaultTitle: 'Kerusakan jalan / infrastruktur umum di lokasi',
        defaultDescription:
            'Terdapat kerusakan infrastruktur (jalan berlubang / drainase tersumbat / trotoar rusak) yang mengganggu aktivitas dan membahayakan pengguna jalan.',
        defaultUrgency: 'high',
    },
    {
        key: 'sampah',
        label: 'Sampah',
        icon: Trash2,
        bg: 'bg-green-100 text-green-700',
        matchKeywords: ['sampah', 'kebersihan'],
        defaultTitle: 'Tumpukan sampah menumpuk belum terangkut',
        defaultDescription:
            'Sampah menumpuk di area sekitar jalan/TPS selama beberapa hari, menimbulkan bau tidak sedap dan mengganggu kebersihan lingkungan warga.',
        defaultUrgency: 'medium',
    },
    {
        key: 'lalu-lintas',
        label: 'Lalu Lintas',
        icon: AlertTriangle,
        bg: 'bg-amber-100 text-amber-700',
        matchKeywords: ['lalu lintas', 'jalan', 'jembatan'],
        defaultTitle: 'Gangguan lalu lintas / rambu jalan bermasalah',
        defaultDescription:
            'Terjadi kemacetan, rambu lalu lintas rusak/tertutup, atau hambatan di badan jalan yang mengganggu kelancaran serta keselamatan pengendara.',
        defaultUrgency: 'high',
    },
    {
        key: 'keamanan',
        label: 'Keamanan',
        icon: Shield,
        bg: 'bg-red-100 text-red-700',
        matchKeywords: ['keamanan', 'ketertiban', 'drainase', 'jalan'],
        defaultTitle: 'Gangguan keamanan dan ketertiban lingkungan',
        defaultDescription:
            'Terdapat potensi gangguan keamanan/ketertiban umum di sekitar lokasi yang memerlukan peninjauan dan penanganan cepat petugas terkait.',
        defaultUrgency: 'high',
    },
    {
        key: 'penerangan',
        label: 'Penerangan',
        icon: Lightbulb,
        bg: 'bg-sky-100 text-sky-700',
        matchKeywords: ['lampu', 'pju', 'penerangan'],
        defaultTitle: 'Lampu penerangan jalan umum (PJU) padam total',
        defaultDescription:
            'Lampu penerangan jalan umum di ruas jalan ini padam total pada malam hari sehingga kondisi jalan gelap dan rawan kecelakaan.',
        defaultUrgency: 'medium',
    },
    {
        key: 'lainnya',
        label: 'Lainnya',
        icon: LayoutGrid,
        bg: 'bg-surface-container text-foreground',
        matchKeywords: ['lainnya', 'umum'],
        defaultTitle: 'Laporan fasilitas pelayanan publik memerlukan perbaikan',
        defaultDescription:
            'Terdapat permasalahan fasilitas publik di sekitar lokasi kejadian yang membutuhkan perhatian dan tindak lanjut dari instansi terkait.',
        defaultUrgency: 'medium',
    },
];

const URGENCIES: ComplaintUrgency[] = ['low', 'medium', 'high', 'critical'];

const MAKASSAR_DISTRICTS = [
    { label: 'Kec. Panakkukang, Kel. Masale', lat: -5.1582, lng: 119.4472 },
    { label: 'Kec. Panakkukang, Kel. Pandang', lat: -5.1541, lng: 119.4422 },
    { label: 'Kec. Rappocini, Kel. Banta-Bantaeng', lat: -5.1647, lng: 119.4316 },
    { label: 'Kec. Rappocini, Kel. Gunung Sari', lat: -5.1745, lng: 119.4335 },
    { label: 'Kec. Tamalanrea, Kel. Tamalanrea Jaya', lat: -5.1342, lng: 119.4875 },
    { label: 'Kec. Tamalanrea, Kel. Buntusu', lat: -5.1298, lng: 119.5032 },
    { label: 'Kec. Biringkanaya, Kel. Daya', lat: -5.1112, lng: 119.5125 },
    { label: 'Kec. Biringkanaya, Kel. Sudiang', lat: -5.0868, lng: 119.5284 },
    { label: 'Kec. Manggala, Kel. Antang', lat: -5.1642, lng: 119.4841 },
    { label: 'Kec. Tamalate, Kel. Mannuruki', lat: -5.1764, lng: 119.4184 },
    { label: 'Kec. Tamalate, Kel. Tanjung Merdeka', lat: -5.1752, lng: 119.3924 },
    { label: 'Kec. Ujung Pandang, Kel. Losari', lat: -5.1436, lng: 119.4076 },
    { label: 'Kec. Makassar, Kel. Maricaya', lat: -5.1489, lng: 119.4215 },
    { label: 'Kec. Mamajang, Kel. Labuang Baji', lat: -5.1598, lng: 119.4142 },
    { label: 'Kec. Mariso, Kel. Mattoangin', lat: -5.1618, lng: 119.4058 },
    { label: 'Kec. Tallo, Kel. Kaluku Bodoa', lat: -5.1185, lng: 119.4368 },
    { label: 'Kec. Wajo, Kel. Pattunuang', lat: -5.1295, lng: 119.4098 },
    { label: 'Kec. Bontoala, Kel. Tompo Balang', lat: -5.1348, lng: 119.4265 },
    { label: 'Kec. Ujung Tanah, Kel. Camba Berua', lat: -5.1114, lng: 119.4182 },
];

const MAKASSAR_PLACES = [
    {
        display_name: 'Jl. A.P. Pettarani, Kec. Rappocini, Kota Makassar',
        district: 'Kec. Rappocini, Kel. Banta-Bantaeng',
        lat: -5.1565,
        lon: 119.4368,
    },
    {
        display_name: 'Jl. Boulevard Raya, Kec. Panakkukang, Kota Makassar',
        district: 'Kec. Panakkukang, Kel. Masale',
        lat: -5.1582,
        lon: 119.4472,
    },
    {
        display_name: 'Jl. Perintis Kemerdekaan KM 10, Kec. Tamalanrea, Kota Makassar',
        district: 'Kec. Tamalanrea, Kel. Tamalanrea Jaya',
        lat: -5.1342,
        lon: 119.4875,
    },
    {
        display_name: 'Jl. Jend. Sudirman, Kec. Ujung Pandang, Kota Makassar',
        district: 'Kec. Ujung Pandang, Kel. Sawerigading',
        lat: -5.1408,
        lon: 119.4152,
    },
    {
        display_name: 'Jl. Penghibur (Anjungan Pantai Losari), Kec. Ujung Pandang, Kota Makassar',
        district: 'Kec. Ujung Pandang, Kel. Losari',
        lat: -5.1436,
        lon: 119.4076,
    },
    {
        display_name: 'Jl. Sultan Alauddin, Kec. Tamalate, Kota Makassar',
        district: 'Kec. Tamalate, Kel. Mannuruki',
        lat: -5.1764,
        lon: 119.4285,
    },
    {
        display_name: 'Jl. Urip Sumoharjo (Flyover / Kantor Gubernur), Kec. Panakkukang, Kota Makassar',
        district: 'Kec. Panakkukang, Kel. Panaikang',
        lat: -5.1402,
        lon: 119.4426,
    },
    {
        display_name: 'Jl. Ahmad Yani (Lapangan Karebosi), Kec. Wajo, Kota Makassar',
        district: 'Kec. Wajo, Kel. Pattunuang',
        lat: -5.1347,
        lon: 119.4136,
    },
    {
        display_name: 'Jl. Metro Tanjung Bunga (Trans Studio Mall), Kec. Tamalate, Kota Makassar',
        district: 'Kec. Tamalate, Kel. Maccini Sombala',
        lat: -5.1679,
        lon: 119.3961,
    },
    {
        display_name: 'Jl. Hertasning Baru (Aroepala), Kec. Rappocini, Kota Makassar',
        district: 'Kec. Rappocini, Kel. Kassi-Kassi',
        lat: -5.1712,
        lon: 119.4485,
    },
    {
        display_name: 'Jl. Pengayoman (Mall Panakkukang), Kec. Panakkukang, Kota Makassar',
        district: 'Kec. Panakkukang, Kel. Masale',
        lat: -5.1574,
        lon: 119.4451,
    },
    {
        display_name: 'Jl. Veteran Selatan, Kec. Mamajang, Kota Makassar',
        district: 'Kec. Mamajang, Kel. Maricaya Selatan',
        lat: -5.1561,
        lon: 119.4214,
    },
    {
        display_name: 'Pasar Terong / Jl. Masjid Raya, Kec. Bontoala, Kota Makassar',
        district: 'Kec. Bontoala, Kel. Tompo Balang',
        lat: -5.1355,
        lon: 119.4252,
    },
    {
        display_name: 'Terminal Regional Daya, Kec. Biringkanaya, Kota Makassar',
        district: 'Kec. Biringkanaya, Kel. Daya',
        lat: -5.1112,
        lon: 119.5125,
    },
    {
        display_name: 'Kampus UNHAS Tamalanrea, Kec. Tamalanrea, Kota Makassar',
        district: 'Kec. Tamalanrea, Kel. Tamalanrea Indah',
        lat: -5.1318,
        lon: 119.4882,
    },
    {
        display_name: 'Masjid Al-Markaz Al-Islami, Kec. Bontoala, Kota Makassar',
        district: 'Kec. Bontoala, Kel. Timungan Lompoa',
        lat: -5.1286,
        lon: 119.4234,
    },
];

const MAKASSAR_PRESETS = [
    {
        label: 'Panakkukang / Boulevard',
        district: 'Kec. Panakkukang, Kel. Masale',
        address: 'Jl. Boulevard, Panakkukang, Kota Makassar',
        lat: -5.1582,
        lng: 119.4472,
    },
    {
        label: 'Jl. A. P. Pettarani',
        district: 'Kec. Panakkukang',
        address: 'Jl. A. P. Pettarani, Kota Makassar',
        lat: -5.1476,
        lng: 119.4327,
    },
    {
        label: 'Tamalanrea / Perintis',
        district: 'Kec. Tamalanrea',
        address: 'Jl. Perintis Kemerdekaan, Tamalanrea, Kota Makassar',
        lat: -5.1342,
        lng: 119.4882,
    },
    {
        label: 'Pantai Losari / Penghibur',
        district: 'Kec. Ujung Pandang',
        address: 'Jl. Penghibur, Anjungan Pantai Losari, Kota Makassar',
        lat: -5.1436,
        lng: 119.4071,
    },
    {
        label: 'Rappocini / Hertasning',
        district: 'Kec. Rappocini',
        address: 'Jl. Hertasning, Rappocini, Kota Makassar',
        lat: -5.1632,
        lng: 119.4491,
    },
];

export default function CreateComplaintPage() {
    const { user } = useAuth();
    const [searchParams] = useSearchParams();
    const quickParam = searchParams.get('quick');
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [categories, setCategories] =
        useState<ComplaintCategory[]>(FALLBACK_CATEGORIES);
    const [categoryId, setCategoryId] = useState<number>(1);
    const [selectedQuickKey, setSelectedQuickKey] = useState<string>(
        quickParam ?? 'infrastruktur',
    );
    const [urgency, setUrgency] = useState<ComplaintUrgency>('high');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [files, setFiles] = useState<File[]>([]);

    const [district, setDistrict] = useState('');
    const [address, setAddress] = useState('');
    const [coords, setCoords] = useState<{ lat: number; lng: number }>({
        lat: -5.1476,
        lng: 119.4327,
    });
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
    const [locating, setLocating] = useState(false);
    const [locationSearch, setLocationSearch] = useState('');
    const [searchingLocation, setSearchingLocation] = useState(false);
    const [locationResults, setLocationResults] = useState<
        Array<{ display_name: string; lat: string; lon: string }>
    >([]);

    const [isAnonymous, setIsAnonymous] = useState(true);
    const [notifyWa, setNotifyWa] = useState(true);
    const [notifyEmail, setNotifyEmail] = useState(false);
    const [stepError, setStepError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [submittedResult, setSubmittedResult] = useState<{
        ticketNumber: string;
        trackingCode: string | null;
    } | null>(null);

    useEffect(() => {
        if (user?.role === 'citizen') {
            const savedPref = localStorage.getItem(
                `laporin:citizen-default-anonymous:${user.id}`,
            );
            setIsAnonymous(savedPref === 'true');
        } else {
            setIsAnonymous(true);
        }
    }, [user]);

    const applyQuickCategory = (
        preset: QuickCategoryPreset,
        availableCategories: ComplaintCategory[],
        autoFillDetails = true,
    ) => {
        setSelectedQuickKey(preset.key);
        const matchedCat =
            availableCategories.find((c) => {
                const text = `${c.slug} ${c.name}`.toLowerCase();
                return preset.matchKeywords.some((kw) => text.includes(kw));
            }) ?? availableCategories[0];
        if (matchedCat) {
            setCategoryId(matchedCat.id);
        }
        if (autoFillDetails) {
            setTitle(preset.defaultTitle);
            setDescription(preset.defaultDescription);
            setUrgency(preset.defaultUrgency);
        }
    };

    useEffect(() => {
        void fetchCategories()
            .then((items) => {
                if (items.length > 0) {
                    setCategories(items);
                    const initialPreset = QUICK_CATEGORIES.find(
                        (q) => q.key === quickParam,
                    );
                    if (initialPreset) {
                        applyQuickCategory(initialPreset, items, true);
                    } else {
                        setCategoryId(items[0].id);
                    }
                }
            })
            .catch(() => {
                const initialPreset = QUICK_CATEGORIES.find(
                    (q) => q.key === quickParam,
                );
                if (initialPreset) {
                    applyQuickCategory(
                        initialPreset,
                        FALLBACK_CATEGORIES,
                        true,
                    );
                }
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!quickParam) {
            return;
        }
        const preset = QUICK_CATEGORIES.find((q) => q.key === quickParam);
        if (preset) {
            applyQuickCategory(preset, categories, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quickParam]);

    const selectedCategory =
        categories.find((c) => c.id === categoryId) ?? categories[0];

    function handleNextFromStep1() {
        if (!title.trim() || description.trim().length < 20) {
            setStepError(
                'Judul laporan wajib diisi dan deskripsi minimal 20 karakter agar petugas memahami kondisi lapangan.',
            );
            return;
        }
        setStepError(null);
        setStep(2);
    }

    function handleNextFromStep2() {
        if (!address.trim()) {
            setStepError('Alamat atau patokan lokasi kejadian wajib diisi.');
            return;
        }
        setStepError(null);
        setStep(3);
    }

    async function reverseGeocode(lat: number, lng: number) {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=id`,
            );
            if (!res.ok) {
                return;
            }
            const data = (await res.json()) as {
                display_name?: string;
                address?: {
                    road?: string;
                    suburb?: string;
                    city_district?: string;
                    village?: string;
                };
            };
            const road = data.address?.road;
            const area =
                data.address?.city_district ??
                data.address?.suburb ??
                data.address?.village;
            if (road) {
                setAddress(road);
            } else if (data.display_name) {
                setAddress(data.display_name.split(',').slice(0, 2).join(', '));
            }
            if (area) {
                setDistrict(area);
            }
        } catch {
            // Keep coordinates even if reverse geocoding fails
        }
    }

    const [showDistrictSuggestions, setShowDistrictSuggestions] =
        useState(false);
    const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);

    useEffect(() => {
        const q = locationSearch.trim();
        if (q.length < 2) {
            setLocationResults([]);
            return;
        }
        const lower = q.toLowerCase();
        const localMatches = MAKASSAR_PLACES.filter(
            (p) =>
                p.display_name.toLowerCase().includes(lower) ||
                p.district.toLowerCase().includes(lower),
        ).map((p) => ({
            display_name: p.display_name,
            lat: String(p.lat),
            lon: String(p.lon),
        }));
        setLocationResults(localMatches);

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(`${q}, Makassar, Indonesia`)}&limit=4&accept-language=id`,
                    { signal: controller.signal },
                );
                if (!res.ok) {
                    return;
                }
                const remote = (await res.json()) as Array<{
                    display_name: string;
                    lat: string;
                    lon: string;
                }>;
                const combined = [...localMatches];
                for (const item of remote) {
                    if (
                        !combined.some(
                            (c) =>
                                c.display_name.toLowerCase() ===
                                item.display_name.toLowerCase(),
                        )
                    ) {
                        combined.push(item);
                    }
                }
                setLocationResults(combined.slice(0, 6));
            } catch {
                // Keep local matches if offline or aborted
            }
        }, 350);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [locationSearch]);

    async function handleSearchLocation() {
        const q = locationSearch.trim();
        if (!q) {
            return;
        }
        setSearchingLocation(true);
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(`${q}, Makassar, Indonesia`)}&limit=4&accept-language=id`,
            );
            if (!res.ok) {
                throw new Error('Search failed');
            }
            const results = (await res.json()) as Array<{
                display_name: string;
                lat: string;
                lon: string;
            }>;
            setLocationResults(results);
            if (results.length === 0) {
                toast.info(
                    'Lokasi tidak ditemukan. Coba pilih area populer di bawah atau isi manual.',
                );
            }
        } catch {
            toast.error(
                'Pencarian alamat gagal. Gunakan pilihan area cepat atau isi manual.',
            );
        } finally {
            setSearchingLocation(false);
        }
    }

    function applyLocationResult(
        lat: number,
        lng: number,
        accuracy: number | null,
    ) {
        const roundedLat = Number(lat.toFixed(6));
        const roundedLng = Number(lng.toFixed(6));
        setCoords({ lat: roundedLat, lng: roundedLng });
        setGpsAccuracy(accuracy !== null ? Math.round(accuracy) : null);
        void reverseGeocode(roundedLat, roundedLng);
    }

    function handleUseCurrentLocation() {
        if (!('geolocation' in navigator)) {
            toast.error('Perangkat/browser tidak mendukung geolokasi.');
            return;
        }
        if (!window.isSecureContext) {
            toast.error(
                'GPS browser hanya aktif di HTTPS atau localhost. Gunakan pencarian alamat atau pilihan area cepat di bawah.',
            );
            return;
        }

        setLocating(true);
        let bestPosition: GeolocationPosition | null = null;
        let finished = false;

        const finishWithPosition = (pos: GeolocationPosition, highAcc: boolean) => {
            if (finished) {
                return;
            }
            finished = true;
            navigator.geolocation.clearWatch(watchId);
            clearTimeout(timer);
            setLocating(false);

            const acc = Math.round(pos.coords.accuracy);
            applyLocationResult(pos.coords.latitude, pos.coords.longitude, acc);

            if (acc <= 35) {
                toast.success(
                    `Lokasi GPS terkunci presisi (±${acc} m).`,
                );
            } else if (highAcc) {
                toast.info(
                    `Koordinat didapat (akurasi ±${acc} m). Geser pin di peta jika perlu lebih tepat.`,
                );
            } else {
                toast.info(
                    `Menggunakan perkiraan lokasi jaringan (±${acc} m). Geser pin di peta untuk presisi.`,
                );
            }
        };

        const fallbackLowAccuracy = (errCode?: number) => {
            navigator.geolocation.getCurrentPosition(
                (pos) => finishWithPosition(pos, false),
                (err) => {
                    if (finished) {
                        return;
                    }
                    finished = true;
                    setLocating(false);
                    const code = errCode ?? err.code;
                    if (code === 1) {
                        toast.error(
                            'Izin lokasi ditolak browser. Aktifkan izin lokasi atau geser pin di peta.',
                        );
                    } else if (code === 2) {
                        toast.error(
                            'Layanan lokasi perangkat tidak tersedia. Pilih titik langsung di peta.',
                        );
                    } else {
                        toast.error(
                            'Waktu pencarian GPS habis. Pilih titik langsung di peta atau cari alamat.',
                        );
                    }
                },
                { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 },
            );
        };

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                if (
                    !bestPosition ||
                    pos.coords.accuracy < bestPosition.coords.accuracy
                ) {
                    bestPosition = pos;
                }

                // Lock immediately once we achieve <= 25m accuracy
                if (pos.coords.accuracy <= 25) {
                    finishWithPosition(pos, true);
                }
            },
            (err) => {
                if (finished) {
                    return;
                }
                navigator.geolocation.clearWatch(watchId);
                clearTimeout(timer);

                if (bestPosition) {
                    finishWithPosition(bestPosition, true);
                    return;
                }

                if (err.code === 1) {
                    finished = true;
                    setLocating(false);
                    toast.error(
                        'Izin lokasi ditolak browser. Aktifkan izin lokasi atau geser pin di peta.',
                    );
                    return;
                }

                fallbackLowAccuracy(err.code);
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
        );

        const timer = setTimeout(() => {
            if (finished) {
                return;
            }
            navigator.geolocation.clearWatch(watchId);
            if (bestPosition) {
                finishWithPosition(bestPosition, true);
            } else {
                fallbackLowAccuracy();
            }
        }, 12000);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        setStepError(null);

        try {
            const fullAddress = district.trim()
                ? `${address.trim()}, ${district.trim()}`
                : address.trim();

            const payload = {
                category_id: categoryId,
                title: title.trim(),
                description: description.trim(),
                urgency,
                latitude: coords.lat,
                longitude: coords.lng,
                address_text: fullAddress,
            };

            const res =
                user && user.role === 'citizen' && !isAnonymous
                    ? await createAuthenticatedComplaint({
                          ...payload,
                          is_anonymous: false,
                      })
                    : await createAnonymousComplaint(payload);

            setSubmittedResult({
                ticketNumber: res.data.ticket_number,
                trackingCode: res.meta.tracking_code,
            });
            toast.success('Laporan berhasil dikirim!');
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const msg =
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal mengirim laporan ke server.';
                setStepError(msg);
                toast.error(msg);
            } else {
                setStepError('Terjadi kesalahan saat mengirim laporan.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    function handleCopy(text: string, label: string) {
        void navigator.clipboard.writeText(text);
        toast.success(`${label} disalin ke clipboard.`);
    }

    if (submittedResult) {
        return (
            <PublicLayout>
                <div className="mx-auto max-w-xl px-4 py-12">
                    <Card className="border-border bg-card shadow-sm">
                        <CardContent className="space-y-6 p-6 text-center sm:p-8">
                            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-100 text-brand-accent">
                                <CheckCircle2
                                    className="size-8"
                                    aria-hidden="true"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <h1 className="font-display text-2xl font-bold text-foreground">
                                    Laporan Berhasil Dikirim
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Simpan nomor tiket di bawah ini untuk
                                    memantau progres tindak lanjut.
                                </p>
                            </div>

                            <div className="space-y-3 rounded-xl border border-border bg-surface-dim p-4 text-left">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Nomor Tiket
                                        </p>
                                        <p className="font-mono text-lg font-bold text-primary">
                                            {submittedResult.ticketNumber}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            handleCopy(
                                                submittedResult.ticketNumber,
                                                'Nomor tiket',
                                            )
                                        }
                                        className="gap-1.5"
                                    >
                                        <Copy
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                        <span>Salin</span>
                                    </Button>
                                </div>

                                {submittedResult.trackingCode && (
                                    <div className="border-t border-border pt-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Kode Pelacakan Anonim
                                                </p>
                                                <p className="font-mono text-base font-bold text-secondary">
                                                    {
                                                        submittedResult.trackingCode
                                                    }
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    handleCopy(
                                                        submittedResult.trackingCode!,
                                                        'Kode pelacakan',
                                                    )
                                                }
                                                className="gap-1.5"
                                            >
                                                <Copy
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                                <span>Salin</span>
                                            </Button>
                                        </div>
                                        <p className="mt-2 text-xs text-amber-800">
                                            Penting: Kode pelacakan anonim hanya
                                            ditampilkan satu kali dan tidak
                                            dapat dipulihkan jika hilang.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                                <Button
                                    asChild
                                    className="min-h-[44px] bg-primary text-primary-foreground hover:bg-primary-hover"
                                >
                                    <Link
                                        to={`/lacak?q=${encodeURIComponent(submittedResult.ticketNumber)}`}
                                    >
                                        Lacak Laporan Sekarang
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="min-h-[44px]"
                                >
                                    <Link to="/">Kembali ke Beranda</Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </PublicLayout>
        );
    }

    return (
        <PublicLayout>
            <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
                {/* Header */}
                <div className="mb-6 space-y-2">
                    <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                        Buat Laporan Baru
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Sampaikan keluhan atau aspirasi Anda dalam 3 langkah
                        singkat.
                    </p>
                </div>

                {/* 3-Step Tabs */}
                <div
                    role="tablist"
                    aria-label="Langkah Pembuatan Laporan"
                    className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-3"
                >
                    {[
                        { num: 1 as const, label: 'Detail Masalah' },
                        { num: 2 as const, label: 'Lokasi Kejadian' },
                        { num: 3 as const, label: 'Privasi & Kirim' },
                    ].map((item) => {
                        const active = step === item.num;

                        return (
                            <button
                                key={item.num}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setStep(item.num)}
                                className={cn(
                                    'flex min-h-[56px] items-center gap-3.5 rounded-xl border p-3.5 text-left transition-all',
                                    active
                                        ? 'border-primary bg-primary/5 shadow-sm'
                                        : 'border-border bg-card hover:bg-surface-dim',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold',
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-surface-container text-muted-foreground',
                                    )}
                                >
                                    {item.num}
                                </span>
                                <div>
                                    <span className="block text-[11px] font-medium text-muted-foreground">
                                        Langkah {item.num}
                                    </span>
                                    <span className="font-display text-sm font-semibold text-foreground">
                                        {item.label}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {stepError && (
                    <div
                        role="alert"
                        className="mb-6 flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-red-50 px-4 py-3 text-sm font-medium text-destructive"
                    >
                        <AlertCircle
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{stepError}</span>
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
                >
                    <div className="lg:col-span-8">
                        {/* STEP 1 */}
                        {step === 1 && (
                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="space-y-6 p-6 md:p-8">
                                    <div className="flex items-center justify-between border-b border-border pb-4">
                                        <div>
                                            <h2 className="font-display text-xl font-bold text-foreground">
                                                1. Detail Masalah
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                Pilih kategori, tingkat urgensi,
                                                dan jelaskan kondisi di
                                                lapangan.
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-semibold text-primary">
                                            Wajib Diisi
                                        </span>
                                    </div>

                                    {/* Kategori */}
                                    <div className="space-y-2.5">
                                        <Label>
                                            Pilih Kategori Masalah{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </Label>
                                        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                                            {QUICK_CATEGORIES.map((preset) => {
                                                const Icon = preset.icon;
                                                const selected =
                                                    selectedQuickKey ===
                                                    preset.key;

                                                return (
                                                    <button
                                                        key={preset.key}
                                                        type="button"
                                                        onClick={() => {
                                                            applyQuickCategory(
                                                                preset,
                                                                categories,
                                                                true,
                                                            );
                                                        }}
                                                        className={cn(
                                                            'flex flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition-all',
                                                            selected
                                                                ? 'border-2 border-primary bg-primary/5 shadow-xs'
                                                                : 'border-border bg-card hover:bg-surface-dim',
                                                        )}
                                                    >
                                                        <span
                                                            className={cn(
                                                                'flex size-10 items-center justify-center rounded-full',
                                                                preset.bg,
                                                            )}
                                                        >
                                                            <Icon
                                                                className="size-5"
                                                                aria-hidden="true"
                                                            />
                                                        </span>
                                                        <span className="text-[11px] font-semibold text-foreground">
                                                            {preset.label}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Urgensi */}
                                    <div className="space-y-2.5">
                                        <Label>
                                            Tingkat Urgensi{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </Label>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            {URGENCIES.map((level) => {
                                                const selected =
                                                    urgency === level;

                                                return (
                                                    <button
                                                        key={level}
                                                        type="button"
                                                        onClick={() =>
                                                            setUrgency(level)
                                                        }
                                                        className={cn(
                                                            'flex min-h-[52px] flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all',
                                                            selected
                                                                ? 'border-2 border-primary bg-primary/5'
                                                                : 'border-border bg-card hover:bg-surface-dim',
                                                        )}
                                                    >
                                                        <ComplaintBadge
                                                            type="urgency"
                                                            value={level}
                                                        />
                                                        <span className="text-xs text-muted-foreground">
                                                            {
                                                                COMPLAINT_URGENCY_META[
                                                                    level
                                                                ].description
                                                            }
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Pilih Cepat Detail Masalah sesuai Kategori */}
                                    <div className="space-y-2">
                                        <Label>
                                            Pilih Cepat Detail Masalah (
                                            {selectedCategory?.name ??
                                                'Kategori'}
                                            )
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {getTemplatesForCategory(
                                                selectedCategory,
                                            ).map((tpl) => (
                                                <button
                                                    key={tpl.label}
                                                    type="button"
                                                    onClick={() => {
                                                        setTitle(tpl.title);
                                                        setDescription(
                                                            tpl.description,
                                                        );
                                                        setUrgency(tpl.urgency);
                                                        toast.success(
                                                            `Detail "${tpl.label}" diterapkan.`,
                                                        );
                                                    }}
                                                    className={cn(
                                                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                                                        title === tpl.title
                                                            ? 'border-primary bg-primary/10 text-primary'
                                                            : 'border-border bg-surface-dim text-foreground hover:border-primary hover:bg-primary/5 hover:text-primary',
                                                    )}
                                                >
                                                    + {tpl.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Judul & Deskripsi */}
                                    <div className="space-y-4">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="judul-laporan">
                                                Judul Laporan{' '}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <Input
                                                id="judul-laporan"
                                                value={title}
                                                onChange={(e) =>
                                                    setTitle(e.target.value)
                                                }
                                                placeholder="Contoh: Lampu jalan mati total di sepanjang Jl. Pettarani"
                                                className="min-h-[44px]"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="deskripsi-laporan">
                                                Deskripsi Singkat{' '}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </Label>
                                            <textarea
                                                id="deskripsi-laporan"
                                                rows={4}
                                                value={description}
                                                onChange={(e) =>
                                                    setDescription(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Jelaskan kondisi masalah, sejak kapan terjadi, dan dampaknya bagi warga sekitar..."
                                                className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                Minimal 20 karakter agar tim
                                                teknis mudah memahami kondisi
                                                lapangan.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Upload */}
                                    <div className="space-y-2">
                                        <Label>Unggah Foto Bukti Awal</Label>
                                        <UploadField
                                            files={files}
                                            onChange={setFiles}
                                        />
                                    </div>

                                    <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-4 sm:flex-row">
                                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Save
                                                className="size-4 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Periksa kembali detail masalah
                                            </span>
                                        </span>
                                        <Button
                                            type="button"
                                            onClick={handleNextFromStep1}
                                            className="min-h-[44px] w-full gap-2 bg-[#FEA619] px-6 font-semibold text-[#2A1700] hover:bg-[#F59E0B] sm:w-auto"
                                        >
                                            <span>Lanjut ke Lokasi</span>
                                            <ArrowRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* STEP 2 */}
                        {step === 2 && (
                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="space-y-6 p-6 md:p-8">
                                    <div className="border-b border-border pb-4">
                                        <h2 className="font-display text-xl font-bold text-foreground">
                                            2. Lokasi Kejadian
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            Tentukan titik lokasi di Kota
                                            Makassar agar petugas cepat menuju
                                            sasaran.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="cari-lokasi">
                                            Cari Alamat / Jalan di Makassar
                                        </Label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-1">
                                                <Search
                                                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                                    aria-hidden="true"
                                                />
                                                <Input
                                                    id="cari-lokasi"
                                                    value={locationSearch}
                                                    onChange={(e) =>
                                                        setLocationSearch(
                                                            e.target.value,
                                                        )
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            void handleSearchLocation();
                                                        }
                                                    }}
                                                    placeholder="Ketik nama jalan/lokasi (mis. Pettarani, Losari)..."
                                                    className="min-h-[44px] pl-9"
                                                />
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={searchingLocation}
                                                onClick={() =>
                                                    void handleSearchLocation()
                                                }
                                                className="min-h-[44px]"
                                            >
                                                {searchingLocation
                                                    ? 'Mencari...'
                                                    : 'Cari'}
                                            </Button>
                                        </div>

                                        {locationResults.length > 0 && (
                                            <div className="divide-y divide-border rounded-lg border border-border bg-surface-dim">
                                                {locationResults.map((res) => (
                                                    <button
                                                        key={`${res.lat}-${res.lon}`}
                                                        type="button"
                                                        onClick={() => {
                                                            const lat = Number(
                                                                Number(
                                                                    res.lat,
                                                                ).toFixed(6),
                                                            );
                                                            const lng = Number(
                                                                Number(
                                                                    res.lon,
                                                                ).toFixed(6),
                                                            );
                                                            setCoords({
                                                                lat,
                                                                lng,
                                                            });
                                                            setAddress(
                                                                res.display_name
                                                                    .split(',')
                                                                    .slice(0, 2)
                                                                    .join(', '),
                                                            );
                                                            setLocationResults(
                                                                [],
                                                            );
                                                            void reverseGeocode(
                                                                lat,
                                                                lng,
                                                            );
                                                        }}
                                                        className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-surface-container"
                                                    >
                                                        <MapPin
                                                            className="mt-0.5 size-3.5 shrink-0 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="line-clamp-2 text-foreground">
                                                            {res.display_name}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label>
                                            Pilih Cepat Area Populer Makassar
                                        </Label>
                                        <div className="flex flex-wrap gap-2">
                                            {MAKASSAR_PRESETS.map((preset) => (
                                                <button
                                                    key={preset.label}
                                                    type="button"
                                                    onClick={() => {
                                                        setCoords({
                                                            lat: preset.lat,
                                                            lng: preset.lng,
                                                        });
                                                        setDistrict(
                                                            preset.district,
                                                        );
                                                        setAddress(
                                                            preset.address,
                                                        );
                                                        toast.success(
                                                            `Lokasi diset ke ${preset.label}.`,
                                                        );
                                                    }}
                                                    className="rounded-full border border-border bg-surface-dim px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
                                                >
                                                    {preset.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="relative space-y-1.5">
                                        <Label htmlFor="kecamatan">
                                            Kecamatan / Kelurahan
                                        </Label>
                                        <Input
                                            id="kecamatan"
                                            value={district}
                                            onFocus={() =>
                                                setShowDistrictSuggestions(true)
                                            }
                                            onBlur={() =>
                                                window.setTimeout(
                                                    () =>
                                                        setShowDistrictSuggestions(
                                                            false,
                                                        ),
                                                    150,
                                                )
                                            }
                                            onChange={(e) => {
                                                setDistrict(e.target.value);
                                                setShowDistrictSuggestions(
                                                    true,
                                                );
                                            }}
                                            placeholder="Ketik nama kecamatan/kelurahan (mis. Panakkukang)..."
                                            className="min-h-[44px]"
                                        />
                                        {showDistrictSuggestions &&
                                            district.trim().length >= 1 && (
                                                <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-card shadow-md">
                                                    {MAKASSAR_DISTRICTS.filter(
                                                        (d) =>
                                                            d.label
                                                                .toLowerCase()
                                                                .includes(
                                                                    district
                                                                        .trim()
                                                                        .toLowerCase(),
                                                                ),
                                                    )
                                                        .slice(0, 6)
                                                        .map((d) => (
                                                            <button
                                                                key={d.label}
                                                                type="button"
                                                                onMouseDown={(
                                                                    e,
                                                                ) =>
                                                                    e.preventDefault()
                                                                }
                                                                onClick={() => {
                                                                    setDistrict(
                                                                        d.label,
                                                                    );
                                                                    setCoords({
                                                                        lat: d.lat,
                                                                        lng: d.lng,
                                                                    });
                                                                    setShowDistrictSuggestions(
                                                                        false,
                                                                    );
                                                                }}
                                                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-foreground hover:bg-surface-dim"
                                                            >
                                                                <MapPin className="size-3.5 shrink-0 text-primary" />
                                                                <span>
                                                                    {d.label}
                                                                </span>
                                                            </button>
                                                        ))}
                                                </div>
                                            )}
                                    </div>

                                    <div className="relative space-y-1.5">
                                        <Label htmlFor="alamat-lengkap">
                                            Alamat / Patokan Lokasi{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </Label>
                                        <Input
                                            id="alamat-lengkap"
                                            value={address}
                                            onFocus={() =>
                                                setShowAddressSuggestions(true)
                                            }
                                            onBlur={() =>
                                                window.setTimeout(
                                                    () =>
                                                        setShowAddressSuggestions(
                                                            false,
                                                        ),
                                                    150,
                                                )
                                            }
                                            onChange={(e) => {
                                                setAddress(e.target.value);
                                                setShowAddressSuggestions(true);
                                            }}
                                            placeholder="Ketik jalan atau patokan (mis. Pettarani, Losari, Boulevard)..."
                                            className="min-h-[44px]"
                                        />
                                        {showAddressSuggestions &&
                                            address.trim().length >= 2 && (
                                                <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-card shadow-md">
                                                    {MAKASSAR_PLACES.filter(
                                                        (p) =>
                                                            p.display_name
                                                                .toLowerCase()
                                                                .includes(
                                                                    address
                                                                        .trim()
                                                                        .toLowerCase(),
                                                                ),
                                                    )
                                                        .slice(0, 5)
                                                        .map((p) => (
                                                            <button
                                                                key={
                                                                    p.display_name
                                                                }
                                                                type="button"
                                                                onMouseDown={(
                                                                    e,
                                                                ) =>
                                                                    e.preventDefault()
                                                                }
                                                                onClick={() => {
                                                                    setAddress(
                                                                        p.display_name
                                                                            .split(
                                                                                ',',
                                                                            )
                                                                            .slice(
                                                                                0,
                                                                                2,
                                                                            )
                                                                            .join(
                                                                                ', ',
                                                                            ),
                                                                    );
                                                                    setDistrict(
                                                                        p.district,
                                                                    );
                                                                    setCoords({
                                                                        lat: p.lat,
                                                                        lng: Number(
                                                                            p.lon,
                                                                        ),
                                                                    });
                                                                    setShowAddressSuggestions(
                                                                        false,
                                                                    );
                                                                }}
                                                                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs text-foreground hover:bg-surface-dim"
                                                            >
                                                                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                                                <span>
                                                                    {
                                                                        p.display_name
                                                                    }
                                                                </span>
                                                            </button>
                                                        ))}
                                                </div>
                                            )}
                                    </div>

                                    <div className="overflow-hidden rounded-xl border border-border">
                                        <LeafletMap
                                            mode="picker"
                                            lat={coords.lat}
                                            lng={coords.lng}
                                            accuracyMeters={gpsAccuracy}
                                            onPick={(lat, lng) => {
                                                setCoords({ lat, lng });
                                                setGpsAccuracy(null);
                                                void reverseGeocode(lat, lng);
                                            }}
                                            className="h-72"
                                        />
                                        <div className="flex flex-col items-start justify-between gap-3 border-t border-border bg-card p-3 sm:flex-row sm:items-center">
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-foreground">
                                                <MapPin
                                                    className="size-4 shrink-0 text-primary"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    Koordinat: ({coords.lat},{' '}
                                                    {coords.lng})
                                                </span>
                                                {gpsAccuracy !== null && (
                                                    <span
                                                        className={cn(
                                                            'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                                                            gpsAccuracy <= 35
                                                                ? 'bg-green-100 text-green-800'
                                                                : 'bg-amber-100 text-amber-800',
                                                        )}
                                                    >
                                                        Akurasi ±{gpsAccuracy} m
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <a
                                                    href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-surface-dim px-3 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
                                                >
                                                    <ExternalLink
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        Buka di Google Maps
                                                    </span>
                                                </a>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={locating}
                                                    onClick={
                                                        handleUseCurrentLocation
                                                    }
                                                    className="gap-1.5 text-primary"
                                                >
                                                    <LocateFixed
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        {locating
                                                            ? 'Mengambil GPS...'
                                                            : 'Gunakan GPS Perangkat'}
                                                    </span>
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setStep(1)}
                                            className="min-h-[44px] gap-2"
                                        >
                                            <ArrowLeft
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Kembali</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={handleNextFromStep2}
                                            className="min-h-[44px] gap-2 bg-[#FEA619] px-6 font-semibold text-[#2A1700] hover:bg-[#F59E0B]"
                                        >
                                            <span>
                                                Lanjut ke Privasi &amp; Kirim
                                            </span>
                                            <ArrowRight
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* STEP 3 */}
                        {step === 3 && (
                            <Card className="border-border bg-card shadow-sm">
                                <CardContent className="space-y-6 p-6 md:p-8">
                                    <div className="border-b border-border pb-4">
                                        <h2 className="font-display text-xl font-bold text-foreground">
                                            3. Privasi &amp; Kirim
                                        </h2>
                                        <p className="text-sm text-muted-foreground">
                                            Atur privasi identitas Anda dan
                                            pilih kanal notifikasi tindak
                                            lanjut.
                                        </p>
                                    </div>

                                    {/* Anonymous Toggle / Citizen Identity Choice */}
                                    {user && user.role === 'citizen' ? (
                                        <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-5">
                                            <div>
                                                <h3 className="font-display text-base font-semibold text-foreground">
                                                    Pengaturan Identitas Pelapor
                                                </h3>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Anda masuk sebagai{' '}
                                                    <span className="font-semibold text-foreground">
                                                        {user.name}
                                                    </span>
                                                    . Pilih apakah nama Anda
                                                    ditampilkan atau dirahasiakan
                                                    pada laporan ini.
                                                </p>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setIsAnonymous(false)
                                                    }
                                                    className={cn(
                                                        'flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all',
                                                        !isAnonymous
                                                            ? 'border-2 border-primary bg-background shadow-xs'
                                                            : 'border-border bg-background/60 hover:bg-background',
                                                    )}
                                                >
                                                    <span className="text-xs font-bold text-primary">
                                                        Tampilkan Nama Saya
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Nama &quot;{user.name}
                                                        &quot; tampil pada
                                                        detail laporan.
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setIsAnonymous(true)
                                                    }
                                                    className={cn(
                                                        'flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-all',
                                                        isAnonymous
                                                            ? 'border-2 border-primary bg-background shadow-xs'
                                                            : 'border-border bg-background/60 hover:bg-background',
                                                    )}
                                                >
                                                    <span className="text-xs font-bold text-foreground">
                                                        Lapor secara Anonim
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        Identitas &amp; kontak
                                                        disembunyikan penuh.
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/30 bg-primary/5 p-5">
                                            <div className="flex items-start gap-3.5">
                                                <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                    <ShieldCheck
                                                        className="size-5"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <div>
                                                    <h3 className="font-display text-base font-semibold text-foreground">
                                                        Lapor secara Anonim
                                                    </h3>
                                                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                        Identitas Anda (nama
                                                        &amp; kontak) akan
                                                        disembunyikan dari
                                                        petugas, admin, maupun
                                                        publik. Anda tetap dapat
                                                        melacak progres
                                                        menggunakan kode
                                                        pelacakan unik.
                                                    </p>
                                                </div>
                                            </div>
                                            <Checkbox
                                                id="toggle-anonymous"
                                                checked={isAnonymous}
                                                onCheckedChange={(val) =>
                                                    setIsAnonymous(val === true)
                                                }
                                                aria-label="Aktifkan pelaporan anonim"
                                                className="mt-1 size-5"
                                            />
                                        </div>
                                    )}

                                    {/* Notification Options */}
                                    <div className="space-y-3">
                                        <Label>
                                            Terima Notifikasi Progres via:
                                        </Label>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-dim px-4 py-3 text-sm font-medium">
                                                <Checkbox
                                                    checked={notifyWa}
                                                    onCheckedChange={(val) =>
                                                        setNotifyWa(
                                                            val === true,
                                                        )
                                                    }
                                                />
                                                <MessageCircle
                                                    className="size-4 text-primary"
                                                    aria-hidden="true"
                                                />
                                                <span>WhatsApp</span>
                                            </label>
                                            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-dim px-4 py-3 text-sm font-medium">
                                                <Checkbox
                                                    checked={notifyEmail}
                                                    onCheckedChange={(val) =>
                                                        setNotifyEmail(
                                                            val === true,
                                                        )
                                                    }
                                                />
                                                <span>Email Terdaftar</span>
                                            </label>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setStep(2)}
                                            className="min-h-[44px] gap-2"
                                        >
                                            <ArrowLeft
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Kembali</span>
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={submitting}
                                            className="min-h-[48px] gap-2 bg-primary px-8 font-semibold text-primary-foreground hover:bg-primary-hover"
                                        >
                                            <Send
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {submitting
                                                    ? 'Mengirim...'
                                                    : 'Kirim Laporan'}
                                            </span>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right Sidebar: Live Summary */}
                    <aside className="lg:col-span-4">
                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="space-y-4 p-6">
                                <h3 className="font-display text-base font-bold text-foreground">
                                    Ringkasan Laporan
                                </h3>
                                <div className="space-y-3 text-xs">
                                    <div>
                                        <span className="text-muted-foreground">
                                            Kategori
                                        </span>
                                        <p className="font-semibold text-foreground">
                                            {selectedCategory?.name ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Urgensi
                                        </span>
                                        <div className="mt-1">
                                            <ComplaintBadge
                                                type="urgency"
                                                value={urgency}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Judul
                                        </span>
                                        <p className="font-semibold text-foreground">
                                            {title.trim() || 'Belum diisi'}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Lokasi
                                        </span>
                                        <p className="font-semibold text-foreground">
                                            {address.trim() || 'Belum diisi'}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Lampiran Foto
                                        </span>
                                        <p className="font-semibold text-foreground">
                                            {files.length} file dipilih
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">
                                            Privasi
                                        </span>
                                        <p className="font-semibold text-primary">
                                            {isAnonymous
                                                ? 'Anonim (Identitas Disembunyikan)'
                                                : 'Terdaftar dengan Akun'}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </aside>
                </form>
            </div>
        </PublicLayout>
    );
}
