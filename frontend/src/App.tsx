import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/features/error-boundary';
import { ProtectedRoute } from '@/components/features/protected-route';
import { EmptyState } from '@/components/features/state-feedback';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/public-layout';
import LoginPage from '@/pages/auth/login-page';
import LogoutConfirmPage from '@/pages/auth/logout-confirm-page';
import CitizenDashboardPage from '@/pages/citizen/citizen-dashboard-page';
import CreateComplaintPage from '@/pages/citizen/create-complaint-page';
import GuideFaqPage from '@/pages/public/guide-faq-page';
import HomePage from '@/pages/public/home-page';
import PublicMapPage from '@/pages/public/public-map-page';
import StatisticsPage from '@/pages/public/statistics-page';
import TrackComplaintPage from '@/pages/public/track-complaint-page';
import AdminDashboardPage from '@/pages/staff/admin-dashboard-page';
import OfficerDashboardPage from '@/pages/staff/officer-dashboard-page';
import SuperAdminDashboardPage from '@/pages/staff/super-admin-dashboard-page';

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
            </ErrorBoundary>
        </BrowserRouter>
    );
}
