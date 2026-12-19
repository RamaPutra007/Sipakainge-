import axios from 'axios';
import {
    ArrowRight,
    Building2,
    CheckCircle2,
    ChevronRight,
    ClipboardList,
    Lock,
    Pencil,
    Search,
    Server,
    Settings,
    Trash2,
    TrendingUp,
    UserPlus,
    Users,
    Wifi,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ComplaintBadge } from '@/components/features/complaint-badge';
import { ErrorState, LoadingState } from '@/components/features/state-feedback';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/auth-context';
import StaffLayout from '@/layouts/staff-layout';
import { formatIndonesianDateTime } from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import {
    createDepartment,
    createStaffUser,
    deleteStaffUser,
    fetchSuperAdminDashboard,
    setTelegramWebhook,
    simulateBotMessage,
    testSuperAdminIntegration,
    updateStaffUser,
    updateSuperAdminIntegrations,
    updateSystemSettings,
    type IntegrationItem,
    type StaffUserItem,
    type SuperAdminDashboardData,
} from '@/services/dashboard-service';

export default function SuperAdminDashboardPage() {
    const { user: currentUser } = useAuth();
    const [searchParams] = useSearchParams();
    const activeTab = searchParams.get('tab');
    const [data, setData] = useState<SuperAdminDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [selectedIntegration, setSelectedIntegration] =
        useState<IntegrationItem | null>(null);
    const [formValues, setFormValues] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{
        ok: boolean;
        message: string;
    } | null>(null);
    const [publicWebhookUrl, setPublicWebhookUrl] = useState('');
    const [settingWebhook, setSettingWebhook] = useState(false);
    const [simMessage, setSimMessage] = useState('Halo');
    const [simReply, setSimReply] = useState<string | null>(null);
    const [simulating, setSimulating] = useState(false);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [newStaffName, setNewStaffName] = useState('');
    const [newStaffEmail, setNewStaffEmail] = useState('');
    const [newStaffPhone, setNewStaffPhone] = useState('');
    const [newStaffPassword, setNewStaffPassword] = useState('');
    const [newStaffRole, setNewStaffRole] = useState<
        'super_admin' | 'admin' | 'officer' | 'citizen'
    >('officer');
    const [newStaffDeptId, setNewStaffDeptId] = useState<string>('none');
    const [creatingStaff, setCreatingStaff] = useState(false);
    const [userRoleFilter, setUserRoleFilter] = useState<
        'all' | 'super_admin' | 'admin' | 'officer' | 'citizen'
    >('all');
    const [userSearch, setUserSearch] = useState('');
    const [editingStaff, setEditingStaff] = useState<StaffUserItem | null>(
        null,
    );
    const [editStaffName, setEditStaffName] = useState('');
    const [editStaffEmail, setEditStaffEmail] = useState('');
    const [editStaffPhone, setEditStaffPhone] = useState('');
    const [editStaffPassword, setEditStaffPassword] = useState('');
    const [editStaffRole, setEditStaffRole] = useState<
        'super_admin' | 'admin' | 'officer' | 'citizen'
    >('officer');
    const [editStaffDeptId, setEditStaffDeptId] = useState<string>('none');
    const [editStaffActive, setEditStaffActive] = useState(true);
    const [updatingStaff, setUpdatingStaff] = useState(false);
    const [staffToDelete, setStaffToDelete] = useState<StaffUserItem | null>(
        null,
    );
    const [deletingStaff, setDeletingStaff] = useState(false);
    const [deptName, setDeptName] = useState('');
    const [deptCode, setDeptCode] = useState('');
    const [creatingDept, setCreatingDept] = useState(false);
    const [settingEdits, setSettingEdits] = useState<Record<string, string>>(
        {},
    );
    const [savingSettings, setSavingSettings] = useState(false);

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

    function openIntegrationModal(item: IntegrationItem) {
        setSelectedIntegration(item);
        setFormValues({});
        setTestResult(null);
        setSimReply(null);
    }

    async function handleSetTelegramWebhook() {
        setSettingWebhook(true);
        setTestResult(null);
        try {
            const result = await setTelegramWebhook(publicWebhookUrl.trim());
            setTestResult(result);
            toast.success(result.message);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const resData = err.response?.data as
                    | { data?: { ok: boolean; message: string } }
                    | undefined;
                const msg =
                    resData?.data?.message ??
                    'Gagal mengaktifkan webhook Telegram.';
                setTestResult({ ok: false, message: msg });
                toast.error(msg);
            }
        } finally {
            setSettingWebhook(false);
        }
    }

    async function handleSimulateBot() {
        if (
            !selectedIntegration ||
            (selectedIntegration.key !== 'whatsapp' &&
                selectedIntegration.key !== 'telegram') ||
            !simMessage.trim()
        ) {
            return;
        }
        setSimulating(true);
        try {
            const reply = await simulateBotMessage(
                selectedIntegration.key,
                simMessage.trim(),
            );
            setSimReply(reply);
        } catch {
            toast.error('Gagal mensimulasikan balasan bot.');
        } finally {
            setSimulating(false);
        }
    }

    async function handleSaveConfig(e: React.FormEvent) {
        e.preventDefault();
        if (
            !selectedIntegration ||
            (selectedIntegration.key !== 'whatsapp' &&
                selectedIntegration.key !== 'telegram')
        ) {
            return;
        }
        setSaving(true);
        try {
            const msg = await updateSuperAdminIntegrations(
                selectedIntegration.key,
                formValues,
            );
            toast.success(msg);
            setFormValues({});
            await load();
            setSelectedIntegration(null);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal menyimpan konfigurasi.',
                );
            } else {
                toast.error('Gagal menyimpan konfigurasi.');
            }
        } finally {
            setSaving(false);
        }
    }

    async function handleTestConnection() {
        if (!selectedIntegration) {
            return;
        }
        setTesting(true);
        setTestResult(null);
        try {
            const result = await testSuperAdminIntegration(
                selectedIntegration.key,
            );
            setTestResult(result);
            if (result.ok) {
                toast.success(result.message);
            } else {
                toast.error(result.message);
            }
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const resData = err.response?.data as
                    | { data?: { ok: boolean; message: string } }
                    | undefined;
                const msg =
                    resData?.data?.message ??
                    'Gagal menguji koneksi integrasi.';
                setTestResult({ ok: false, message: msg });
                toast.error(msg);
            } else {
                setTestResult({
                    ok: false,
                    message: 'Gagal menguji koneksi integrasi.',
                });
                toast.error('Gagal menguji koneksi integrasi.');
            }
        } finally {
            setTesting(false);
        }
    }

    async function handleCreateStaff(e: React.FormEvent) {
        e.preventDefault();
        if (
            !newStaffName.trim() ||
            !newStaffEmail.trim() ||
            newStaffPassword.length < 8
        ) {
            toast.error(
                'Nama, email, dan kata sandi (minimal 8 karakter) wajib diisi.',
            );
            return;
        }
        setCreatingStaff(true);
        try {
            const created = await createStaffUser({
                name: newStaffName.trim(),
                email: newStaffEmail.trim(),
                phone: newStaffPhone.trim() || undefined,
                password: newStaffPassword,
                role: newStaffRole,
                department_id:
                    newStaffDeptId !== 'none' ? Number(newStaffDeptId) : null,
            });
            setData((prev) =>
                prev
                    ? {
                          ...prev,
                          staff_users: [created, ...prev.staff_users],
                          user_counts: {
                              ...prev.user_counts,
                              [created.role]:
                                  prev.user_counts[created.role] + 1,
                          },
                      }
                    : prev,
            );
            toast.success(
                `Akun ${created.name} (${created.role}) berhasil dibuat.`,
            );
            setCreateModalOpen(false);
            setNewStaffName('');
            setNewStaffEmail('');
            setNewStaffPhone('');
            setNewStaffPassword('');
            setNewStaffRole('officer');
            setNewStaffDeptId('none');
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal membuat akun pengguna.',
                );
            } else {
                toast.error('Gagal membuat akun pengguna.');
            }
        } finally {
            setCreatingStaff(false);
        }
    }

    function openEditModal(staff: StaffUserItem) {
        setEditingStaff(staff);
        setEditStaffName(staff.name);
        setEditStaffEmail(staff.email);
        setEditStaffPhone(staff.phone ?? '');
        setEditStaffPassword('');
        setEditStaffRole(staff.role);
        setEditStaffDeptId(
            staff.department?.id ? String(staff.department.id) : 'none',
        );
        setEditStaffActive(staff.is_active);
    }

    async function handleUpdateStaff(e: React.FormEvent) {
        e.preventDefault();
        if (!editingStaff) {
            return;
        }
        if (!editStaffName.trim() || !editStaffEmail.trim()) {
            toast.error('Nama dan email wajib diisi.');
            return;
        }
        if (editStaffPassword && editStaffPassword.length < 8) {
            toast.error('Kata sandi baru minimal 8 karakter.');
            return;
        }
        setUpdatingStaff(true);
        try {
            const updated = await updateStaffUser(editingStaff.id, {
                name: editStaffName.trim(),
                email: editStaffEmail.trim(),
                phone: editStaffPhone.trim() || null,
                password: editStaffPassword || undefined,
                role: editStaffRole,
                department_id:
                    editStaffDeptId !== 'none' ? Number(editStaffDeptId) : null,
                is_active: editStaffActive,
            });
            setData((prev) => {
                if (!prev) {
                    return prev;
                }
                const oldRole = editingStaff.role;
                const newRole = updated.role;
                const nextCounts = { ...prev.user_counts };
                if (oldRole !== newRole) {
                    nextCounts[oldRole] = Math.max(0, nextCounts[oldRole] - 1);
                    nextCounts[newRole] = nextCounts[newRole] + 1;
                }
                return {
                    ...prev,
                    staff_users: prev.staff_users.map((u) =>
                        u.id === updated.id ? updated : u,
                    ),
                    user_counts: nextCounts,
                };
            });
            toast.success(`Akun ${updated.name} berhasil diperbarui.`);
            setEditingStaff(null);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal memperbarui akun pengguna.',
                );
            } else {
                toast.error('Gagal memperbarui akun pengguna.');
            }
        } finally {
            setUpdatingStaff(false);
        }
    }

    async function handleDeleteStaff() {
        if (!staffToDelete) {
            return;
        }
        setDeletingStaff(true);
        try {
            await deleteStaffUser(staffToDelete.id);
            setData((prev) =>
                prev
                    ? {
                          ...prev,
                          staff_users: prev.staff_users.filter(
                              (u) => u.id !== staffToDelete.id,
                          ),
                          user_counts: {
                              ...prev.user_counts,
                              [staffToDelete.role]: Math.max(
                                  0,
                                  prev.user_counts[staffToDelete.role] - 1,
                              ),
                          },
                      }
                    : prev,
            );
            toast.success(`Akun ${staffToDelete.name} berhasil dihapus.`);
            setStaffToDelete(null);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal menghapus akun staf.',
                );
            } else {
                toast.error('Gagal menghapus akun staf.');
            }
        } finally {
            setDeletingStaff(false);
        }
    }

    async function handleCreateDepartment(e: React.FormEvent) {
        e.preventDefault();
        if (!deptName.trim() || !deptCode.trim()) {
            toast.error('Nama dan kode instansi wajib diisi.');
            return;
        }
        setCreatingDept(true);
        try {
            const created = await createDepartment({
                name: deptName.trim(),
                code: deptCode.trim().toUpperCase(),
            });
            setData((prev) =>
                prev
                    ? {
                          ...prev,
                          departments: [...prev.departments, created],
                      }
                    : prev,
            );
            setDeptName('');
            setDeptCode('');
            toast.success(`Instansi ${created.name} berhasil ditambahkan.`);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(
                    (err.response?.data as { message?: string } | undefined)
                        ?.message ?? 'Gagal menambahkan instansi.',
                );
            } else {
                toast.error('Gagal menambahkan instansi.');
            }
        } finally {
            setCreatingDept(false);
        }
    }

    async function handleSaveSystemSettings(e: React.FormEvent) {
        e.preventDefault();
        if (Object.keys(settingEdits).length === 0) {
            toast.info('Tidak ada perubahan konfigurasi untuk disimpan.');
            return;
        }
        setSavingSettings(true);
        try {
            const msg = await updateSystemSettings(settingEdits);
            toast.success(msg);
            setSettingEdits({});
            await load();
        } catch {
            toast.error('Gagal menyimpan konfigurasi sistem.');
        } finally {
            setSavingSettings(false);
        }
    }

    return (
        <StaffLayout role="super_admin">
            <div className="space-y-6">
                {activeTab !== null && (
                    <div>
                        <h1 className="font-display text-2xl font-bold text-foreground">
                            {activeTab === 'instansi'
                                ? 'Manajemen Instansi'
                                : activeTab === 'pengguna-role'
                                  ? 'Manajemen Pengguna dan Role'
                                  : activeTab === 'semua-laporan'
                                    ? 'Semua Laporan'
                                    : activeTab === 'analitik'
                                      ? 'Analitik dan Performa'
                                      : activeTab === 'log-aktivitas'
                                        ? 'Log Aktivitas'
                                        : 'Konfigurasi Sistem'}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kendali konfigurasi sistem, instansi, akun pengguna,
                            kinerja integrasi, dan aktivitas Kota Makassar.
                        </p>
                    </div>
                )}

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* Overview Wilayah (Default Dashboard) */}
                        {activeTab === null && (
                            <SuperAdminOverviewView data={data} />
                        )}

                        {/* User Role Counts & Staff Account Management */}
                        {activeTab === 'pengguna-role' && (
                            <div
                                id="kelola-admin"
                                className="scroll-mt-20 space-y-6"
                            >
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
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
                                            <CardContent className="flex items-center justify-between gap-2 p-3.5 sm:p-4">
                                                <div>
                                                    <p className="text-[11px] text-muted-foreground sm:text-xs">
                                                        {item.label}
                                                    </p>
                                                    <p className="font-display text-xl font-bold sm:text-2xl">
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

                                <Card className="border-border bg-card">
                                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <CardTitle className="font-display text-base">
                                                Kelola Semua Akun Pengguna
                                            </CardTitle>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Buat, edit role/instansi,
                                                aktifkan/nonaktifkan, atau hapus
                                                akun pengguna sistem.
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            onClick={() =>
                                                setCreateModalOpen(true)
                                            }
                                            className="min-h-[40px] gap-2 bg-primary text-primary-foreground hover:bg-primary-hover"
                                        >
                                            <UserPlus
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            <span>Buat Akun</span>
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="flex flex-wrap gap-1.5">
                                                {(
                                                    [
                                                        {
                                                            key: 'all',
                                                            label: 'Semua',
                                                        },
                                                        {
                                                            key: 'super_admin',
                                                            label: 'Super Admin',
                                                        },
                                                        {
                                                            key: 'admin',
                                                            label: 'Admin',
                                                        },
                                                        {
                                                            key: 'officer',
                                                            label: 'Petugas',
                                                        },
                                                        {
                                                            key: 'citizen',
                                                            label: 'Masyarakat',
                                                        },
                                                    ] as const
                                                ).map((pill) => (
                                                    <button
                                                        key={pill.key}
                                                        type="button"
                                                        onClick={() =>
                                                            setUserRoleFilter(
                                                                pill.key,
                                                            )
                                                        }
                                                        className={cn(
                                                            'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                                                            userRoleFilter ===
                                                                pill.key
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-surface-dim text-muted-foreground hover:text-foreground',
                                                        )}
                                                    >
                                                        {pill.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <div className="relative sm:w-64">
                                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    value={userSearch}
                                                    onChange={(e) =>
                                                        setUserSearch(
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="Cari nama atau email..."
                                                    className="h-9 pl-8 text-xs"
                                                />
                                            </div>
                                        </div>

                                        {data.staff_users
                                            .filter((u) => {
                                                if (
                                                    userRoleFilter !== 'all' &&
                                                    u.role !== userRoleFilter
                                                ) {
                                                    return false;
                                                }
                                                if (userSearch.trim()) {
                                                    const q =
                                                        userSearch.toLowerCase();
                                                    return (
                                                        u.name
                                                            .toLowerCase()
                                                            .includes(q) ||
                                                        u.email
                                                            .toLowerCase()
                                                            .includes(q)
                                                    );
                                                }
                                                return true;
                                            })
                                            .map((staff) => (
                                                <div
                                                    key={staff.id}
                                                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-dim p-3.5 sm:flex-row sm:items-center"
                                                >
                                                    <div className="min-w-0 space-y-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <p className="font-display text-sm font-semibold text-foreground">
                                                                {staff.name}
                                                            </p>
                                                            <Badge
                                                                variant="outline"
                                                                className="text-[11px]"
                                                            >
                                                                {staff.role ===
                                                                'super_admin'
                                                                    ? 'Super Admin'
                                                                    : staff.role ===
                                                                        'admin'
                                                                      ? 'Admin'
                                                                      : staff.role ===
                                                                          'officer'
                                                                        ? 'Petugas'
                                                                        : 'Masyarakat'}
                                                            </Badge>
                                                            <Badge
                                                                variant="outline"
                                                                className={cn(
                                                                    'text-[11px]',
                                                                    staff.is_active
                                                                        ? 'border-green-200 bg-green-50 text-green-700'
                                                                        : 'border-red-200 bg-red-50 text-red-700',
                                                                )}
                                                            >
                                                                {staff.is_active
                                                                    ? 'Aktif'
                                                                    : 'Nonaktif'}
                                                            </Badge>
                                                        </div>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {staff.email}
                                                            {staff.department
                                                                ? ` • ${staff.department.name}`
                                                                : ''}
                                                        </p>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                openEditModal(
                                                                    staff,
                                                                )
                                                            }
                                                            className="min-h-[38px] gap-1.5"
                                                        >
                                                            <Pencil
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                            <span>Edit</span>
                                                        </Button>
                                                        {staff.id !==
                                                            currentUser?.id && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() =>
                                                                    setStaffToDelete(
                                                                        staff,
                                                                    )
                                                                }
                                                                className="min-h-[38px] gap-1.5"
                                                            >
                                                                <Trash2
                                                                    className="size-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                                <span>
                                                                    Hapus
                                                                </span>
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Manajemen Instansi */}
                        {activeTab === 'instansi' && (
                            <Card className="border-border bg-card">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 font-display text-base">
                                        <Building2
                                            className="size-4 text-primary"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            Instansi / OPD Terdaftar (
                                            {data.departments.length})
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <form
                                        onSubmit={handleCreateDepartment}
                                        className="flex flex-col gap-2.5 sm:flex-row"
                                    >
                                        <Input
                                            value={deptName}
                                            onChange={(e) =>
                                                setDeptName(e.target.value)
                                            }
                                            placeholder="Nama Instansi / OPD baru"
                                            className="flex-1"
                                        />
                                        <Input
                                            value={deptCode}
                                            onChange={(e) =>
                                                setDeptCode(e.target.value)
                                            }
                                            placeholder="Kode (cth: DISKOMINFO)"
                                            className="sm:w-44"
                                        />
                                        <Button
                                            type="submit"
                                            disabled={creatingDept}
                                            className="shrink-0 bg-primary text-primary-foreground hover:bg-primary-hover"
                                        >
                                            {creatingDept
                                                ? 'Menyimpan...'
                                                : 'Tambah Instansi'}
                                        </Button>
                                    </form>
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                        {data.departments.map((dept) => (
                                            <div
                                                key={dept.id}
                                                className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs font-medium text-foreground"
                                            >
                                                <Building2
                                                    className="size-4 shrink-0 text-primary"
                                                    aria-hidden="true"
                                                />
                                                <span className="truncate">
                                                    {dept.name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Integration Status */}
                        {(activeTab === 'analitik' ||
                            activeTab === 'konfigurasi') && (
                        <div
                            id="integrasi"
                            className="scroll-mt-20 grid grid-cols-1 gap-4 md:grid-cols-2"
                        >
                            {data.integrations.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => openIntegrationModal(item)}
                                    className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
                                >
                                    <Card className="border-border bg-card shadow-sm transition-all hover:border-primary/40 hover:shadow-md">
                                        <CardContent className="flex items-center justify-between gap-4 p-5">
                                            <div className="flex items-center gap-3">
                                                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary">
                                                    <Server
                                                        className="size-5"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <div>
                                                    <h2 className="font-display text-sm font-semibold text-foreground">
                                                        {item.name}
                                                    </h2>
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        Klik untuk kelola &amp;
                                                        uji koneksi
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge
                                                    variant="outline"
                                                    className={cn(
                                                        item.active
                                                            ? 'border-green-200 bg-green-50 text-green-700'
                                                            : 'border-amber-200 bg-amber-50 text-amber-700',
                                                    )}
                                                >
                                                    {item.status}
                                                </Badge>
                                                <ChevronRight
                                                    className="size-4 text-muted-foreground"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </CardContent>
                                    </Card>
                                </button>
                            ))}
                        </div>
                        )}

                        {/* System Settings */}
                        {activeTab === 'konfigurasi' && (
                        <Card
                            id="konfigurasi-sistem"
                            className="scroll-mt-20 border-border bg-card"
                        >
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 font-display text-base">
                                    <Settings
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    <span>Konfigurasi Sistem (Database)</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={handleSaveSystemSettings}
                                    className="space-y-4"
                                >
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {data.settings.map((setting) => {
                                            const isSecret =
                                                setting.key.includes(
                                                    'secret',
                                                ) ||
                                                setting.key.includes('token');

                                            return (
                                                <div
                                                    key={setting.key}
                                                    className="space-y-1.5 rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs"
                                                >
                                                    <Label
                                                        htmlFor={`setting-${setting.key}`}
                                                        className="font-mono text-[11px] text-muted-foreground"
                                                    >
                                                        {setting.key}
                                                    </Label>
                                                    {isSecret ? (
                                                        <p className="font-semibold text-foreground">
                                                            {setting.value ??
                                                                '-'}
                                                        </p>
                                                    ) : (
                                                        <Input
                                                            id={`setting-${setting.key}`}
                                                            value={
                                                                settingEdits[
                                                                    setting.key
                                                                ] ??
                                                                setting.value ??
                                                                ''
                                                            }
                                                            onChange={(e) =>
                                                                setSettingEdits(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [setting.key]:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    }),
                                                                )
                                                            }
                                                            className="h-8 bg-background text-xs"
                                                        />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <Button
                                        type="submit"
                                        disabled={savingSettings}
                                        className="bg-primary text-primary-foreground hover:bg-primary-hover"
                                    >
                                        {savingSettings
                                            ? 'Menyimpan...'
                                            : 'Simpan Konfigurasi Sistem'}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                        )}

                        {/* Recent Incoming Complaints */}
                        {activeTab === 'semua-laporan' && (
                            <Card className="border-border bg-card">
                                <CardHeader>
                                    <CardTitle className="font-display text-base">
                                        Laporan Masuk Terbaru (
                                        {data.recent_complaints.length})
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2.5">
                                    {data.recent_complaints.length === 0 ? (
                                        <p className="text-xs text-muted-foreground">
                                            Belum ada laporan masuk.
                                        </p>
                                    ) : (
                                        data.recent_complaints.map((item) => (
                                            <div
                                                key={item.id}
                                                className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface-dim p-3 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono text-xs font-bold text-primary">
                                                            {item.ticket_number}
                                                        </span>
                                                        <ComplaintBadge
                                                            type="status"
                                                            value={item.status}
                                                        />
                                                        <ComplaintBadge
                                                            type="urgency"
                                                            value={item.urgency}
                                                        />
                                                    </div>
                                                    <p className="mt-1 truncate text-sm font-medium text-foreground">
                                                        {item.title}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {item.category?.name ??
                                                            'Umum'}{' '}
                                                        •{' '}
                                                        {item.location
                                                            ?.address_text ??
                                                            '-'}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 text-xs font-medium text-muted-foreground">
                                                    {item.department?.name ??
                                                        'Menunggu Disposisi'}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Log Aktivitas & Privacy Policy */}
                        {activeTab === 'log-aktivitas' && (
                            <>
                                <Card className="border-border bg-card">
                                    <CardHeader>
                                        <CardTitle className="font-display text-base">
                                            Log Aktivitas Sistem (
                                            {data.audit_logs?.length ?? 0})
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        {!data.audit_logs ||
                                        data.audit_logs.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">
                                                Belum ada log aktivitas tercatat.
                                            </p>
                                        ) : (
                                            data.audit_logs.map((log) => (
                                                <div
                                                    key={log.id}
                                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs"
                                                >
                                                    <div className="space-x-2">
                                                        <span className="font-mono font-semibold text-primary">
                                                            {log.action}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            #
                                                            {log.auditable_id ??
                                                                '-'}
                                                        </span>
                                                    </div>
                                                    <span className="text-muted-foreground">
                                                        {formatIndonesianDateTime(
                                                            log.created_at,
                                                        )}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </CardContent>
                                </Card>

                                <Card
                                    id="keamanan-aktivitas"
                                    className="scroll-mt-20 border-primary/20 bg-primary/5"
                                >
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
                    </>
                )}
            </div>

            {/* Create Staff User Modal */}
            <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="font-display text-lg">
                            Buat Akun Admin / Petugas
                        </DialogTitle>
                        <DialogDescription>
                            Akun yang dibuat langsung aktif dan dapat login ke
                            Portal Staf sesuai peran.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        id="create-staff-form"
                        onSubmit={handleCreateStaff}
                        className="space-y-3"
                    >
                        <div className="space-y-1">
                            <Label htmlFor="staff-name">Nama Lengkap</Label>
                            <Input
                                id="staff-name"
                                required
                                value={newStaffName}
                                onChange={(e) =>
                                    setNewStaffName(e.target.value)
                                }
                                placeholder="Nama Admin / Petugas"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="staff-email">Email</Label>
                            <Input
                                id="staff-email"
                                type="email"
                                required
                                value={newStaffEmail}
                                onChange={(e) =>
                                    setNewStaffEmail(e.target.value)
                                }
                                placeholder="petugas@makassar.go.id"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="staff-phone">
                                Nomor HP (Opsional)
                            </Label>
                            <Input
                                id="staff-phone"
                                value={newStaffPhone}
                                onChange={(e) =>
                                    setNewStaffPhone(e.target.value)
                                }
                                placeholder="0812..."
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="staff-password">
                                Kata Sandi (min. 8 karakter)
                            </Label>
                            <Input
                                id="staff-password"
                                type="password"
                                required
                                minLength={8}
                                value={newStaffPassword}
                                onChange={(e) =>
                                    setNewStaffPassword(e.target.value)
                                }
                                placeholder="Minimal 8 karakter"
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label>Peran</Label>
                                <Select
                                    value={newStaffRole}
                                    onValueChange={(val) =>
                                        setNewStaffRole(
                                            val as
                                                | 'super_admin'
                                                | 'admin'
                                                | 'officer'
                                                | 'citizen',
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="officer">
                                            Petugas
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                        <SelectItem value="citizen">
                                            Masyarakat
                                        </SelectItem>
                                        <SelectItem value="super_admin">
                                            Super Admin
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label>Instansi / OPD</Label>
                                <Select
                                    value={newStaffDeptId}
                                    onValueChange={setNewStaffDeptId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih OPD" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Semua / Umum
                                        </SelectItem>
                                        {data?.departments.map((dept) => (
                                            <SelectItem
                                                key={dept.id}
                                                value={String(dept.id)}
                                            >
                                                {dept.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </form>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setCreateModalOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="create-staff-form"
                            disabled={creatingStaff}
                            className="bg-primary text-primary-foreground hover:bg-primary-hover"
                        >
                            {creatingStaff ? 'Menyimpan...' : 'Simpan Akun'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit User Modal */}
            <Dialog
                open={Boolean(editingStaff)}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditingStaff(null);
                    }
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="font-display">
                            Edit Akun Pengguna
                        </DialogTitle>
                        <DialogDescription>
                            Perbarui data, role, instansi, status aktif, atau
                            kata sandi akun pengguna.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        id="edit-staff-form"
                        onSubmit={handleUpdateStaff}
                        className="space-y-3"
                    >
                        <div className="space-y-1">
                            <Label htmlFor="edit-staff-name">
                                Nama Lengkap
                            </Label>
                            <Input
                                id="edit-staff-name"
                                required
                                value={editStaffName}
                                onChange={(e) =>
                                    setEditStaffName(e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="edit-staff-email">Email</Label>
                            <Input
                                id="edit-staff-email"
                                type="email"
                                required
                                value={editStaffEmail}
                                onChange={(e) =>
                                    setEditStaffEmail(e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="edit-staff-phone">
                                Nomor HP (Opsional)
                            </Label>
                            <Input
                                id="edit-staff-phone"
                                value={editStaffPhone}
                                onChange={(e) =>
                                    setEditStaffPhone(e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="edit-staff-password">
                                Kata Sandi Baru (Opsional, min. 8 karakter)
                            </Label>
                            <Input
                                id="edit-staff-password"
                                type="password"
                                minLength={8}
                                value={editStaffPassword}
                                onChange={(e) =>
                                    setEditStaffPassword(e.target.value)
                                }
                                placeholder="Kosongkan jika tidak ingin diubah"
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label>Peran</Label>
                                <Select
                                    value={editStaffRole}
                                    onValueChange={(val) =>
                                        setEditStaffRole(
                                            val as
                                                | 'super_admin'
                                                | 'admin'
                                                | 'officer'
                                                | 'citizen',
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="officer">
                                            Petugas
                                        </SelectItem>
                                        <SelectItem value="admin">
                                            Admin
                                        </SelectItem>
                                        <SelectItem value="citizen">
                                            Masyarakat
                                        </SelectItem>
                                        <SelectItem value="super_admin">
                                            Super Admin
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label>Instansi / OPD</Label>
                                <Select
                                    value={editStaffDeptId}
                                    onValueChange={setEditStaffDeptId}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih OPD" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Semua / Umum
                                        </SelectItem>
                                        {data?.departments.map((dept) => (
                                            <SelectItem
                                                key={dept.id}
                                                value={String(dept.id)}
                                            >
                                                {dept.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label>Status Akun</Label>
                            <Select
                                value={editStaffActive ? 'active' : 'inactive'}
                                onValueChange={(val) =>
                                    setEditStaffActive(val === 'active')
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">
                                        Aktif
                                    </SelectItem>
                                    <SelectItem value="inactive">
                                        Nonaktif (Cabut Akses)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </form>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setEditingStaff(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="edit-staff-form"
                            disabled={updatingStaff}
                            className="bg-primary text-primary-foreground hover:bg-primary-hover"
                        >
                            {updatingStaff
                                ? 'Menyimpan...'
                                : 'Simpan Perubahan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Staff Confirmation Modal */}
            <Dialog
                open={Boolean(staffToDelete)}
                onOpenChange={(open) => {
                    if (!open) {
                        setStaffToDelete(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="font-display text-lg">
                            Hapus Akun {staffToDelete?.name}?
                        </DialogTitle>
                        <DialogDescription>
                            Akun{' '}
                            <span className="font-semibold text-foreground">
                                {staffToDelete?.email}
                            </span>{' '}
                            akan dihapus permanen dan tidak lagi memiliki akses
                            ke Portal Staf.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={deletingStaff}
                            onClick={() => setStaffToDelete(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deletingStaff}
                            onClick={() => void handleDeleteStaff()}
                        >
                            {deletingStaff ? 'Menghapus...' : 'Ya, Hapus Akun'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Integration Management Modal */}
            <Dialog
                open={Boolean(selectedIntegration)}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedIntegration(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-lg">
                    {selectedIntegration && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="font-display text-lg">
                                    {selectedIntegration.name}
                                </DialogTitle>
                                <DialogDescription>
                                    Status saat ini:{' '}
                                    <span className="font-semibold text-foreground">
                                        {selectedIntegration.status}
                                    </span>
                                    {selectedIntegration.webhook_path && (
                                        <span className="mt-1 block font-mono text-xs text-primary">
                                            Webhook:{' '}
                                            {selectedIntegration.webhook_path}
                                        </span>
                                    )}
                                </DialogDescription>
                            </DialogHeader>

                            {testResult && (
                                <div
                                    role="status"
                                    className={cn(
                                        'flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium',
                                        testResult.ok
                                            ? 'border-green-200 bg-green-50 text-green-800'
                                            : 'border-red-200 bg-red-50 text-red-800',
                                    )}
                                >
                                    <CheckCircle2
                                        className="mt-0.5 size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{testResult.message}</span>
                                </div>
                            )}

                            {(selectedIntegration.key === 'whatsapp' ||
                                selectedIntegration.key === 'telegram') && (
                                <form
                                    id="integration-config-form"
                                    onSubmit={handleSaveConfig}
                                    className="space-y-3"
                                >
                                    {selectedIntegration.key === 'whatsapp' ? (
                                        <>
                                            <div className="space-y-1">
                                                <Label htmlFor="wa-phone-id">
                                                    WhatsApp Phone Number ID
                                                </Label>
                                                <Input
                                                    id="wa-phone-id"
                                                    value={
                                                        formValues.whatsapp_phone_number_id ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            whatsapp_phone_number_id:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.whatsapp_phone_number_id
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : 'Contoh: 1092837465'
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label htmlFor="wa-token">
                                                    WhatsApp Access Token
                                                </Label>
                                                <Input
                                                    id="wa-token"
                                                    type="password"
                                                    value={
                                                        formValues.whatsapp_access_token ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            whatsapp_access_token:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.whatsapp_access_token
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : 'EAAG...'
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label htmlFor="wa-secret">
                                                    WhatsApp App Secret
                                                </Label>
                                                <Input
                                                    id="wa-secret"
                                                    type="password"
                                                    value={
                                                        formValues.whatsapp_app_secret ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            whatsapp_app_secret:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.whatsapp_app_secret
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : 'App Secret Meta'
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label htmlFor="wa-verify">
                                                    WhatsApp Verify Token
                                                </Label>
                                                <Input
                                                    id="wa-verify"
                                                    value={
                                                        formValues.whatsapp_verify_token ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            whatsapp_verify_token:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.whatsapp_verify_token
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : 'laporin-verify-token'
                                                    }
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="space-y-1">
                                                <Label htmlFor="tg-token">
                                                    Telegram Bot Token
                                                </Label>
                                                <Input
                                                    id="tg-token"
                                                    type="password"
                                                    value={
                                                        formValues.telegram_bot_token ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            telegram_bot_token:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.telegram_bot_token
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : '123456:ABC-DEF...'
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label htmlFor="tg-secret">
                                                    Telegram Webhook Secret
                                                </Label>
                                                <Input
                                                    id="tg-secret"
                                                    type="password"
                                                    value={
                                                        formValues.telegram_webhook_secret ??
                                                        ''
                                                    }
                                                    onChange={(e) =>
                                                        setFormValues((p) => ({
                                                            ...p,
                                                            telegram_webhook_secret:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    placeholder={
                                                        selectedIntegration
                                                            .configured_fields
                                                            ?.telegram_webhook_secret
                                                            ? 'Sudah dikonfigurasi (isi untuk ubah)'
                                                            : 'Secret header webhook'
                                                    }
                                                />
                                            </div>
                                        </>
                                    )}
                                </form>
                            )}

                            {selectedIntegration.key === 'telegram' && (
                                <div className="space-y-2 rounded-lg border border-border bg-surface-dim p-3">
                                    <Label htmlFor="tg-public-url">
                                        URL HTTPS Backend (untuk Aktivasi Webhook)
                                    </Label>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <Input
                                            id="tg-public-url"
                                            value={publicWebhookUrl}
                                            onChange={(e) =>
                                                setPublicWebhookUrl(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="https://domain-backend-anda.up.railway.app"
                                            className="flex-1 bg-background"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={settingWebhook}
                                            onClick={() =>
                                                void handleSetTelegramWebhook()
                                            }
                                            className="shrink-0"
                                        >
                                            {settingWebhook
                                                ? 'Mengaktifkan...'
                                                : 'Aktifkan Webhook'}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {(selectedIntegration.key === 'whatsapp' ||
                                selectedIntegration.key === 'telegram') && (
                                <div className="space-y-2 rounded-lg border border-border bg-surface-dim p-3">
                                    <Label htmlFor="bot-sim-input">
                                        Simulasi Balasan Bot (Lokal &amp;
                                        Production)
                                    </Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="bot-sim-input"
                                            value={simMessage}
                                            onChange={(e) =>
                                                setSimMessage(e.target.value)
                                            }
                                            placeholder="Ketik Halo, Lapor, 1, atau cek LPR-..."
                                            className="flex-1 bg-background"
                                        />
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            disabled={simulating}
                                            onClick={() =>
                                                void handleSimulateBot()
                                            }
                                        >
                                            {simulating ? '...' : 'Kirim'}
                                        </Button>
                                    </div>
                                    {simReply && (
                                        <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-background p-2.5 text-xs text-foreground">
                                            {simReply}
                                        </pre>
                                    )}
                                </div>
                            )}

                            <DialogFooter className="gap-2 sm:justify-between">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={testing}
                                    onClick={() => void handleTestConnection()}
                                    className="min-h-[44px] gap-2"
                                >
                                    <Wifi
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {testing
                                            ? 'Menguji...'
                                            : 'Uji Koneksi'}
                                    </span>
                                </Button>

                                {(selectedIntegration.key === 'whatsapp' ||
                                    selectedIntegration.key === 'telegram') && (
                                    <Button
                                        type="submit"
                                        form="integration-config-form"
                                        disabled={saving}
                                        className="min-h-[44px] bg-primary text-primary-foreground hover:bg-primary-hover"
                                    >
                                        {saving
                                            ? 'Menyimpan...'
                                            : 'Simpan Konfigurasi'}
                                    </Button>
                                )}
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </StaffLayout>
    );
}

const DONUT_COLORS = ['#0f766e', '#10b981', '#14b8a6', '#f59e0b', '#64748b'];

function SuperAdminOverviewView({ data }: { data: SuperAdminDashboardData }) {
    const kpis = data.overview?.kpis ?? {
        total_reports: data.recent_complaints.length,
        reports_growth_pct: 0,
        completion_rate: 0,
        completion_growth_pct: 0,
        active_departments: data.departments.length,
        new_departments_30d: 0,
        total_users:
            data.user_counts.citizen +
            data.user_counts.officer +
            data.user_counts.admin +
            data.user_counts.super_admin,
        users_growth_pct: 0,
    };

    const trend = data.overview?.trend ?? [];
    const categories = data.overview?.category_distribution ?? [];
    const departments = data.overview?.department_performance ?? [];

    const maxTrendValue = Math.max(
        10,
        ...trend.flatMap((t) => [t.incoming, t.resolved]),
    );
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) =>
        Math.round(maxTrendValue * ratio),
    );

    const chartW = 600;
    const chartH = 190;
    const padL = 38;
    const padR = 14;
    const padT = 14;
    const padB = 28;
    const innerW = chartW - padL - padR;
    const innerH = chartH - padT - padB;

    const toPoints = (key: 'incoming' | 'resolved') => {
        if (trend.length === 0) {
            return [];
        }
        return trend.map((item, idx) => {
            const x =
                trend.length === 1
                    ? padL + innerW / 2
                    : padL + (idx / (trend.length - 1)) * innerW;
            const y = padT + innerH - (item[key] / maxTrendValue) * innerH;
            return { x, y, label: item.label, value: item[key] };
        });
    };

    const incomingPts = toPoints('incoming');
    const resolvedPts = toPoints('resolved');

    const toLinePath = (pts: Array<{ x: number; y: number }>) =>
        pts
            .map(
                (p, i) =>
                    `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
            )
            .join(' ');

    const toAreaPath = (pts: Array<{ x: number; y: number }>) => {
        if (pts.length === 0) {
            return '';
        }
        const baselineY = (padT + innerH).toFixed(1);
        return `${toLinePath(pts)} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`;
    };

    const totalCategoryCount = categories.reduce((sum, c) => sum + c.count, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulativeOffset = 0;
    const donutSegments = categories.slice(0, 5).map((cat, idx) => {
        const fraction =
            totalCategoryCount > 0 ? cat.count / totalCategoryCount : 0;
        const dashLength = fraction * circumference;
        const seg = {
            ...cat,
            color: DONUT_COLORS[idx % DONUT_COLORS.length],
            dashArray: `${dashLength.toFixed(2)} ${circumference.toFixed(2)}`,
            dashOffset: (-cumulativeOffset).toFixed(2),
        };
        cumulativeOffset += dashLength;
        return seg;
    });

    const xLabelIndices =
        trend.length >= 5
            ? [
                  0,
                  Math.floor((trend.length - 1) * 0.25),
                  Math.floor((trend.length - 1) * 0.5),
                  Math.floor((trend.length - 1) * 0.75),
                  trend.length - 1,
              ]
            : trend.map((_, i) => i);

    const formatPct = (val: number) =>
        `${val >= 0 ? '+' : ''}${val.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

    return (
        <div className="space-y-5">
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border-border bg-card shadow-xs">
                    <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-medium text-muted-foreground">
                                Total Laporan Global
                            </p>
                            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-teal-700">
                                <ClipboardList
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                        </div>
                        <p className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground">
                            {kpis.total_reports.toLocaleString('id-ID')}
                        </p>
                        <div className="mt-3 flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                <TrendingUp
                                    className="size-3"
                                    aria-hidden="true"
                                />
                                {formatPct(kpis.reports_growth_pct)}
                            </span>
                            <span className="text-muted-foreground">
                                dari bulan lalu
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border bg-card shadow-xs">
                    <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-medium text-muted-foreground">
                                Tingkat Penyelesaian
                            </p>
                            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                                <CheckCircle2
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                        </div>
                        <p className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground">
                            {kpis.completion_rate.toLocaleString('id-ID', {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                            })}
                            %
                        </p>
                        <div className="mt-3 flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                <TrendingUp
                                    className="size-3"
                                    aria-hidden="true"
                                />
                                {formatPct(kpis.completion_growth_pct)}
                            </span>
                            <span className="text-muted-foreground">
                                dari bulan lalu
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border bg-card shadow-xs">
                    <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-medium text-muted-foreground">
                                Instansi Aktif
                            </p>
                            <span className="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                                <Building2
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                        </div>
                        <p className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground">
                            {kpis.active_departments.toLocaleString('id-ID')}
                        </p>
                        <div className="mt-3 flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-700">
                                + +{kpis.new_departments_30d}
                            </span>
                            <span className="text-muted-foreground">
                                instansi baru terhubung
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-border bg-card shadow-xs">
                    <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-medium text-muted-foreground">
                                Pengguna Terdaftar
                            </p>
                            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-teal-700">
                                <Users className="size-4" aria-hidden="true" />
                            </span>
                        </div>
                        <p className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground">
                            {kpis.total_users.toLocaleString('id-ID')}
                        </p>
                        <div className="mt-3 flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                <TrendingUp
                                    className="size-3"
                                    aria-hidden="true"
                                />
                                {formatPct(kpis.users_growth_pct)}
                            </span>
                            <span className="text-muted-foreground">
                                dari bulan lalu
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Middle 2-Column Charts */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Line/Area Trend Chart */}
                <Card className="border-border bg-card shadow-xs lg:col-span-7">
                    <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <CardTitle className="font-display text-base font-semibold">
                                Tren Laporan Masuk vs Selesai (30 Hari Terakhir)
                            </CardTitle>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Perbandingan volume laporan harian lintas
                                instansi
                            </p>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium">
                            <span className="flex items-center gap-1.5 text-foreground">
                                <span className="size-2.5 rounded-full bg-teal-700" />
                                Laporan Masuk
                            </span>
                            <span className="flex items-center gap-1.5 text-foreground">
                                <span className="size-2.5 rounded-full bg-emerald-500" />
                                Laporan Selesai
                            </span>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-2">
                        {trend.length === 0 ? (
                            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
                                Belum ada data tren laporan.
                            </div>
                        ) : (
                            <svg
                                viewBox={`0 0 ${chartW} ${chartH}`}
                                className="h-52 w-full overflow-visible"
                                role="img"
                                aria-label="Grafik tren laporan masuk dan selesai 30 hari terakhir"
                            >
                                <defs>
                                    <linearGradient
                                        id="gradIncoming"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#0f766e"
                                            stopOpacity="0.16"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#0f766e"
                                            stopOpacity="0"
                                        />
                                    </linearGradient>
                                    <linearGradient
                                        id="gradResolved"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="0%"
                                            stopColor="#10b981"
                                            stopOpacity="0.18"
                                        />
                                        <stop
                                            offset="100%"
                                            stopColor="#10b981"
                                            stopOpacity="0"
                                        />
                                    </linearGradient>
                                </defs>

                                {yTicks.map((tick) => {
                                    const y =
                                        padT +
                                        innerH -
                                        (tick / maxTrendValue) * innerH;
                                    return (
                                        <g key={tick}>
                                            <line
                                                x1={padL}
                                                y1={y}
                                                x2={chartW - padR}
                                                y2={y}
                                                stroke="#e2e8f0"
                                                strokeDasharray="3 3"
                                            />
                                            <text
                                                x={padL - 8}
                                                y={y + 3}
                                                textAnchor="end"
                                                className="fill-slate-400 text-[10px]"
                                            >
                                                {tick}
                                            </text>
                                        </g>
                                    );
                                })}

                                <path
                                    d={toAreaPath(incomingPts)}
                                    fill="url(#gradIncoming)"
                                />
                                <path
                                    d={toAreaPath(resolvedPts)}
                                    fill="url(#gradResolved)"
                                />
                                <path
                                    d={toLinePath(incomingPts)}
                                    fill="none"
                                    stroke="#0f766e"
                                    strokeWidth="2.2"
                                    strokeLinejoin="round"
                                />
                                <path
                                    d={toLinePath(resolvedPts)}
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="2.2"
                                    strokeLinejoin="round"
                                />

                                {incomingPts.map((pt, i) => (
                                    <circle
                                        key={`in-${i}`}
                                        cx={pt.x}
                                        cy={pt.y}
                                        r="3"
                                        fill="#0f766e"
                                    />
                                ))}
                                {resolvedPts.map((pt, i) => (
                                    <circle
                                        key={`res-${i}`}
                                        cx={pt.x}
                                        cy={pt.y}
                                        r="3"
                                        fill="#10b981"
                                    />
                                ))}

                                {xLabelIndices.map((idx) => {
                                    const pt = incomingPts[idx];
                                    if (!pt) {
                                        return null;
                                    }
                                    return (
                                        <text
                                            key={`xl-${idx}`}
                                            x={pt.x}
                                            y={chartH - 6}
                                            textAnchor="middle"
                                            className="fill-slate-400 text-[10px]"
                                        >
                                            {pt.label}
                                        </text>
                                    );
                                })}
                            </svg>
                        )}
                    </CardContent>
                </Card>

                {/* Category Donut Chart */}
                <Card className="border-border bg-card shadow-xs lg:col-span-5">
                    <CardHeader className="pb-2">
                        <CardTitle className="font-display text-base font-semibold">
                            Distribusi Laporan per Kategori
                        </CardTitle>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Proporsi pengaduan berdasarkan sektor layanan
                        </p>
                    </CardHeader>
                    <CardContent className="pt-2">
                        {categories.length === 0 ? (
                            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">
                                Belum ada kategori laporan.
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-6 sm:flex-row">
                                <div className="relative flex size-40 shrink-0 items-center justify-center">
                                    <svg
                                        viewBox="0 0 144 144"
                                        className="size-full -rotate-90"
                                        role="img"
                                        aria-label="Distribusi laporan per kategori"
                                    >
                                        <circle
                                            cx="72"
                                            cy="72"
                                            r={radius}
                                            fill="none"
                                            stroke="#f1f5f9"
                                            strokeWidth="18"
                                        />
                                        {donutSegments.map((seg) => (
                                            <circle
                                                key={seg.id}
                                                cx="72"
                                                cy="72"
                                                r={radius}
                                                fill="none"
                                                stroke={seg.color}
                                                strokeWidth="18"
                                                strokeDasharray={seg.dashArray}
                                                strokeDashoffset={
                                                    seg.dashOffset
                                                }
                                            />
                                        ))}
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                        <span className="font-display text-xl font-bold text-foreground">
                                            {kpis.total_reports.toLocaleString(
                                                'id-ID',
                                            )}
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            Total Tiket
                                        </span>
                                    </div>
                                </div>

                                <div className="w-full flex-1 space-y-2.5">
                                    {donutSegments.map((seg) => (
                                        <div
                                            key={seg.id}
                                            className="flex items-center justify-between gap-2 text-xs"
                                        >
                                            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                                                <span
                                                    className="size-2.5 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            seg.color,
                                                    }}
                                                />
                                                <span className="truncate font-medium text-foreground">
                                                    {seg.name}
                                                </span>
                                            </span>
                                            <span className="shrink-0 font-semibold text-foreground">
                                                {seg.percentage}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Bottom Section: Performa Instansi */}
            <Card className="border-border bg-card shadow-xs">
                <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <CardTitle className="font-display text-base font-semibold">
                            Performa Instansi
                        </CardTitle>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Peringkat kepatuhan SLA dan penyelesaian laporan
                            lintas dinas
                        </p>
                    </div>
                    <Link
                        to="/super-admin?tab=instansi"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                        <span>Lihat Semua Instansi</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                </CardHeader>
                <CardContent className="p-0">
                    {departments.length === 0 ? (
                        <p className="px-6 py-8 text-center text-xs text-muted-foreground">
                            Belum ada data performa instansi.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[600px] text-left text-sm">
                                <thead className="border-y border-border bg-slate-50/80 text-xs font-semibold text-muted-foreground">
                                    <tr>
                                        <th className="px-6 py-3">
                                            Nama Dinas
                                        </th>
                                        <th className="px-4 py-3">
                                            Total Tiket
                                        </th>
                                        <th className="px-4 py-3">Selesai</th>
                                        <th className="px-4 py-3">
                                            SLA Rata-rata
                                        </th>
                                        <th className="px-6 py-3 text-right">
                                            Status Akun
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {departments.slice(0, 5).map((dept) => (
                                        <tr
                                            key={dept.id}
                                            className="transition-colors hover:bg-slate-50/60"
                                        >
                                            <td className="px-6 py-3.5 font-semibold text-foreground">
                                                {dept.name}
                                            </td>
                                            <td className="px-4 py-3.5 text-muted-foreground">
                                                {dept.total_tickets.toLocaleString(
                                                    'id-ID',
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100 sm:w-36">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full',
                                                                dept.completion_rate >=
                                                                    90
                                                                    ? 'bg-emerald-500'
                                                                    : 'bg-teal-700',
                                                            )}
                                                            style={{
                                                                width: `${dept.completion_rate}%`,
                                                            }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-semibold text-foreground">
                                                        {dept.completion_rate}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-muted-foreground">
                                                {dept.avg_sla_hours.toLocaleString(
                                                    'id-ID',
                                                    {
                                                        minimumFractionDigits: 1,
                                                        maximumFractionDigits: 1,
                                                    },
                                                )}{' '}
                                                Jam
                                            </td>
                                            <td className="px-6 py-3.5 text-right">
                                                <span
                                                    className={cn(
                                                        'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                                                        dept.status === 'Aktif'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-amber-50 text-amber-700',
                                                    )}
                                                >
                                                    {dept.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
