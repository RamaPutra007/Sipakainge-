import {
    Building2,
    ExternalLink,
    FilterX,
    MapPin,
    RefreshCw,
    Search,
    ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { ComplaintCard } from '@/components/features/complaint-card';
import { ComplaintStatusTimeline } from '@/components/features/complaint-status-timeline';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import PublicLayout from '@/layouts/public-layout';
import {
    COMPLAINT_STATUS_META,
    formatIndonesianDateTime,
} from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import {
    fetchCategories,
    fetchPublicComplaints,
} from '@/services/complaint-service';
import type {
    Complaint,
    ComplaintCategory,
    ComplaintStatus,
    ComplaintUrgency,
} from '@/types';

const STATUS_FILTER_TABS: Array<{
    value: 'all' | ComplaintStatus;
    label: string;
}> = [
    { value: 'all', label: 'Semua' },
    { value: 'verified', label: 'Ditugaskan' },
    { value: 'in_progress', label: 'Dalam Proses' },
    { value: 'resolved', label: 'Selesai' },
    { value: 'on_hold', label: 'Ditunda' },
];

export default function TrackComplaintPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [query, setQuery] = useState(searchParams.get('q') ?? '');
    const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>(
        'all',
    );
    const [categoryFilter, setCategoryFilter] = useState<string>(
        searchParams.get('kategori') ?? 'all',
    );
    const [urgencyFilter, setUrgencyFilter] = useState<
        'all' | ComplaintUrgency
    >('all');
    const [categories, setCategories] = useState<ComplaintCategory[]>([]);
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    useEffect(() => {
        void fetchCategories()
            .then(setCategories)
            .catch(() => {
                // Keep empty categories list when unavailable
            });
    }, []);

    const loadComplaints = useCallback(async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const data = await fetchPublicComplaints({
                q: query.trim() || undefined,
                urgency: urgencyFilter,
            });
            setComplaints(data);
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, [query, urgencyFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadComplaints();
        }, 250);
        return () => clearTimeout(timer);
    }, [loadComplaints]);

    const categoryFiltered =
        categoryFilter === 'all'
            ? complaints
            : complaints.filter(
                  (c) =>
                      c.category?.name?.toLowerCase() ===
                      categoryFilter.toLowerCase(),
              );

    const filteredComplaints =
        statusFilter === 'all'
            ? categoryFiltered
            : categoryFiltered.filter((c) => c.status === statusFilter);

    const selectedComplaint =
        filteredComplaints.find((c) => c.id === selectedId) ??
        filteredComplaints[0] ??
        null;

    function handleReset() {
        setQuery('');
        setCategoryFilter('all');
        setStatusFilter('all');
        setUrgencyFilter('all');
        setSearchParams({});
    }

    return (
        <PublicLayout>
            <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
                {/* Page Header */}
                <section className="mb-8 space-y-6">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                                <ShieldCheck
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                <span>Transparansi Publik Kota Makassar</span>
                            </span>
                            <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                                Lacak Laporan &amp; Progres Tindak Lanjut
                            </h1>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Pantau status penanganan laporan warga secara
                                transparan dan terukur.
                            </p>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium text-muted-foreground">
                            <RefreshCw
                                className="size-4 text-primary"
                                aria-hidden="true"
                            />
                            <span>Zona Waktu: WITA (Asia/Makassar)</span>
                        </div>
                    </div>

                    {/* Search & Filter Card */}
                    <Card className="border-border bg-card shadow-sm">
                        <CardContent className="p-5">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    void loadComplaints();
                                }}
                                className="grid grid-cols-1 items-end gap-3 lg:grid-cols-12"
                            >
                                <div className="lg:col-span-5">
                                    <label
                                        htmlFor="search-ticket"
                                        className="mb-1.5 block text-xs font-semibold text-foreground"
                                    >
                                        Cari Nomor Tiket atau Kata Kunci
                                    </label>
                                    <div className="relative flex items-center">
                                        <Search
                                            className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <Input
                                            id="search-ticket"
                                            value={query}
                                            onChange={(e) =>
                                                setQuery(e.target.value)
                                            }
                                            placeholder="#LPR-2026- atau kata kunci..."
                                            className="min-h-[44px] pl-10 pr-16"
                                        />
                                        <Button
                                            type="submit"
                                            size="sm"
                                            className="absolute right-1.5 h-8 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                                        >
                                            Cari
                                        </Button>
                                    </div>
                                </div>

                                <div className="lg:col-span-3">
                                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                                        Kategori Masalah
                                    </label>
                                    <Select
                                        value={categoryFilter}
                                        onValueChange={setCategoryFilter}
                                    >
                                        <SelectTrigger className="min-h-[44px]">
                                            <SelectValue placeholder="Semua Kategori" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Semua Kategori
                                            </SelectItem>
                                            {categories.map((cat) => (
                                                <SelectItem
                                                    key={cat.id}
                                                    value={cat.name}
                                                >
                                                    {cat.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="lg:col-span-2">
                                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                                        Tingkat Urgensi
                                    </label>
                                    <Select
                                        value={urgencyFilter}
                                        onValueChange={(val) =>
                                            setUrgencyFilter(
                                                val as 'all' | ComplaintUrgency,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="min-h-[44px]">
                                            <SelectValue placeholder="Semua Urgensi" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">
                                                Semua Urgensi
                                            </SelectItem>
                                            <SelectItem value="critical">
                                                Kritis
                                            </SelectItem>
                                            <SelectItem value="high">
                                                Tinggi
                                            </SelectItem>
                                            <SelectItem value="medium">
                                                Sedang
                                            </SelectItem>
                                            <SelectItem value="low">
                                                Rendah
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="lg:col-span-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleReset}
                                        className="min-h-[44px] w-full gap-1.5"
                                    >
                                        <FilterX
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        <span>Reset</span>
                                    </Button>
                                </div>
                            </form>

                            {/* Status Filter Tabs */}
                            <div
                                role="tablist"
                                aria-label="Filter Status Laporan"
                                className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4"
                            >
                                {STATUS_FILTER_TABS.map((tab) => {
                                    const active = statusFilter === tab.value;
                                    const count =
                                        tab.value === 'all'
                                            ? categoryFiltered.length
                                            : categoryFiltered.filter(
                                                  (c) => c.status === tab.value,
                                              ).length;

                                    return (
                                        <button
                                            key={tab.value}
                                            type="button"
                                            role="tab"
                                            aria-selected={active}
                                            onClick={() =>
                                                setStatusFilter(tab.value)
                                            }
                                            className={cn(
                                                'inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors',
                                                active
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-surface-container text-foreground hover:bg-surface-dim',
                                            )}
                                        >
                                            <span>{tab.label}</span>
                                            <span
                                                className={cn(
                                                    'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                                                    active
                                                        ? 'bg-white/20 text-primary-foreground'
                                                        : 'bg-background text-muted-foreground',
                                                )}
                                            >
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* 2-Column Content */}
                {loading ? (
                    <LoadingState rows={3} />
                ) : loadError ? (
                    <ErrorState onRetry={() => void loadComplaints()} />
                ) : filteredComplaints.length === 0 ? (
                    <EmptyState
                        title="Laporan tidak ditemukan"
                        description="Tidak ada laporan yang cocok dengan kata kunci atau filter yang Anda pilih."
                        action={
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleReset}
                            >
                                Tampilkan Semua Laporan
                            </Button>
                        }
                    />
                ) : (
                    <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                        {/* Left List */}
                        <div className="space-y-4 lg:col-span-5">
                            <div className="flex items-center justify-between px-1">
                                <h2 className="font-display text-base font-semibold text-foreground">
                                    Daftar Laporan Terbaru
                                </h2>
                                <span className="text-xs text-muted-foreground">
                                    Menampilkan {filteredComplaints.length}{' '}
                                    laporan
                                </span>
                            </div>

                            <div className="space-y-3">
                                {filteredComplaints.map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => setSelectedId(item.id)}
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === 'Enter' ||
                                                e.key === ' '
                                            ) {
                                                e.preventDefault();
                                                setSelectedId(item.id);
                                            }
                                        }}
                                        className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                        <ComplaintCard
                                            complaint={item}
                                            className={cn(
                                                selectedComplaint?.id ===
                                                    item.id &&
                                                    'border-2 border-primary',
                                            )}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right Detail Panel */}
                        {selectedComplaint && (
                            <Card className="border-border bg-card shadow-sm lg:col-span-7">
                                <CardHeader className="border-b border-border pb-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-sm font-bold text-primary">
                                            {selectedComplaint.ticket_number}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <ComplaintBadge
                                                type="status"
                                                value={selectedComplaint.status}
                                            />
                                            <ComplaintBadge
                                                type="urgency"
                                                value={
                                                    selectedComplaint.urgency
                                                }
                                            />
                                        </div>
                                    </div>
                                    <CardTitle className="mt-2 font-display text-xl leading-snug">
                                        {selectedComplaint.title}
                                    </CardTitle>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {selectedComplaint.description}
                                    </p>
                                </CardHeader>

                                <CardContent className="space-y-6 pt-5">
                                    {selectedComplaint.attachments &&
                                        selectedComplaint.attachments.length >
                                            0 && (
                                            <div className="space-y-2">
                                                <p className="text-xs font-semibold text-foreground">
                                                    Foto Bukti Laporan
                                                </p>
                                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                    {selectedComplaint.attachments.map(
                                                        (att) => (
                                                            <div
                                                                key={att.id}
                                                                className="overflow-hidden rounded-xl border border-border bg-surface-dim"
                                                            >
                                                                <img
                                                                    src={att.url}
                                                                    alt={
                                                                        att.caption ??
                                                                        selectedComplaint.title
                                                                    }
                                                                    className="h-44 w-full object-cover"
                                                                />
                                                                {att.caption && (
                                                                    <p className="px-3 py-1.5 text-[11px] text-muted-foreground">
                                                                        {
                                                                            att.caption
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                    {/* Meta grid */}
                                    <div className="grid grid-cols-1 gap-3 rounded-xl bg-surface-dim p-4 text-xs sm:grid-cols-2">
                                        <div className="flex items-start gap-2">
                                            <Building2
                                                className="mt-0.5 size-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <div>
                                                <p className="text-muted-foreground">
                                                    Instansi Penanggung Jawab
                                                </p>
                                                <p className="font-semibold text-foreground">
                                                    {selectedComplaint
                                                        .department?.name ??
                                                        'Sedang didistribusikan'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <MapPin
                                                className="mt-0.5 size-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <div>
                                                <p className="text-muted-foreground">
                                                    Lokasi Kejadian
                                                </p>
                                                <p className="font-semibold text-foreground">
                                                    {selectedComplaint.location
                                                        ?.address_text ?? '-'}
                                                </p>
                                                {selectedComplaint.location && (
                                                    <a
                                                        href={`https://www.google.com/maps/search/?api=1&query=${selectedComplaint.location.latitude},${selectedComplaint.location.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="mt-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                                    >
                                                        <ExternalLink
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                        <span>
                                                            Buka di Google Maps
                                                        </span>
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* What's Next */}
                                    <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
                                        <p className="font-semibold text-primary">
                                            Apa selanjutnya?
                                        </p>
                                        <p className="mt-0.5 text-foreground">
                                            {
                                                COMPLAINT_STATUS_META[
                                                    selectedComplaint.status
                                                ].description
                                            }
                                        </p>
                                        <p className="mt-1 text-muted-foreground">
                                            Dikirim pada:{' '}
                                            {formatIndonesianDateTime(
                                                selectedComplaint.submitted_at,
                                            )}
                                        </p>
                                    </div>

                                    {/* Timeline */}
                                    <div>
                                        <h3 className="mb-4 font-display text-base font-semibold text-foreground">
                                            Timeline Transparansi Progres
                                        </h3>
                                        <ComplaintStatusTimeline
                                            histories={
                                                selectedComplaint.histories ??
                                                []
                                            }
                                            variant="public"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
