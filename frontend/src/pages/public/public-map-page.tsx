import { ExternalLink, Filter, MapPin, Navigation, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { ComplaintCard } from '@/components/features/complaint-card';
import { LeafletMap } from '@/components/features/leaflet-map';
import {
    EmptyState,
    ErrorState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import PublicLayout from '@/layouts/public-layout';
import { cn } from '@/lib/utils';
import { fetchMapLocations } from '@/services/complaint-service';
import type { Complaint, ComplaintStatus } from '@/types';

const LEGEND_STATUSES: ComplaintStatus[] = [
    'pending',
    'verified',
    'in_progress',
    'on_hold',
    'resolved',
    'rejected',
];

export default function PublicMapPage() {
    const [addressQuery, setAddressQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>(
        'all',
    );
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);

    const loadMap = useCallback(async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const data = await fetchMapLocations({
                status: statusFilter,
                q: addressQuery.trim() || undefined,
            });
            setComplaints(data);
            setSelectedId((prev) =>
                prev && data.some((d) => d.id === prev)
                    ? prev
                    : (data[0]?.id ?? null),
            );
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, [statusFilter, addressQuery]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void loadMap();
        }, 250);
        return () => clearTimeout(timer);
    }, [loadMap]);

    const filtered = complaints;

    const selected =
        filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

    return (
        <PublicLayout>
            <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 md:px-6">
                {/* Header & Filter */}
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div>
                        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            <MapPin className="size-4" aria-hidden="true" />
                            <span>Sebaran Spasial Publik</span>
                        </span>
                        <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                            Peta Kejadian Kota Makassar
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Klik pin di peta atau kartu laporan untuk memantau
                            status penanganan sesuai alamat.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-64">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                value={addressQuery}
                                onChange={(e) =>
                                    setAddressQuery(e.target.value)
                                }
                                placeholder="Cari alamat / tiket..."
                                aria-label="Cari alamat atau nomor tiket"
                                className="min-h-[44px] pl-9"
                            />
                        </div>

                        <div className="w-full sm:w-48">
                            <Select
                                value={statusFilter}
                                onValueChange={(v) =>
                                    setStatusFilter(
                                        v as 'all' | ComplaintStatus,
                                    )
                                }
                            >
                                <SelectTrigger className="min-h-[44px]">
                                    <Filter
                                        className="mr-2 size-4 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <SelectValue placeholder="Filter Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua Status
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        Menunggu
                                    </SelectItem>
                                    <SelectItem value="verified">
                                        Diverifikasi
                                    </SelectItem>
                                    <SelectItem value="in_progress">
                                        Diproses
                                    </SelectItem>
                                    <SelectItem value="on_hold">
                                        Tertunda
                                    </SelectItem>
                                    <SelectItem value="resolved">
                                        Selesai
                                    </SelectItem>
                                    <SelectItem value="rejected">
                                        Ditolak
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* 2-Column Map + List */}
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                    {/* Left: Area List */}
                    <div className="space-y-3 lg:col-span-5">
                        <div className="flex items-center justify-between px-1">
                            <h2 className="font-display text-base font-semibold text-foreground">
                                Laporan di Sekitar Area
                            </h2>
                            <span className="text-xs text-muted-foreground">
                                {filtered.length} titik
                            </span>
                        </div>

                        {loading ? (
                            <LoadingState rows={3} />
                        ) : loadError ? (
                            <ErrorState onRetry={() => void loadMap()} />
                        ) : filtered.length === 0 ? (
                            <EmptyState
                                title="Tidak ada titik laporan"
                                description="Ubah kata kunci alamat atau filter status untuk melihat laporan lainnya."
                                action={
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setAddressQuery('');
                                            setStatusFilter('all');
                                        }}
                                    >
                                        Reset Filter
                                    </Button>
                                }
                            />
                        ) : (
                            <div className="space-y-3">
                                {filtered.map((item) => (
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
                                                selected?.id === item.id &&
                                                    'border-2 border-primary',
                                            )}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Right: Interactive Map Panel */}
                    <Card className="overflow-hidden border-border bg-card shadow-sm lg:col-span-7">
                        <div className="relative">
                            <LeafletMap
                                mode="viewer"
                                complaints={filtered}
                                selectedId={selected?.id ?? null}
                                onSelectComplaint={setSelectedId}
                                className="h-[460px]"
                            />

                            {selected && (
                                <div className="border-t border-border bg-card p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-xs font-bold text-primary">
                                            {selected.ticket_number}
                                        </span>
                                        <ComplaintBadge
                                            type="status"
                                            value={selected.status}
                                        />
                                    </div>
                                    <p className="mt-1 font-display text-sm font-semibold text-foreground">
                                        {selected.title}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Navigation
                                                className="size-3.5 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {selected.location?.address_text}{' '}
                                                ({selected.location?.latitude},{' '}
                                                {selected.location?.longitude})
                                            </span>
                                        </span>
                                        <div className="flex flex-wrap items-center gap-3">
                                            {selected.location && (
                                                <a
                                                    href={`https://www.google.com/maps/search/?api=1&query=${selected.location.latitude},${selected.location.longitude}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary hover:underline"
                                                >
                                                    <ExternalLink
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                    <span>
                                                        Buka di Google Maps
                                                    </span>
                                                </a>
                                            )}
                                            <Link
                                                to={`/lacak?q=${encodeURIComponent(selected.ticket_number)}`}
                                                className="font-semibold text-primary hover:underline"
                                            >
                                                Lihat Detail &amp; Timeline →
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Status Icon & Color Legend */}
                        <CardContent className="border-t border-border bg-surface-dim p-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="mr-1 font-semibold text-foreground">
                                    Legenda Status:
                                </span>
                                {LEGEND_STATUSES.map((st) => (
                                    <ComplaintBadge
                                        key={st}
                                        type="status"
                                        value={st}
                                    />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </PublicLayout>
    );
}
