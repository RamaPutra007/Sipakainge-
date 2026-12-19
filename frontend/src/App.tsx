import { type ComponentType, lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/features/error-boundary';
import { ProtectedRoute } from '@/components/features/protected-route';
import {
    EmptyState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/public-layout';

function lazyWithRetry<T extends ComponentType<unknown>>(
    factory: () => Promise<{ default: T }>,
) {
    return lazy(async () => {
        const storageKey = 'laporin:chunk-reload';
        try {
            const mod = await factory();
            sessionStorage.removeItem(storageKey);
            return mod;
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            const isChunkError =
                message.includes('Failed to fetch dynamically imported module') ||
                message.includes('Importing a module script failed') ||
                message.includes('ChunkLoadError');

            if (isChunkError && !sessionStorage.getItem(storageKey)) {
                sessionStorage.setItem(storageKey, '1');
                window.location.reload();
                return new Promise<{ default: T }>(() => {});
            }
            throw err;
        }
    });
}

const HomePage = lazyWithRetry(() => import('@/pages/public/home-page'));
const TrackComplaintPage = lazyWithRetry(
    () => import('@/pages/public/track-complaint-page'),
);
const PublicMapPage = lazyWithRetry(
    () => import('@/pages/public/public-map-page'),
);
const StatisticsPage = lazyWithRetry(
    () => import('@/pages/public/statistics-page'),
);
const GuideFaqPage = lazyWithRetry(
    () => import('@/pages/public/guide-faq-page'),
);

const LoginPage = lazyWithRetry(() => import('@/pages/auth/login-page'));
const LogoutConfirmPage = lazyWithRetry(
    () => import('@/pages/auth/logout-confirm-page'),
);

const CreateComplaintPage = lazyWithRetry(
    () => import('@/pages/citizen/create-complaint-page'),
);
const CitizenDashboardPage = lazyWithRetry(
    () => import('@/pages/citizen/citizen-dashboard-page'),
);

const OfficerDashboardPage = lazyWithRetry(
    () => import('@/pages/staff/officer-dashboard-page'),
);
const AdminDashboardPage = lazyWithRetry(
    () => import('@/pages/staff/admin-dashboard-page'),
);
const SuperAdminDashboardPage = lazyWithRetry(
    () => import('@/pages/staff/super-admin-dashboard-page'),
);

function PageLoader() {
    return (
        <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
            <LoadingState rows={3} />
        </div>
    );
}

function NotFoundPage() {
    return (
        <PublicLayout>
            <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
                <EmptyState
                    title="Halaman tidak ditemukan"
                    description="Alamat yang Anda tuju tidak tersedia. Silakan kembali ke beranda."
                    action={
                        <Button asChild variant="outline">
                            <Link to="/">Kembali ke Beranda</Link>
                        </Button>
                    }
                />
            </div>
        </PublicLayout>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ErrorBoundary>
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        {/* Public & Auth */}
                        <Route path="/" element={<HomePage />} />
                        <Route path="/lacak" element={<TrackComplaintPage />} />
                        <Route path="/peta" element={<PublicMapPage />} />
                        <Route path="/statistik" element={<StatisticsPage />} />
                        <Route path="/panduan" element={<GuideFaqPage />} />
                        <Route path="/masuk" element={<LoginPage />} />
                        <Route path="/keluar" element={<LogoutConfirmPage />} />
                        <Route
                            path="/buat-laporan"
                            element={<CreateComplaintPage />}
                        />

                        {/* Citizen */}
                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute allowedRoles={['citizen']}>
                                    <CitizenDashboardPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* Staff */}
                        <Route
                            path="/officer"
                            element={
                                <ProtectedRoute
                                    allowedRoles={[
                                        'officer',
                                        'admin',
                                        'super_admin',
                                    ]}
                                >
                                    <OfficerDashboardPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/admin"
                            element={
                                <ProtectedRoute
                                    allowedRoles={['admin', 'super_admin']}
                                >
                                    <AdminDashboardPage />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/superadmin"
                            element={
                                <ProtectedRoute allowedRoles={['super_admin']}>
                                    <SuperAdminDashboardPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </Suspense>
            </ErrorBoundary>
        </BrowserRouter>
    );
}
