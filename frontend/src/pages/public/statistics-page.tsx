import { BarChart3, Building2, CheckCircle2, Clock, Inbox } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/features/state-feedback';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PublicLayout from '@/layouts/public-layout';
import {
    fetchPublicSummary,
    type PublicSummary,
} from '@/services/complaint-service';

const CATEGORY_STATS = [
    { name: 'Jalan & Jembatan', total: 3420, percent: 85 },
    { name: 'Drainase & Banjir', total: 2890, percent: 72 },
    { name: 'Lampu Jalan (PJU)', total: 2150, percent: 54 },
    { name: 'Kebersihan & Sampah', total: 1940, percent: 48 },
];

const DISTRICT_STATS = [
    { name: 'Panakkukang', total: 2140, resolvedRate: '96%' },
    { name: 'Tamalanrea', total: 1850, resolvedRate: '94%' },
    { name: 'Rappocini', total: 1720, resolvedRate: '95%' },
    { name: 'Tamalate', total: 1490, resolvedRate: '93%' },
    { name: 'Biringkanaya', total: 1380, resolvedRate: '92%' },
];

const DEPARTMENT_PERFORMANCE = [
    {
        name: 'Dinas Pekerjaan Umum (Bina Marga & Drainase)',
        handled: 4820,
        slaCompliance: '94,2%',
        avgResponse: '2,1 Jam',
    },
    {
        name: 'Dinas Perhubungan (Bidang PJU)',
        handled: 2150,
        slaCompliance: '96,8%',
        avgResponse: '1,8 Jam',
    },
    {
        name: 'Dinas Lingkungan Hidup (DLH)',
        handled: 1940,
        slaCompliance: '95,1%',
        avgResponse: '2,6 Jam',
    },
];

export default function StatisticsPage() {
    const [summary, setSummary] = useState<PublicSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchPublicSummary();
            setSummary(res);
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const resolvedPct =
        summary && summary.total > 0
            ? `${((summary.resolved / summary.total) * 100).toFixed(1)}%`
            : '0%';

    return (
        <PublicLayout>
            <div className="mx-auto w-full max-w-[1200px] space-y-8 px-4 py-8 md:px-6">
                {/* Header */}
                <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                        <BarChart3 className="size-4" aria-hidden="true" />
                        <span>Transparansi Kinerja Publik</span>
                    </span>
                    <h1 className="font-display text-2xl font-bold text-foreground md:text-3xl">
                        Statistik Transparansi Layanan Laporin+ Kota Makassar
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Ringkasan agregat kinerja penanganan pengaduan publik
                        per kategori, kecamatan, dan OPD.
                    </p>
                </div>

                {/* Top KPI */}
                {loading ? (
                    <LoadingState rows={1} />
                ) : error ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex items-center justify-between p-5">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Total Laporan Masuk
                                    </p>
                                    <p className="mt-1 font-display text-2xl font-bold text-foreground">
                                        {(summary?.total ?? 0).toLocaleString(
                                            'id-ID',
                                        )}
                                    </p>
                                </div>
                                <Inbox
                                    className="size-6 text-primary"
                                    aria-hidden="true"
                                />
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex items-center justify-between p-5">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Tingkat Penyelesaian
                                    </p>
                                    <p className="mt-1 font-display text-2xl font-bold text-brand-accent">
                                        {resolvedPct}
                                    </p>
                                </div>
                                <CheckCircle2
                                    className="size-6 text-brand-accent"
                                    aria-hidden="true"
                                />
                            </CardContent>
                        </Card>

                        <Card className="border-border bg-card shadow-sm">
                            <CardContent className="flex items-center justify-between p-5">
                                <div>
                                    <p className="text-xs font-medium text-muted-foreground">
                                        Dalam Penanganan
                                    </p>
                                    <p className="mt-1 font-display text-2xl font-bold text-foreground">
                                        {(
                                            summary?.in_progress ?? 0
                                        ).toLocaleString('id-ID')}
                                    </p>
                                </div>
                                <Clock
                                    className="size-6 text-secondary"
                                    aria-hidden="true"
                                />
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Category & District */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card className="border-border bg-card shadow-sm">
                        <CardHeader>
                            <CardTitle className="font-display text-lg">
                                Laporan per Kategori
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {CATEGORY_STATS.map((cat) => (
                                <div key={cat.name} className="space-y-1.5">
                                    <div className="flex justify-between text-xs font-medium">
                                        <span className="text-foreground">
                                            {cat.name}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {cat.total.toLocaleString('id-ID')}{' '}
                                            laporan
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                                        <div
                                            className="h-full rounded-full bg-primary"
                                            style={{ width: `${cat.percent}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card className="border-border bg-card shadow-sm">
                        <CardHeader>
                            <CardTitle className="font-display text-lg">
                                Laporan per Kecamatan di Kota Makassar
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {DISTRICT_STATS.map((dist) => (
                                <div
                                    key={dist.name}
                                    className="flex items-center justify-between rounded-lg border border-border bg-surface-dim px-4 py-2.5 text-sm"
                                >
                                    <span className="font-medium text-foreground">
                                        Kec. {dist.name}
                                    </span>
                                    <div className="flex items-center gap-4 text-xs">
                                        <span className="text-muted-foreground">
                                            {dist.total.toLocaleString('id-ID')}{' '}
                                            laporan
                                        </span>
                                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-semibold text-green-800">
                                            {dist.resolvedRate} selesai
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Department Performance Table */}
                <Card className="border-border bg-card shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 font-display text-lg">
                            <Building2
                                className="size-5 text-primary"
                                aria-hidden="true"
                            />
                            <span>Performa Tindak Lanjut per Dinas / OPD</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-surface-dim text-xs font-semibold text-muted-foreground">
                                        <th className="px-4 py-3">
                                            Dinas / Instansi
                                        </th>
                                        <th className="px-4 py-3">
                                            Laporan Ditangani
                                        </th>
                                        <th className="px-4 py-3">
                                            Kepatuhan SLA
                                        </th>
                                        <th className="px-4 py-3">
                                            Rata-rata Respons
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {DEPARTMENT_PERFORMANCE.map((dept) => (
                                        <tr key={dept.name}>
                                            <td className="px-4 py-3 font-medium text-foreground">
                                                {dept.name}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {dept.handled.toLocaleString(
                                                    'id-ID',
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-primary">
                                                {dept.slaCompliance}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {dept.avgResponse}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
