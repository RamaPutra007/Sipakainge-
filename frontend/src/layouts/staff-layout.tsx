import {
    Activity,
    BarChart3,
    Bell,
    Building2,
    ClipboardList,
    Copy,
    FileText,
    LayoutDashboard,
    LogOut,
    MapPin,
    Plug,
    Search,
    Settings,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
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
    role: Exclude<RoleName, 'citizen'>;
    userName?: string;
}>;

const ROLE_LABELS: Record<Exclude<RoleName, 'citizen'>, string> = {
    officer: 'Petugas Lapangan',
    admin: 'Admin Pengaduan',
    super_admin: 'Super Admin',
};

type StaffMenuItem = {
    label: string;
    href: string;
    icon: typeof ClipboardList;
};

const ROLE_MENUS: Record<Exclude<RoleName, 'citizen'>, StaffMenuItem[]> = {
    officer: [
        {
            label: 'Dashboard Petugas',
            href: '/officer',
            icon: LayoutDashboard,
        },
        {
            label: 'Tugas Saya',
            href: '/officer?tab=tugas-saya',
            icon: ClipboardList,
        },
        {
            label: 'Detail Penanganan',
            href: '/officer?tab=detail-penanganan',
            icon: FileText,
        },
        {
            label: 'Peta Tugas',
            href: '/peta',
            icon: MapPin,
        },
        {
            label: 'Notifikasi',
            href: '/officer?tab=notifikasi',
            icon: Bell,
        },
    ],
    admin: [
        {
            label: 'Dashboard Admin',
            href: '/admin',
            icon: LayoutDashboard,
        },
        {
            label: 'Semua Laporan',
            href: '/admin?tab=semua-laporan',
            icon: FileText,
        },
        {
            label: 'Distribusi',
            href: '/admin?tab=distribusi',
            icon: Building2,
        },
        {
            label: 'Duplikat',
            href: '/admin?tab=duplikat',
            icon: Copy,
        },
        {
            label: 'Kelola Petugas',
            href: '/admin?tab=kelola-petugas',
            icon: UserCheck,
        },
        {
            label: 'Kelola Kategori/Instansi',
            href: '/admin?tab=kategori-instansi',
            icon: Settings,
        },
        {
            label: 'Audit Log',
            href: '/admin?tab=audit-log',
            icon: Activity,
        },
    ],
    super_admin: [
        {
            label: 'Dashboard Super Admin',
            href: '/superadmin',
            icon: LayoutDashboard,
        },
        {
            label: 'Kelola Admin dan Hak Akses',
            href: '/superadmin?tab=kelola-admin',
            icon: Users,
        },
        {
            label: 'Konfigurasi Sistem',
            href: '/superadmin?tab=konfigurasi-sistem',
            icon: Settings,
        },
        {
            label: 'Integrasi',
            href: '/superadmin?tab=integrasi',
            icon: Plug,
        },
        {
            label: 'Keamanan dan Aktivitas',
            href: '/superadmin?tab=keamanan-aktivitas',
            icon: ShieldCheck,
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
    const effectiveRole =
        user?.role && user.role !== 'citizen' ? user.role : role;
    const displayName = user?.name ?? userName ?? 'Staf Laporin+';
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

            {/* Mobile Bottom Navigation Bar for Staff Roles */}
            <nav
                aria-label={`Navigasi Bawah ${ROLE_LABELS[effectiveRole]}`}
                className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur-md lg:hidden"
            >
                <div className="mx-auto grid h-16 max-w-[430px] grid-cols-4 items-center px-1">
                    {effectiveRole === 'officer' && (
                        <>
                            <Link
                                to="/officer"
                                aria-current={
                                    pathname === '/officer' ? 'page' : undefined
                                }
                                className={cn(
                                    'flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors',
                                    pathname === '/officer'
                                        ? 'font-semibold text-primary'
                                        : 'text-muted-foreground hover:text-primary',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex items-center justify-center rounded-full px-3 py-0.5',
                                        pathname === '/officer' &&
                                            'bg-primary/10 text-primary',
                                    )}
                                >
                                    <ClipboardList
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-[11px] leading-tight">
                                    Tugas
                                </span>
                            </Link>
                            <Link
                                to="/peta"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <MapPin className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Peta
                                </span>
                            </Link>
                            <Link
                                to="/lacak"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <Search className="size-5" aria-hidden="true" />
                                <span className="text-[11px] font-medium leading-tight">
                                    Lacak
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
                                    <BarChart3
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                </span>
                                <span className="text-[11px] leading-tight">
                                    Antrean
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
                            <Link
                                to="/admin?tab=audit-log"
                                className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                            >
                                <Activity
                                    className="size-5"
                                    aria-hidden="true"
                                />
                                <span className="text-[11px] font-medium leading-tight">
                                    Audit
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
                </div>
            </nav>

            <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
        </div>
    );
}
