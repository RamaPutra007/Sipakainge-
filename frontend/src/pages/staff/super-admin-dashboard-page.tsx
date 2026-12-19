import { Lock, Server, Settings, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '@/components/features/state-feedback';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StaffLayout from '@/layouts/staff-layout';
import {
    fetchSuperAdminDashboard,
    type SuperAdminDashboardData,
} from '@/services/dashboard-service';

export default function SuperAdminDashboardPage() {
    const [data, setData] = useState<SuperAdminDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetchSuperAdminDashboard();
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

    return (
        <StaffLayout role="super_admin">
            <div className="space-y-6">
                <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                        Dashboard Super Admin
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Kendali konfigurasi sistem, SLA, kesehatan integrasi
                        kanal, dan pemantauan keamanan.
                    </p>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* User Role Counts */}
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {[
                                {
                                    label: 'Masyarakat',
                                    count: data.user_counts.citizen,
                                },
                                {
                                    label: 'Petugas',
                                    count: data.user_counts.officer,
                                },
                                {
                                    label: 'Admin',
                                    count: data.user_counts.admin,
                                },
                                {
                                    label: 'Super Admin',
                                    count: data.user_counts.super_admin,
                                },
                            ].map((item) => (
                                <Card
                                    key={item.label}
                                    className="border-border bg-card"
                                >
                                    <CardContent className="flex items-center justify-between p-4">
                                        <div>
                                            <p className="text-xs text-muted-foreground">
                                                {item.label}
                                            </p>
                                            <p className="font-display text-2xl font-bold">
                                                {item.count}
                                            </p>
                                        </div>
                                        <Users
                                            className="size-4 text-primary"
                                            aria-hidden="true"
                                        />
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Integration Status */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {data.integrations.map((item) => (
                                <Card
                                    key={item.name}
                                    className="border-border bg-card shadow-sm"
                                >
                                    <CardContent className="flex items-center justify-between gap-4 p-5">
                                        <div className="flex items-center gap-3">
                                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary">
                                                <Server
                                                    className="size-5"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                            <h2 className="font-display text-sm font-semibold text-foreground">
                                                {item.name}
                                            </h2>
                                        </div>
                                        <Badge variant="outline">
                                            {item.status}
                                        </Badge>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* System Settings */}
                        <Card className="border-border bg-card">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 font-display text-base">
                                    <Settings
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    <span>Konfigurasi Sistem (Database)</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {data.settings.map((setting) => (
                                    <div
                                        key={setting.key}
                                        className="rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs"
                                    >
                                        <p className="font-mono text-muted-foreground">
                                            {setting.key}
                                        </p>
                                        <p className="mt-0.5 font-semibold text-foreground">
                                            {setting.value ?? '-'}
                                        </p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* Privacy & Security Policy Card */}
                        <Card className="border-primary/20 bg-primary/5">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 font-display text-base text-foreground">
                                    <Lock
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        Kebijakan Perlindungan Pelapor Anonim
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="text-xs leading-relaxed text-muted-foreground">
                                Sesuai arsitektur Laporin+, fitur pengungkapan
                                identitas pelapor anonim (<em>unmask</em>)
                                dinonaktifkan di seluruh antarmuka sistem,
                                termasuk pada peran Super Admin.
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </StaffLayout>
    );
}
