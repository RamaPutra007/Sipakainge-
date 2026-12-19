import {
    Bot,
    Menu,
    MessageCircle,
    PlusCircle,
    Send,
    ShieldCheck,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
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
    whatsappBotUrl = '#bot-wa',
    telegramBotUrl = '#bot-telegram',
}: PublicLayoutProps) {
    const { pathname } = useLocation();
    const { user } = useAuth();
    const [botMenuOpen, setBotMenuOpen] = useState(false);

    const isAuthenticated = isAuthenticatedProp ?? Boolean(user);
    const dashboardHref = getDashboardPathForRole(user?.role);

    return (
        <div className="flex min-h-screen flex-col bg-surface-neutral text-foreground antialiased">
            {/* Top Navbar */}
            <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/95 shadow-sm backdrop-blur">
                <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 md:px-6">
                    {/* Brand */}
                    <Link
                        to="/"
                        className="flex items-center gap-2.5 rounded-lg px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <ShieldCheck className="size-5" aria-hidden="true" />
                        </div>
                        <span className="font-display text-xl font-bold tracking-tight text-primary">
                            Laporin+
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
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

                    {/* Trailing Actions */}
                    <div className="flex items-center gap-2.5">
                        <Button
                            asChild
                            variant="outline"
                            className="hidden min-h-[44px] border-primary text-primary hover:bg-primary/5 sm:inline-flex"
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

                        {/* Mobile Menu */}
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Buka menu navigasi"
                                    className="size-11 md:hidden"
                                >
                                    <Menu className="size-5" aria-hidden="true" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="right" className="w-72">
                                <SheetHeader>
                                    <SheetTitle className="flex items-center gap-2 font-display text-primary">
                                        <ShieldCheck
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                        <span>Laporin+</span>
                                    </SheetTitle>
                                </SheetHeader>
                                <nav
                                    aria-label="Navigasi Mobile"
                                    className="mt-6 flex flex-col gap-1"
                                >
                                    {PUBLIC_NAV_ITEMS.map((item) => {
                                        const active = pathname === item.href;

                                        return (
                                            <Link
                                                key={item.href}
                                                to={item.href}
                                                className={cn(
                                                    'flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors',
                                                    active
                                                        ? 'bg-primary/10 font-semibold text-primary'
                                                        : 'text-foreground hover:bg-surface-container',
                                                )}
                                            >
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                    <div className="mt-4 border-t border-border pt-4">
                                        <Link
                                            to={
                                                isAuthenticated
                                                    ? dashboardHref
                                                    : '/masuk'
                                            }
                                            className="flex min-h-[44px] items-center justify-center rounded-lg border border-primary text-sm font-semibold text-primary hover:bg-primary/5"
                                        >
                                            {isAuthenticated
                                                ? 'Dashboard'
                                                : 'Masuk ke Akun'}
                                        </Link>
                                    </div>
                                </nav>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">{children}</main>

            {/* Footer */}
            <footer className="border-t border-border bg-background">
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
            <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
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
                    aria-controls="bot-widget-menu"
                    aria-expanded={botMenuOpen}
                    onClick={() => setBotMenuOpen((prev) => !prev)}
                    className="min-h-[48px] gap-2.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg hover:bg-primary-hover"
                >
                    <Bot className="size-5" aria-hidden="true" />
                    <span>Lapor via Bot</span>
                </Button>
            </div>
        </div>
    );
}
