import axios from 'axios';
import {
    ArrowLeft,
    Eye,
    EyeOff,
    Megaphone,
    Shield,
    ShieldCheck,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getDashboardPathForRole, useAuth } from '@/contexts/auth-context';

const DEMO_ACCOUNTS = [
    { label: 'Warga', email: 'citizen@laporin.test' },
    { label: 'Petugas', email: 'officer@laporin.test' },
    { label: 'Admin', email: 'admin@laporin.test' },
    { label: 'Super Admin', email: 'superadmin@laporin.test' },
];

export default function LoginPage() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!identifier.trim() || !password) {
            setError('Email/nomor telepon dan kata sandi wajib diisi.');
            return;
        }
        setError(null);
        setSubmitting(true);

        try {
            const user = await login(identifier.trim(), password);
            toast.success(`Halo, ${user.name.split(' ')[0]}!`, {
                duration: 1800,
            });
            navigate(getDashboardPathForRole(user.role));
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const msg =
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal masuk. Periksa kembali akun Anda.';
                setError(msg);
            } else {
                setError('Terjadi kendala saat mencoba masuk.');
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="flex min-h-screen flex-col bg-surface-neutral lg:flex-row">
            {/* Mobile Compact Header (mirrors masuk_mobile_laporin) */}
            <header className="relative overflow-hidden bg-primary px-4 pb-10 pt-5 text-primary-foreground lg:hidden">
                <div className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-black/10" />
                <div className="pointer-events-none absolute -bottom-20 -right-16 size-56 rounded-full bg-amber-400/15" />

                <div className="relative z-10 mx-auto max-w-md space-y-5">
                    <div className="flex items-center justify-between">
                        <Link to="/" className="flex items-center gap-2.5">
                            <div className="flex size-10 items-center justify-center rounded-xl bg-[#FEA619] text-[#2A1700] shadow-sm">
                                <Megaphone
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </div>
                            <div>
                                <span className="block font-display text-lg font-bold leading-none tracking-tight">
                                    Laporin+
                                </span>
                                <span className="mt-0.5 block text-[11px] text-primary-foreground/80">
                                    Kota Makassar
                                </span>
                            </div>
                        </Link>

                        <Link
                            to="/"
                            className="inline-flex min-h-[44px] items-center gap-1 px-2 text-xs font-medium text-primary-foreground/90 hover:text-primary-foreground"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            <span>Beranda</span>
                        </Link>
                    </div>

                    <div className="space-y-1">
                        <h1 className="font-display text-2xl font-bold leading-tight">
                            Masuk ke Akun Anda
                        </h1>
                        <p className="text-xs leading-relaxed text-primary-foreground/85">
                            Suara Anda membangun Makassar lebih cepat,
                            transparan, dan terpantau.
                        </p>
                    </div>
                </div>
            </header>

            {/* Desktop Left Panel */}
            <section className="relative hidden w-full flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:w-1/2 lg:p-16">
                <div className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-black/10" />
                <div className="pointer-events-none absolute -bottom-32 -right-24 size-96 rounded-full bg-amber-400/15" />

                <div className="relative z-10 mx-auto flex w-full max-w-[540px] flex-col gap-8">
                    <div className="flex items-center justify-between">
                        <Link to="/" className="flex items-center gap-3">
                            <div className="flex size-11 items-center justify-center rounded-xl bg-[#FEA619] text-[#2A1700] shadow-sm">
                                <Megaphone
                                    className="size-6"
                                    aria-hidden="true"
                                />
                            </div>
                            <div>
                                <span className="block font-display text-xl font-bold tracking-tight">
                                    Laporin+
                                </span>
                                <span className="block text-xs text-primary-foreground/80">
                                    Kota Makassar
                                </span>
                            </div>
                        </Link>

                        <Link
                            to="/"
                            className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium text-primary-foreground/90 hover:text-primary-foreground"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            <span>Beranda</span>
                        </Link>
                    </div>

                    <div className="space-y-3">
                        <h1 className="font-display text-3xl font-bold leading-tight md:text-4xl">
                            Suara Anda Membangun Makassar Lebih Baik
                        </h1>
                        <p className="text-sm leading-relaxed text-primary-foreground/85 md:text-base">
                            Layanan pengaduan dan aspirasi warga Kota Makassar
                            yang ramah, mudah digunakan semua usia, dan
                            terhubung langsung dengan pemerintah kota.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                        <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                            <ShieldCheck
                                className="mb-2 size-5 text-[#FEA619]"
                                aria-hidden="true"
                            />
                            <h2 className="font-display text-sm font-semibold">
                                Transparan
                            </h2>
                            <p className="mt-1 text-xs text-primary-foreground/80">
                                Pantau setiap langkah tindak lanjut dengan jelas.
                            </p>
                        </div>
                        <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                            <Zap
                                className="mb-2 size-5 text-[#FEA619]"
                                aria-hidden="true"
                            />
                            <h2 className="font-display text-sm font-semibold">
                                Cepat
                            </h2>
                            <p className="mt-1 text-xs text-primary-foreground/80">
                                Klasifikasi urgensi membantu respons lebih tepat.
                            </p>
                        </div>
                        <div className="rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                            <Shield
                                className="mb-2 size-5 text-[#FEA619]"
                                aria-hidden="true"
                            />
                            <h2 className="font-display text-sm font-semibold">
                                Anonim
                            </h2>
                            <p className="mt-1 text-xs text-primary-foreground/80">
                                Opsi melapor tanpa membuka identitas pelapor.
                            </p>
                        </div>
                    </div>
                </div>

                <p className="relative z-10 mx-auto mt-8 w-full max-w-[540px] text-xs text-primary-foreground/70">
                    © {new Date().getFullYear()} Laporin+ Pemerintah Kota
                    Makassar
                </p>
            </section>

            {/* Right Panel: Login Form */}
            <section className="relative z-20 -mt-5 flex w-full flex-1 flex-col items-center px-4 pb-8 lg:mt-0 lg:w-1/2 lg:justify-center lg:p-12">
                <div className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-5 shadow-md sm:p-8 lg:space-y-6 lg:shadow-sm">
                    <div className="hidden space-y-1.5 lg:block">
                        <h2 className="font-display text-2xl font-bold text-foreground">
                            Masuk ke Akun Anda
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Masuk untuk mengakses dashboard sesuai peran Anda.
                        </p>
                    </div>

                    {error && (
                        <div
                            role="alert"
                            className="rounded-lg border border-destructive/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-destructive"
                        >
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="identifier">
                                Email atau Nomor Telepon
                            </Label>
                            <Input
                                id="identifier"
                                type="text"
                                autoComplete="username"
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                placeholder="nama@email.com atau 0812..."
                                className="min-h-[44px]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password">Kata Sandi</Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    placeholder="Masukkan kata sandi"
                                    className="min-h-[44px] pr-11"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showPassword
                                            ? 'Sembunyikan kata sandi'
                                            : 'Tampilkan kata sandi'
                                    }
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-2 text-muted-foreground hover:text-foreground"
                                >
                                    {showPassword ? (
                                        <EyeOff
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Eye
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember-me"
                                checked={rememberMe}
                                onCheckedChange={(checked) =>
                                    setRememberMe(checked === true)
                                }
                            />
                            <Label
                                htmlFor="remember-me"
                                className="text-xs font-normal text-muted-foreground"
                            >
                                Ingat saya di perangkat ini
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            disabled={submitting}
                            className="min-h-[44px] w-full bg-primary font-semibold text-primary-foreground hover:bg-primary-hover"
                        >
                            {submitting ? 'Memproses...' : 'Masuk'}
                        </Button>
                    </form>

                    {/* Demo Role Quick Fill */}
                    <div className="space-y-2 rounded-xl border border-border bg-surface-dim p-3.5">
                        <p className="text-[11px] font-semibold text-muted-foreground">
                            Akun Demo Pengembangan (kata sandi:{' '}
                            <code>password</code>):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {DEMO_ACCOUNTS.map((acc) => (
                                <button
                                    key={acc.email}
                                    type="button"
                                    onClick={() => {
                                        setIdentifier(acc.email);
                                        setPassword('password');
                                    }}
                                    className="rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary hover:text-primary"
                                >
                                    {acc.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-4 text-center text-xs text-muted-foreground">
                        <p>
                            Ingin melapor tanpa akun?{' '}
                            <Link
                                to="/buat-laporan"
                                className="font-semibold text-secondary hover:underline"
                            >
                                Lapor secara Anonim
                            </Link>
                        </p>
                    </div>
                </div>

                {/* Mobile 3 Compact Trust Badges & Footer (mirrors masuk_mobile_laporin) */}
                <div className="mt-5 w-full max-w-md space-y-4 lg:hidden">
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3">
                            <ShieldCheck
                                className="size-5 text-primary"
                                aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-foreground">
                                Transparan
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3">
                            <Zap
                                className="size-5 text-primary"
                                aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-foreground">
                                Cepat
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3">
                            <Shield
                                className="size-5 text-primary"
                                aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-foreground">
                                Anonim
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
                        <span>
                            © {new Date().getFullYear()} Laporin+ Makassar
                        </span>
                        <a
                            href="tel:112"
                            className="font-semibold text-destructive hover:underline"
                        >
                            Darurat: 112
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
}
