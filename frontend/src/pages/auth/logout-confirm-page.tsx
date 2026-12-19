import { CheckCircle2, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getDashboardPathForRole, useAuth } from '@/contexts/auth-context';
import PublicLayout from '@/layouts/public-layout';

export default function LogoutConfirmPage() {
    const { user, logout } = useAuth();
    const [loggedOut, setLoggedOut] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const cancelHref = user ? getDashboardPathForRole(user.role) : '/';

    async function handleLogout() {
        setSubmitting(true);
        try {
            await logout();
            setLoggedOut(true);
            toast.success('Anda telah keluar dari akun.');
            window.location.replace('/');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <PublicLayout>
            <div className="mx-auto flex min-h-[65vh] max-w-lg items-center justify-center px-4 py-12">
                <Card className="w-full border-border bg-card shadow-sm">
                    <CardContent className="space-y-5 p-6 text-center sm:p-8">
                        {loggedOut ? (
                            <>
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-100 text-brand-accent">
                                    <CheckCircle2
                                        className="size-7"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <h1 className="font-display text-2xl font-bold text-foreground">
                                        Anda telah keluar dengan aman
                                    </h1>
                                    <p className="text-sm text-muted-foreground">
                                        Sesi Anda telah diakhiri. Anda tetap
                                        dapat melacak laporan atau membuat
                                        laporan anonim kapan saja.
                                    </p>
                                </div>
                                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
                                    <Button
                                        asChild
                                        className="min-h-[44px] bg-primary text-primary-foreground hover:bg-primary-hover"
                                    >
                                        <Link to="/">Kembali ke Beranda</Link>
                                    </Button>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="min-h-[44px]"
                                    >
                                        <Link to="/masuk">Masuk Kembali</Link>
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-100 text-secondary">
                                    <LogOut
                                        className="size-7"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <h1 className="font-display text-2xl font-bold text-foreground">
                                        Yakin ingin keluar dari akun Laporin+?
                                    </h1>
                                    <p className="text-sm text-muted-foreground">
                                        Pastikan perubahan yang belum disimpan
                                        telah selesai sebelum keluar dari sesi
                                        aktif Anda.
                                    </p>
                                </div>
                                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        disabled={submitting}
                                        onClick={() => void handleLogout()}
                                        className="min-h-[44px]"
                                    >
                                        {submitting
                                            ? 'Keluar...'
                                            : 'Ya, Keluar Sekarang'}
                                    </Button>
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="min-h-[44px]"
                                    >
                                        <Link to={cancelHref}>Batal</Link>
                                    </Button>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
