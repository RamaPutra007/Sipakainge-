import {
    Bell,
    Bot,
    History,
    Home,
    LogIn,
    LogOut,
    MapPin,
    MessageCircle,
    Plus,
    PlusCircle,
    Search,
    Send,
    ShieldCheck,
    User,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogoutDialog } from '@/components/features/logout-dialog';
import { Button } from '@/components/ui/button';
import { getDashboardPathForRole, useAuth } from '@/contexts/auth-context';
import { cn } from '@/lib/utils';

type NavItem = {
    label: string;
    href: string;
};

const PUBLIC_NAV_ITEMS: NavItem[] = [
    { label: 'Beranda', href: '/' },
    { label: 'Lacak Laporan', href: '/lacak' },
    { label: 'Peta Kejadian', href: '/peta' },
    { label: 'Statistik Transparansi', href: '/statistik' },
    { label: 'Panduan & FAQ', href: '/panduan' },
];

type PublicLayoutProps = PropsWithChildren<{
    isAuthenticated?: boolean;
    whatsappBotUrl?: string;
    telegramBotUrl?: string;
}>;

export default function PublicLayout({
    children,
    isAuthenticated: isAuthenticatedProp,
    whatsappBotUrl = import.meta.env.VITE_WHATSAPP_BOT_URL ||
        'https://wa.me/62882022131402?text=Lapor',
    telegramBotUrl = import.meta.env.VITE_TELEGRAM_BOT_URL || '/panduan',
}: PublicLayoutProps) {
    const { pathname, search } = useLocation();
    const { user } = useAuth();
    const [botMenuOpen, setBotMenuOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const isCitizen =
        Boolean(isAuthenticatedProp ?? user) &&
        (!user?.role || user.role === 'citizen');

    useEffect(() => {
        const isEditableTarget = (target: EventTarget | null): boolean => {
            if (!(target instanceof HTMLElement)) {
                return false;
            }
            if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
                return true;
            }
            if (target.tagName === 'INPUT') {
                const inputType = (target as HTMLInputElement).type;
                return ![
                    'checkbox',
                    'radio',
                    'button',
                    'submit',
                    'reset',
                    'file',
                ].includes(inputType);
            }
            return target.isContentEditable;
        };

        const handleFocusIn = (e: FocusEvent) => {
            if (isEditableTarget(e.target)) {
                setBotMenuOpen(false);
                if (window.innerWidth < 768 && e.target instanceof HTMLElement) {
                    const el = e.target;
                    window.setTimeout(() => {
                        el.scrollIntoView({
                            block: 'center',
                            behavior: 'smooth',
                        });
                    }, 150);
                }
            }
        };

        document.addEventListener('focusin', handleFocusIn);
        return () => {
            document.removeEventListener('focusin', handleFocusIn);
        };
    }, []);

    const isAuthenticated = isAuthenticatedProp ?? Boolean(user);
    const dashboardHref = getDashboardPathForRole(user?.role);

    return (
        <div className="flex min-h-screen flex-col bg-surface-neutral text-foreground antialiased">
            {/* Top Navbar */}
            <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/95 shadow-sm backdrop-blur">
                <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 md:px-6">
                    {/* Brand */}
                    <Link
                        to={isAuthenticated ? dashboardHref : '/'}
                        className="flex items-center gap-2.5 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <ShieldCheck className="size-5" aria-hidden="true" />
                        </div>
                        <span className="font-display text-xl font-bold tracking-tight text-primary">
                            Laporin+
                        </span>
                    </Link>

                    {/* Desktop Navigation (Guest / Homepage only) */}
                    {!isAuthenticated && (
                        <nav
                            aria-label="Navigasi Utama"
                            className="hidden items-center gap-6 md:flex"
                        >
                            {PUBLIC_NAV_ITEMS.map((item) => {
                                const active = pathname === item.href;

                                return (
                                    <Link
                                        key={item.href}
                                        to={item.href}
                                        className={cn(
                                            'flex min-h-[44px] items-center text-[15px] font-medium transition-colors',
                                            active
                                                ? 'border-b-2 border-primary font-semibold text-primary'
                                                : 'text-muted-foreground hover:text-primary',
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    )}

                    {/* Trailing Actions (Desktop) */}
                    <div className="hidden items-center gap-2.5 md:flex">
                        <Button
                            asChild
                            variant="outline"
                            className="min-h-[44px] border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/5"
                        >
                            <Link
                                to={isAuthenticated ? dashboardHref : '/masuk'}
                            >
                                {isAuthenticated ? 'Dashboard' : 'Masuk'}
                            </Link>
                        </Button>

                        <Button
                            asChild
                            className="min-h-[44px] gap-2 bg-[#FEA619] font-semibold text-[#2A1700] shadow-sm hover:bg-[#F59E0B]"
                        >
                            <Link to="/buat-laporan">
                                <PlusCircle
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Buat Laporan</span>
                            </Link>
                        </Button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">{children}</main>

            {/* Footer */}
            <footer className="border-t border-border bg-background pb-24 md:pb-0">
                <div className="mx-auto w-full max-w-[1200px] px-4 py-12 md:px-6">
                    <div className="grid gap-8 md:grid-cols-12">
                        <div className="space-y-3 md:col-span-5">
                            <Link
                                to="/"
                                className="inline-flex items-center gap-2.5"
                            >
                                <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <ShieldCheck
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </div>
                                <span className="font-display text-lg font-bold text-primary">
                                    Laporin+
                                </span>
                            </Link>
                            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                                Platform pengaduan publik terintegrasi Pemerintah
                                Kota Makassar untuk mewujudkan kota yang lebih
                                nyaman, aman, dan transparan.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
                            <div className="space-y-2.5">
                                <h4 className="font-display text-sm font-semibold text-foreground">
                                    Navigasi
                                </h4>
                                <ul className="space-y-2 text-sm">
                                    <li>
                                        <Link
                                            to="/"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Beranda
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            to="/buat-laporan"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Buat Laporan
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            to="/lacak"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Lacak Laporan
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            to="/peta"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Peta Kejadian
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-2.5">
                                <h4 className="font-display text-sm font-semibold text-foreground">
                                    Informasi
                                </h4>
                                <ul className="space-y-2 text-sm">
                                    <li>
                                        <Link
                                            to="/statistik"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Statistik Transparansi
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            to="/panduan"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Panduan &amp; FAQ
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            to="/panduan#privasi"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Privasi Pelapor Anonim
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            <div className="col-span-2 space-y-2.5 sm:col-span-1">
                                <h4 className="font-display text-sm font-semibold text-foreground">
                                    Kanal Cepat
                                </h4>
                                <ul className="space-y-2 text-sm">
                                    <li>
                                        <a
                                            href={whatsappBotUrl}
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Bot WhatsApp
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href={telegramBotUrl}
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            Bot Telegram
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="mailto:laporinplus@gmail.com"
                                            className="text-muted-foreground transition-colors hover:text-primary"
                                        >
                                            laporinplus@gmail.com
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="tel:112"
                                            className="font-semibold text-destructive hover:underline"
                                        >
                                            Layanan Darurat 112
                                        </a>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
                        <p>
                            © {new Date().getFullYear()} Laporin+ Kota Makassar
                            • Sipakainge&apos;
                        </p>
                    </div>
                </div>
            </footer>

            {/* Floating Action Widget: Lapor via Bot */}
            <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
                {botMenuOpen && (
                    <div
                        id="bot-widget-menu"
                        className="w-64 space-y-1.5 rounded-xl border border-border bg-background p-3 shadow-xl"
                    >
                        <p className="px-2 pt-1 text-xs font-medium text-muted-foreground">
                            Pilih Kanal Bot Resmi:
                        </p>
                        <a
                            href={whatsappBotUrl}
                            className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container"
                        >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <MessageCircle
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span>Bot WhatsApp</span>
                        </a>
                        <a
                            href={telegramBotUrl}
                            className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container"
                        >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary">
                                <Send className="size-4" aria-hidden="true" />
                            </span>
                            <span>Bot Telegram</span>
                        </a>
                    </div>
                )}

                <Button
                    type="button"
                    aria-label="Lapor via Bot"
                    aria-controls="bot-widget-menu"
                    aria-expanded={botMenuOpen}
                    onClick={() => setBotMenuOpen((prev) => !prev)}
                    className="size-12 rounded-full bg-primary p-0 text-primary-foreground shadow-lg hover:bg-primary-hover md:h-auto md:w-auto md:min-h-[48px] md:gap-2.5 md:px-5 md:text-sm"
                >
                    <Bot className="size-5" aria-hidden="true" />
                    <span className="hidden md:inline">Lapor via Bot</span>
                </Button>
            </div>

            {/* Mobile Bottom Navigation Bar */}
            <nav
                aria-label="Navigasi Bawah Mobile"
                className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-md md:hidden"
            >
                {isCitizen ? (
                    <div className="mx-auto grid h-16 max-w-[430px] grid-cols-4 items-center px-1">
                        {[
                            {
                                label: 'Beranda',
                                href: '/dashboard',
                                icon: Home,
                            },
                            {
                                label: 'Riwayat',
                                href: '/dashboard?tab=laporan-saya',
                                icon: History,
                            },
                            {
                                label: 'Notifikasi',
                                href: '/dashboard?tab=notifikasi',
                                icon: Bell,
                            },
                            {
                                label: 'Profil',
                                href: '/dashboard?tab=profil',
                                icon: User,
                            },
                        ].map((item) => {
                            const Icon = item.icon;
                            const currentFull = `${pathname}${search}`;
                            const active = item.href.includes('?')
                                ? currentFull === item.href
                                : pathname === item.href && search === '';

                            return (
                                <Link
                                    key={item.href}
                                    to={item.href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                        active
                                            ? 'font-semibold text-primary'
                                            : 'text-muted-foreground hover:text-primary',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'flex items-center justify-center rounded-full px-3 py-0.5',
                                            active &&
                                                'bg-primary/10 text-primary',
                                        )}
                                    >
                                        <Icon
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="text-[11px] leading-tight">
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                <div className="mx-auto grid h-16 max-w-[430px] grid-cols-5 items-center px-1">
                    <Link
                        to="/"
                        aria-current={pathname === '/' ? 'page' : undefined}
                        className={cn(
                            'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                            pathname === '/'
                                ? 'font-semibold text-primary'
                                : 'text-muted-foreground hover:text-primary',
                        )}
                    >
                        <span
                            className={cn(
                                'flex items-center justify-center rounded-full px-3 py-0.5',
                                pathname === '/' && 'bg-primary/10 text-primary',
                            )}
                        >
                            <Home className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-[11px] leading-tight">
                            Beranda
                        </span>
                    </Link>

                    <Link
                        to="/peta"
                        aria-current={pathname === '/peta' ? 'page' : undefined}
                        className={cn(
                            'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                            pathname === '/peta'
                                ? 'font-semibold text-primary'
                                : 'text-muted-foreground hover:text-primary',
                        )}
                    >
                        <span
                            className={cn(
                                'flex items-center justify-center rounded-full px-3 py-0.5',
                                pathname === '/peta' &&
                                    'bg-primary/10 text-primary',
                            )}
                        >
                            <MapPin className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-[11px] font-medium leading-tight">
                            Peta
                        </span>
                    </Link>

                    <Link
                        to="/buat-laporan"
                        aria-current={
                            pathname === '/buat-laporan' ? 'page' : undefined
                        }
                        className="-mt-4 flex min-h-[44px] flex-col items-center justify-center gap-0.5"
                    >
                        <span className="flex size-12 items-center justify-center rounded-full border-4 border-background bg-[#FEA619] text-[#2A1700] shadow-md transition-transform active:scale-95">
                            <Plus className="size-6" aria-hidden="true" />
                        </span>
                        <span className="text-[11px] font-semibold leading-tight text-foreground">
                            Lapor
                        </span>
                    </Link>

                    <Link
                        to="/lacak"
                        aria-current={
                            pathname === '/lacak' ? 'page' : undefined
                        }
                        className={cn(
                            'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                            pathname === '/lacak'
                                ? 'font-semibold text-primary'
                                : 'text-muted-foreground hover:text-primary',
                        )}
                    >
                        <span
                            className={cn(
                                'flex items-center justify-center rounded-full px-3 py-0.5',
                                pathname === '/lacak' &&
                                    'bg-primary/10 text-primary',
                            )}
                        >
                            <Search className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-[11px] font-medium leading-tight">
                            Lacak
                        </span>
                    </Link>

                    {isAuthenticated && pathname === dashboardHref ? (
                        <button
                            type="button"
                            onClick={() => setLogoutOpen(true)}
                            className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-destructive transition-colors hover:opacity-80"
                        >
                            <LogOut className="size-5" aria-hidden="true" />
                            <span className="text-[11px] font-medium leading-tight">
                                Keluar
                            </span>
                        </button>
                    ) : (
                        <Link
                            to={isAuthenticated ? dashboardHref : '/masuk'}
                            aria-current={
                                pathname ===
                                (isAuthenticated ? dashboardHref : '/masuk')
                                    ? 'page'
                                    : undefined
                            }
                            className={cn(
                                'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                pathname ===
                                    (isAuthenticated ? dashboardHref : '/masuk')
                                    ? 'font-semibold text-primary'
                                    : 'text-muted-foreground hover:text-primary',
                            )}
                        >
                            <span
                                className={cn(
                                    'flex items-center justify-center rounded-full px-3 py-0.5',
                                    pathname ===
                                        (isAuthenticated
                                            ? dashboardHref
                                            : '/masuk') &&
                                        'bg-primary/10 text-primary',
                                )}
                            >
                                <LogIn className="size-5" aria-hidden="true" />
                            </span>
                            <span className="text-[11px] font-medium leading-tight">
                                {isAuthenticated ? 'Dashboard' : 'Masuk'}
                            </span>
                        </Link>
                    )}
                </div>
                )}
            </nav>

            <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
        </div>
    );
}
