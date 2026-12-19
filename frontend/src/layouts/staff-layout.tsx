import {
    BarChart3,
    Bell,
    BookOpen,
    Building2,
    CheckCircle2,
    ClipboardList,
    FileText,
    Globe,
    History,
    Home,
    Inbox,
    LayoutDashboard,
    LogOut,
    Map,
    MapPin,
    Plus,
    PlusCircle,
    Search,
    Settings,
    ShieldAlert,
    ShieldCheck,
    User,
    Users,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogoutDialog } from '@/components/features/logout-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/auth-context';
import type { RoleName } from '@/types';

type StaffLayoutProps = PropsWithChildren<{
    role: RoleName;
    userName?: string;
}>;

const ROLE_LABELS: Record<RoleName, string> = {
    citizen: 'Masyarakat',
    officer: 'Petugas Lapangan',
    admin: 'Admin Pengaduan',
    super_admin: 'Super Admin',
};

type StaffMenuItem = {
    label: string;
    href: string;
    icon: typeof ClipboardList;
};

const ROLE_MENUS: Record<RoleName, StaffMenuItem[]> = {
    citizen: [
        {
            label: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
        },
        {
            label: 'Buat Laporan',
            href: '/buat-laporan',
            icon: PlusCircle,
        },
        {
            label: 'Laporan Saya',
            href: '/dashboard?tab=laporan-saya',
            icon: FileText,
        },
        {
            label: 'Detail Laporan',
            href: '/lacak',
            icon: Search,
        },
        {
            label: 'Peta Kejadian',
            href: '/dashboard?tab=peta',
            icon: MapPin,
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
    ],
    officer: [
        {
            label: 'Tugas Saya',
            href: '/officer',
            icon: ClipboardList,
        },
        {
            label: 'Peta Rute',
            href: '/officer?tab=peta',
            icon: Map,
        },
        {
            label: 'Riwayat Selesai',
            href: '/officer?tab=riwayat',
            icon: CheckCircle2,
        },
        {
            label: 'Panduan Lapangan',
            href: '/officer?tab=panduan',
            icon: BookOpen,
        },
    ],
    admin: [
        {
            label: 'Dasbor',
            href: '/admin',
            icon: LayoutDashboard,
        },
        {
            label: 'Laporan Masuk',
            href: '/admin?tab=laporan-masuk',
            icon: Inbox,
        },
        {
            label: 'Peta Wilayah',
            href: '/admin?tab=peta',
            icon: MapPin,
        },
        {
            label: 'Analitik',
            href: '/admin?tab=analitik',
            icon: BarChart3,
        },
        {
            label: 'Pengaturan',
            href: '/admin?tab=pengaturan',
            icon: Settings,
        },
    ],
    super_admin: [
        {
            label: 'Overview Wilayah',
            href: '/superadmin',
            icon: Globe,
        },
        {
            label: 'Manajemen Instansi',
            href: '/superadmin?tab=instansi',
            icon: Building2,
        },
        {
            label: 'Manajemen Pengguna dan Role',
            href: '/superadmin?tab=pengguna-role',
            icon: Users,
        },
        {
            label: 'Semua Laporan',
            href: '/superadmin?tab=semua-laporan',
            icon: FileText,
        },
        {
            label: 'Analitik dan Performa',
            href: '/superadmin?tab=analitik',
            icon: BarChart3,
        },
        {
            label: 'Log Aktivitas',
            href: '/superadmin?tab=log-aktivitas',
            icon: History,
        },
        {
            label: 'Konfigurasi Sistem',
            href: '/superadmin?tab=konfigurasi',
            icon: Settings,
        },
    ],
};

export default function StaffLayout({
    children,
    role,
    userName,
}: StaffLayoutProps) {
    const { pathname, search } = useLocation();
    const { user } = useAuth();
    const [logoutOpen, setLogoutOpen] = useState(false);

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
            if (
                isEditableTarget(e.target) &&
                window.innerWidth < 1024 &&
                e.target instanceof HTMLElement
            ) {
                const el = e.target;
                window.setTimeout(() => {
                    el.scrollIntoView({
                        block: 'center',
                        behavior: 'smooth',
                    });
                }, 150);
            }
        };

        document.addEventListener('focusin', handleFocusIn);
        return () => {
            document.removeEventListener('focusin', handleFocusIn);
        };
    }, []);
    const effectiveRole = user?.role ?? role;
    const displayName = user?.name ?? userName ?? 'Pengguna Laporin+';
    const visibleLinks = ROLE_MENUS[effectiveRole];

    const sidebarNav = (
        <nav aria-label="Navigasi Staf" className="flex flex-col gap-1">
            {visibleLinks.map((item) => {
                const Icon = item.icon;
                const currentFull = `${pathname}${search}`;
                const active = item.href.includes('?')
                    ? currentFull === item.href
                    : pathname === item.href && search === '';

                return (
                    <Link
                        key={item.href}
                        to={item.href}
                        className={cn(
                            'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                            active
                                ? 'bg-primary text-primary-foreground'
                                : 'text-foreground hover:bg-surface-container',
                        )}
                    >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );

    const sidebarFooter = (
        <div className="space-y-3 border-t border-border pt-4">
            <div className="px-2">
                <p className="truncate text-xs font-semibold text-foreground">
                    {displayName}
                </p>
                <p className="text-[11px] text-muted-foreground">
                    {ROLE_LABELS[effectiveRole]}
                </p>
            </div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLogoutOpen(true)}
                className="w-full justify-start gap-2 text-destructive hover:text-destructive"
            >
                <LogOut className="size-4" aria-hidden="true" />
                <span>Keluar</span>
            </Button>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-surface-neutral text-foreground antialiased">
            {/* Desktop Sidebar */}
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-border bg-background lg:flex">
                <div>
                    <div className="flex h-16 items-center border-b border-border px-4">
                        <Link to="/" className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                <ShieldCheck
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </div>
                            <div>
                                <span className="block font-display text-lg font-bold leading-none text-primary">
                                    Laporin+
                                </span>
                                <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground">
                                    Portal Staf
                                </span>
                            </div>
                        </Link>
                    </div>

                    <div className="p-3">{sidebarNav}</div>
                </div>

                <div className="p-4">{sidebarFooter}</div>
            </aside>

            {/* Main Area */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:px-8">
                    <div className="flex items-center gap-3">
                        <Link
                            to="/"
                            className="flex items-center gap-2 lg:hidden"
                        >
                            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                <ShieldCheck
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </div>
                            <span className="font-display text-base font-bold text-primary">
                                Laporin+
                            </span>
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            <Users className="size-3.5" aria-hidden="true" />
                            <span>{ROLE_LABELS[effectiveRole]}</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <ShieldAlert
                            className="size-4 text-primary"
                            aria-hidden="true"
                        />
                        <span className="hidden sm:inline">
                            Identitas pelapor anonim terlindungi
                        </span>
                    </div>
                </header>

                <main className="flex-1 p-4 pb-24 md:p-8 lg:pb-8">
                    {children}
                </main>
            </div>

            {/* Mobile Bottom Navigation Bar */}
            <nav
                aria-label={`Navigasi Bawah ${ROLE_LABELS[effectiveRole]}`}
                className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
            >
                <div
                    className={cn(
                        'mx-auto grid h-16 max-w-[430px] items-center px-1',
                        effectiveRole === 'citizen'
                            ? 'grid-cols-5'
                            : 'grid-cols-4',
                    )}
                >
                    {effectiveRole === 'citizen' && (
                        <>
                            <Link
                                to="/dashboard"
                                aria-current={
                                    pathname === '/dashboard' && !search
                                        ? 'page'
                                        : undefined
                                }
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    pathname === '/dashboard' && !search
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <Home className="size-5" aria-hidden="true" />
                                <span className="text-[11px] leading-tight">
                                    Beranda
                                </span>
                            </Link>
                            <Link
                                to="/dashboard?tab=peta"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=peta')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <MapPin className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Peta
                                </span>
                            </Link>
                            <Link
                                to="/buat-laporan"
                                className="flex flex-col items-center justify-center gap-0.5"
                            >
                                <span className="-mt-4 flex size-11 items-center justify-center rounded-full bg-[#FEA619] text-[#2A1700] shadow-md">
                                    <Plus className="size-5" aria-hidden="true" />
                                </span>
                                <span className="text-[11px] font-semibold text-foreground">
                                    Lapor
                                </span>
                            </Link>
                            <Link
                                to="/dashboard?tab=laporan-saya"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=laporan-saya')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <FileText
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Laporan
                                </span>
                            </Link>
                            <Link
                                to="/dashboard?tab=profil"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=profil')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <User className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Profil
                                </span>
                            </Link>
                        </>
                    )}
                    {effectiveRole === 'officer' && (
                        <>
                            <Link
                                to="/officer"
                                aria-current={
                                    pathname === '/officer' && !search
                                        ? 'page'
                                        : undefined
                                }
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    pathname === '/officer' && !search
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full px-3 py-0.5',
                                        pathname === '/officer' &&
                                            !search &&
                                            'bg-primary/10 text-primary',
                                    )}
                                >
                                    <ClipboardList
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-[11px] leading-tight">
                                    Tugas Saya
                                </span>
                            </Link>
                            <Link
                                to="/officer?tab=peta"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=peta')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <Map className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Peta Wilayah
                                </span>
                            </Link>
                            <Link
                                to="/officer?tab=riwayat"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=riwayat')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <History
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Riwayat
                                </span>
                            </Link>
                            <Link
                                to="/officer?tab=profil"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=profil')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <User className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Profil
                                </span>
                            </Link>
                        </>
                    )}

                    {effectiveRole === 'admin' && (
                        <>
                            <Link
                                to="/admin"
                                aria-current={
                                    pathname === '/admin' ? 'page' : undefined
                                }
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    pathname === '/admin'
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full px-3 py-0.5',
                                        pathname === '/admin' &&
                                            'bg-primary/10 text-primary',
                                    )}
                                >
                                    <LayoutDashboard
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-[11px] leading-tight">
                                    Dasbor
                                </span>
                            </Link>
                            <Link
                                to="/admin?tab=laporan-masuk"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <Inbox
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Laporan
                                </span>
                            </Link>
                            <Link
                                to="/admin?tab=peta"
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    search.includes('tab=peta')
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <MapPin
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Peta
                                </span>
                            </Link>
                        </>
                    )}

                    {effectiveRole === 'super_admin' && (
                        <>
                            <Link
                                to="/superadmin"
                                aria-current={
                                    pathname === '/superadmin'
                                        ? 'page'
                                        : undefined
                                }
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    pathname === '/superadmin'
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full px-3 py-0.5',
                                        pathname === '/superadmin' &&
                                            'bg-primary/10 text-primary',
                                    )}
                                >
                                    <Settings
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-[11px] leading-tight">
                                    Ringkasan
                                </span>
                            </Link>
                            <Link
                                to="/admin"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <BarChart3
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Admin
                                </span>
                            </Link>
                            <Link
                                to="/officer"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <ClipboardList
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Petugas
                                </span>
                            </Link>
                        </>
                    )}

                    {effectiveRole !== 'officer' &&
                        effectiveRole !== 'citizen' && (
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
                    )}
                </div>
            </nav>

            <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
        </div>
    );
}
