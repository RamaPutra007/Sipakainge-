import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/features/error-boundary';
import { ProtectedRoute } from '@/components/features/protected-route';
import {
    EmptyState,
    LoadingState,
} from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/public-layout';

const HomePage = lazy(() => import('@/pages/public/home-page'));
const TrackComplaintPage = lazy(
    () => import('@/pages/public/track-complaint-page'),
);
const PublicMapPage = lazy(() => import('@/pages/public/public-map-page'));
const StatisticsPage = lazy(() => import('@/pages/public/statistics-page'));
const GuideFaqPage = lazy(() => import('@/pages/public/guide-faq-page'));

const LoginPage = lazy(() => import('@/pages/auth/login-page'));
const LogoutConfirmPage = lazy(
    () => import('@/pages/auth/logout-confirm-page'),
);

const CreateComplaintPage = lazy(
    () => import('@/pages/citizen/create-complaint-page'),
);
const CitizenDashboardPage = lazy(
    () => import('@/pages/citizen/citizen-dashboard-page'),
);

const OfficerDashboardPage = lazy(
    () => import('@/pages/staff/officer-dashboard-page'),
);
const AdminDashboardPage = lazy(
    () => import('@/pages/staff/admin-dashboard-page'),
);
const SuperAdminDashboardPage = lazy(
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
