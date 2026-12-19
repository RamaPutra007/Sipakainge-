import axios from 'axios';
import {
    CheckCircle2,
    ChevronRight,
    Lock,
    Server,
    Settings,
    Trash2,
    UserPlus,
    Users,
    Wifi,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import StaffLayout from '@/layouts/staff-layout';
import { cn } from '@/lib/utils';
import {
    createStaffUser,
    deleteStaffUser,
    fetchSuperAdminDashboard,
    setTelegramWebhook,
    simulateBotMessage,
    testSuperAdminIntegration,
    updateSuperAdminIntegrations,
    type IntegrationItem,
    type StaffUserItem,
    type SuperAdminDashboardData,
} from '@/services/dashboard-service';

export default function SuperAdminDashboardPage() {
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
    const [newStaffRole, setNewStaffRole] = useState<'admin' | 'officer'>(
        'officer',
    );
    const [newStaffDeptId, setNewStaffDeptId] = useState<string>('none');
    const [creatingStaff, setCreatingStaff] = useState(false);
    const [staffToDelete, setStaffToDelete] = useState<StaffUserItem | null>(
        null,
    );
    const [deletingStaff, setDeletingStaff] = useState(false);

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
                `Akun ${created.role === 'admin' ? 'Admin' : 'Petugas'} (${created.name}) berhasil dibuat.`,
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
                        ?.message ?? 'Gagal membuat akun staf.',
                );
            } else {
                toast.error('Gagal membuat akun staf.');
            }
        } finally {
            setCreatingStaff(false);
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

    return (
        <StaffLayout role="super_admin">
            <div className="space-y-6">
                <div>
                    <h1 className="font-display text-2xl font-bold text-foreground">
                        {activeTab === 'kelola-admin'
                            ? 'Kelola Admin dan Hak Akses'
                            : activeTab === 'konfigurasi-sistem'
                              ? 'Konfigurasi Sistem'
                              : activeTab === 'integrasi'
                                ? 'Integrasi Kanal & Sistem'
                                : activeTab === 'keamanan-aktivitas'
                                  ? 'Keamanan dan Aktivitas'
                                  : 'Dashboard Super Admin'}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Kendali konfigurasi sistem, SLA, kesehatan integrasi
                        kanal, dan pemantauan keamanan.
                    </p>
                </div>

                {loading ? (
                    <LoadingState rows={3} />
                ) : error || !data ? (
                    <ErrorState onRetry={() => void load()} />
                ) : (
                    <>
                        {/* User Role Counts & Staff Account Management */}
                        {(activeTab === null ||
                            activeTab === 'kelola-admin') && (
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
                                                Kelola Akun Admin &amp; Petugas
                                            </CardTitle>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Buat akun baru atau hapus akun
                                                Admin dan Petugas.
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
                                            <span>Buat Akun Staf</span>
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="space-y-2.5">
                                        {data.staff_users.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">
                                                Belum ada akun Admin atau
                                                Petugas.
                                            </p>
                                        ) : (
                                            data.staff_users.map((staff) => (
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
                                                                'admin'
                                                                    ? 'Admin'
                                                                    : 'Petugas'}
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
                                                                    : 'Dihentikan'}
                                                            </Badge>
                                                        </div>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {staff.email}
                                                            {staff.department
                                                                ? ` • ${staff.department.name}`
                                                                : ''}
                                                        </p>
                                                    </div>

                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        onClick={() =>
                                                            setStaffToDelete(
                                                                staff,
                                                            )
                                                        }
                                                        className="min-h-[38px] shrink-0 gap-1.5"
                                                    >
                                                        <Trash2
                                                            className="size-3.5"
                                                            aria-hidden="true"
                                                        />
                                                        <span>Hapus Akun</span>
                                                    </Button>
                                                </div>
                                            ))
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        )}

                        {/* Integration Status */}
                        {(activeTab === null ||
                            activeTab === 'integrasi') && (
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
                        {(activeTab === null ||
                            activeTab === 'konfigurasi-sistem') && (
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
                            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {data.settings.map((setting) => (
                                    <div
                                        key={setting.key}
                                        className="rounded-lg border border-border bg-surface-dim px-3.5 py-2.5 text-xs"
                                    >
                                        <p className="font-mono text-muted-foreground">
                                            {setting.key}
                                        </p>
                                        <p className="mt-0.5 font-semibold text-foreground">
                                            {setting.value ?? '-'}
                                        </p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                        )}

                        {/* Recent Incoming Complaints */}
                        {(activeTab === null ||
                            activeTab === 'keamanan-aktivitas') && (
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

                        {/* Privacy & Security Policy Card */}
                        {(activeTab === null ||
                            activeTab === 'keamanan-aktivitas') && (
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
                                            val as 'admin' | 'officer',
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
