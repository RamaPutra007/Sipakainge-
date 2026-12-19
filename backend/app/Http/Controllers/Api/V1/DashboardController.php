<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\AttachmentType;
use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\RoleName;
use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\ApiToken;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\ComplaintAttachment;
use App\Models\ComplaintCategory;
use App\Models\Department;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\Channels\BotFlowService;
use App\Services\Tracking\ComplaintTrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Throwable;

class DashboardController extends Controller
{
    public function __construct(private readonly ComplaintTrackingService $trackingService) {}

    public function citizen(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $complaints = Complaint::query()
            ->with(['category', 'department', 'location', 'histories'])
            ->where('user_id', $user->id)
            ->latest('submitted_at')
            ->get();

        $inProgress = $complaints->whereIn('status', [
            ComplaintStatus::Pending,
            ComplaintStatus::Verified,
            ComplaintStatus::InProgress,
            ComplaintStatus::OnHold,
        ])->count();

        $resolved = $complaints->where('status', ComplaintStatus::Resolved)->count();

        return response()->json([
            'data' => [
                'summary' => [
                    'total' => $complaints->count(),
                    'in_progress' => $inProgress,
                    'resolved' => $resolved,
                ],
                'complaints' => ComplaintResource::collection($complaints),
            ],
        ]);
    }

    public function officer(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $request->attributes->set('include_internal_history', true);

        $query = Complaint::query()
            ->with(['category', 'department', 'location', 'histories', 'reporter:id,name'])
            ->latest('submitted_at');

        if ($user->role === RoleName::Officer && $user->department_id !== null) {
            $query->where(function ($q) use ($user): void {
                $q->where('department_id', $user->department_id)
                    ->orWhere('assigned_officer_id', $user->id)
                    ->orWhereNull('department_id')
                    ->orWhere('status', ComplaintStatus::Pending->value);
            });
        }

        $complaints = $query->limit(50)->get();

        return response()->json([
            'data' => [
                'summary' => [
                    'total_active' => $complaints->count(),
                    'overdue' => $complaints->where('is_overdue', true)->count(),
                    'pending_verification' => $complaints->where('status', ComplaintStatus::Pending)->count(),
                ],
                'complaints' => ComplaintResource::collection($complaints),
            ],
        ]);
    }

    public function updateStatus(Request $request, Complaint $complaint): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $actor->loadMissing('department');

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::enum(ComplaintStatus::class)],
            'note' => ['nullable', 'string', 'max:2000'],
            'reason' => ['nullable', 'string', 'max:1000'],
            'estimated_follow_up_at' => ['nullable', 'date'],
            'visibility' => ['nullable', 'string', Rule::in(['public', 'internal'])],
            'photos' => [Rule::requiredIf($actor->role === RoleName::Officer), 'array', 'min:1'],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'photos.required' => 'Bukti foto wajib dilampirkan saat petugas memperbarui status laporan.',
            'photos.min' => 'Minimal 1 bukti foto wajib dilampirkan.',
            'photos.*.image' => 'Bukti harus berupa file gambar (JPG, PNG, atau WEBP).',
        ]);

        $updated = $this->trackingService->transitionStatus(
            complaint: $complaint,
            toStatus: ComplaintStatus::from($validated['status']),
            actor: $actor,
            note: $validated['note'] ?? null,
            reason: $validated['reason'] ?? null,
            estimatedFollowUpAt: isset($validated['estimated_follow_up_at'])
                ? Carbon::parse($validated['estimated_follow_up_at'])
                : null,
            visibility: $validated['visibility'] ?? 'public',
        );

        foreach ($request->file('photos', []) as $file) {
            $storedPath = Storage::disk('public')->putFile("complaints/{$complaint->id}/resolution", $file);
            if (is_string($storedPath)) {
                ComplaintAttachment::query()->create([
                    'complaint_id' => $complaint->id,
                    'uploaded_by_user_id' => $actor->id,
                    'type' => AttachmentType::ResolutionEvidence,
                    'disk' => 'public',
                    'path' => $storedPath,
                    'mime_type' => $file->getMimeType(),
                    'size_bytes' => $file->getSize(),
                    'caption' => 'Bukti penanganan petugas ('.$validated['status'].')',
                ]);
            }
        }

        $updated->load('attachments');

        return response()->json([
            'data' => new ComplaintResource($updated),
        ]);
    }

    public function admin(Request $request): JsonResponse
    {
        $request->attributes->set('include_internal_history', true);

        $complaints = Complaint::query()
            ->with(['category', 'department', 'assignedOfficer:id,name', 'location', 'attachments', 'reporter:id,name'])
            ->latest('submitted_at')
            ->limit(50)
            ->get();

        $departments = Department::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'code']);
        $officers = User::query()
            ->with('department:id,name')
            ->where('role', RoleName::Officer->value)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'department_id'])
            ->map(fn (User $officer): array => [
                'id' => $officer->id,
                'name' => $officer->name,
                'department_id' => $officer->department_id,
                'department_name' => $officer->department?->name,
            ])
            ->values();

        $auditLogs = AuditLog::query()
            ->latest('id')
            ->limit(10)
            ->get(['id', 'action', 'auditable_type', 'auditable_id', 'metadata', 'created_at']);

        return response()->json([
            'data' => [
                'summary' => [
                    'overdue' => Complaint::query()->where('is_overdue', true)->count(),
                    'departments' => $departments->count(),
                    'officers' => $officers->count(),
                ],
                'complaints' => ComplaintResource::collection($complaints),
                'departments' => $departments,
                'officers' => $officers,
                'audit_logs' => $auditLogs,
            ],
        ]);
    }

    public function assignComplaint(Request $request, Complaint $complaint): JsonResponse
    {
        $validated = $request->validate([
            'officer_id' => ['nullable', 'required_without:department_id', 'integer', 'exists:users,id'],
            'department_id' => ['nullable', 'required_without:officer_id', 'integer', 'exists:departments,id'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        /** @var User $actor */
        $actor = $request->user();

        $officer = ! empty($validated['officer_id'])
            ? User::query()->where('role', RoleName::Officer->value)->findOrFail($validated['officer_id'])
            : null;

        $departmentId = $validated['department_id'] ?? $officer?->department_id ?? $complaint->department_id;

        DB::transaction(function () use ($complaint, $validated, $actor, $officer, $departmentId): void {
            $complaint->update([
                'department_id' => $departmentId,
                'assigned_officer_id' => $officer?->id ?? $complaint->assigned_officer_id,
            ]);

            if ($departmentId !== null) {
                DB::table('complaint_assignments')->insert([
                    'complaint_id' => $complaint->id,
                    'department_id' => $departmentId,
                    'assigned_by_user_id' => $actor->id,
                    'reason' => $validated['reason'] ?? ($officer ? 'Penugasan petugas: '.$officer->name : 'Distribusi admin'),
                    'created_at' => now(),
                ]);
            }

            AuditLog::query()->create([
                'actor_user_id' => $actor->id,
                'action' => 'complaints.assigned',
                'auditable_type' => Complaint::class,
                'auditable_id' => $complaint->id,
                'metadata' => [
                    'department_id' => $departmentId,
                    'assigned_officer_id' => $officer?->id,
                ],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'data' => new ComplaintResource($complaint->fresh(['category', 'department', 'assignedOfficer:id,name', 'location', 'attachments', 'reporter:id,name'])),
        ]);
    }

    public function superAdmin(): JsonResponse
    {
        $allSettings = SystemSetting::query()->orderBy('group')->orderBy('key')->get(['key', 'value', 'group']);

        $settingMap = $allSettings->pluck('value', 'key');
        $visibleSettings = $allSettings->map(function (SystemSetting $setting): array {
            $isSecret = str_contains($setting->key, 'secret') || str_contains($setting->key, 'token');

            return [
                'key' => $setting->key,
                'value' => $isSecret && filled($setting->value) ? '••••••••' : $setting->value,
                'group' => $setting->group,
            ];
        })->values();

        $userCounts = [
            'citizen' => User::query()->where('role', RoleName::Citizen->value)->count(),
            'officer' => User::query()->where('role', RoleName::Officer->value)->count(),
            'admin' => User::query()->where('role', RoleName::Admin->value)->count(),
            'super_admin' => User::query()->where('role', RoleName::SuperAdmin->value)->count(),
        ];

        $waToken = $settingMap->get('whatsapp_access_token') ?: config('laporin.whatsapp.access_token');
        $waSecret = $settingMap->get('whatsapp_app_secret') ?: config('laporin.whatsapp.app_secret');
        $waPhoneId = $settingMap->get('whatsapp_phone_number_id') ?: config('laporin.whatsapp.phone_number_id');
        $waReady = filled($waToken) && filled($waSecret);

        $tgToken = $settingMap->get('telegram_bot_token') ?: config('laporin.telegram.bot_token');
        $tgSecret = $settingMap->get('telegram_webhook_secret') ?: config('laporin.telegram.webhook_secret');
        $tgReady = filled($tgToken) && filled($tgSecret);

        $dbConnected = false;
        try {
            DB::connection()->getPdo();
            $dbConnected = true;
        } catch (Throwable) {
            $dbConnected = false;
        }

        $staffUsers = User::query()
            ->with('department:id,name')
            ->whereIn('role', [
                RoleName::SuperAdmin->value,
                RoleName::Admin->value,
                RoleName::Officer->value,
                RoleName::Citizen->value,
            ])
            ->latest('id')
            ->get(['id', 'name', 'email', 'phone', 'role', 'department_id', 'is_active', 'created_at'])
            ->map(fn (User $u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'role' => $u->role?->value ?? 'officer',
                'is_active' => (bool) $u->is_active,
                'department' => $u->department ? [
                    'id' => $u->department->id,
                    'name' => $u->department->name,
                ] : null,
            ]);

        $departments = Department::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);

        $recentComplaints = Complaint::query()
            ->with(['category', 'department', 'location', 'reporter:id,name'])
            ->latest('submitted_at')
            ->limit(25)
            ->get();

        $auditLogs = AuditLog::query()
            ->latest('id')
            ->limit(15)
            ->get(['id', 'action', 'auditable_type', 'auditable_id', 'metadata', 'created_at']);

        $now = Carbon::now();
        $start30d = $now->copy()->subDays(29)->startOfDay();
        $prev30dStart = $now->copy()->subDays(59)->startOfDay();
        $prev30dEnd = $start30d->copy()->subSecond();

        $totalReports = Complaint::query()->count();
        $resolvedReports = Complaint::query()->where('status', ComplaintStatus::Resolved->value)->count();
        $completionRate = $totalReports > 0 ? round(($resolvedReports / $totalReports) * 100, 1) : 0.0;

        $reportsCurrent30 = Complaint::query()->where('submitted_at', '>=', $start30d)->count();
        $reportsPrev30 = Complaint::query()->whereBetween('submitted_at', [$prev30dStart, $prev30dEnd])->count();
        $reportsGrowthPct = $reportsPrev30 > 0
            ? round((($reportsCurrent30 - $reportsPrev30) / $reportsPrev30) * 100, 1)
            : ($reportsCurrent30 > 0 ? 100.0 : 0.0);

        $resolvedCurrent30 = Complaint::query()
            ->where('status', ComplaintStatus::Resolved->value)
            ->where('submitted_at', '>=', $start30d)
            ->count();
        $resolvedPrev30 = Complaint::query()
            ->where('status', ComplaintStatus::Resolved->value)
            ->whereBetween('submitted_at', [$prev30dStart, $prev30dEnd])
            ->count();
        $rateCurrent30 = $reportsCurrent30 > 0 ? ($resolvedCurrent30 / $reportsCurrent30) * 100 : 0.0;
        $ratePrev30 = $reportsPrev30 > 0 ? ($resolvedPrev30 / $reportsPrev30) * 100 : 0.0;
        $completionGrowthPct = $reportsPrev30 > 0 ? round($rateCurrent30 - $ratePrev30, 1) : 0.0;

        $totalUsers = User::query()->count();
        $usersCurrent30 = User::query()->where('created_at', '>=', $start30d)->count();
        $usersPrev30 = User::query()->whereBetween('created_at', [$prev30dStart, $prev30dEnd])->count();
        $usersGrowthPct = $usersPrev30 > 0
            ? round((($usersCurrent30 - $usersPrev30) / $usersPrev30) * 100, 1)
            : ($usersCurrent30 > 0 ? 100.0 : 0.0);

        $newDepartments30d = Department::query()
            ->where('is_active', true)
            ->where('created_at', '>=', $start30d)
            ->count();

        $windowComplaints = Complaint::query()
            ->where('submitted_at', '>=', $start30d)
            ->orWhere('resolved_at', '>=', $start30d)
            ->get(['submitted_at', 'resolved_at']);

        $trend = [];
        for ($bucket = 0; $bucket < 10; $bucket++) {
            $bucketStart = $start30d->copy()->addDays($bucket * 3);
            $bucketEnd = $bucket === 9
                ? $now->copy()->endOfDay()
                : $bucketStart->copy()->addDays(2)->endOfDay();

            $incoming = $windowComplaints->filter(function (Complaint $c) use ($bucketStart, $bucketEnd): bool {
                return $c->submitted_at !== null && $c->submitted_at->between($bucketStart, $bucketEnd);
            })->count();

            $resolved = $windowComplaints->filter(function (Complaint $c) use ($bucketStart, $bucketEnd): bool {
                return $c->resolved_at !== null && $c->resolved_at->between($bucketStart, $bucketEnd);
            })->count();

            $trend[] = [
                'label' => $bucketStart->locale('id')->translatedFormat('j M'),
                'incoming' => $incoming,
                'resolved' => $resolved,
            ];
        }

        $categoryCounts = Complaint::query()->get(['category_id'])->countBy('category_id');
        $categoryDistribution = ComplaintCategory::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(function (ComplaintCategory $cat) use ($categoryCounts, $totalReports): array {
                $count = (int) ($categoryCounts->get($cat->id, 0));

                return [
                    'id' => $cat->id,
                    'name' => $cat->name,
                    'count' => $count,
                    'percentage' => $totalReports > 0 ? (int) round(($count / $totalReports) * 100) : 0,
                ];
            })
            ->sortByDesc('count')
            ->values();

        $departmentPerformance = Department::query()
            ->where('is_active', true)
            ->with(['complaints' => fn ($query) => $query->select(['id', 'department_id', 'status', 'submitted_at', 'resolved_at'])])
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(function (Department $dept): array {
                $totalTickets = $dept->complaints->count();
                $resolvedList = $dept->complaints->filter(
                    fn (Complaint $c): bool => $c->status === ComplaintStatus::Resolved
                );
                $resolvedTickets = $resolvedList->count();
                $deptCompletionRate = $totalTickets > 0 ? (int) round(($resolvedTickets / $totalTickets) * 100) : 0;

                $slaHoursList = $resolvedList
                    ->filter(fn (Complaint $c): bool => $c->submitted_at !== null && $c->resolved_at !== null)
                    ->map(fn (Complaint $c): float => max(0.1, $c->submitted_at->diffInMinutes($c->resolved_at) / 60));

                $avgSlaHours = $slaHoursList->isNotEmpty() ? round((float) $slaHoursList->avg(), 1) : 0.0;

                return [
                    'id' => $dept->id,
                    'name' => $dept->name,
                    'total_tickets' => $totalTickets,
                    'resolved_tickets' => $resolvedTickets,
                    'completion_rate' => $deptCompletionRate,
                    'avg_sla_hours' => $avgSlaHours,
                    'status' => $totalTickets > 0 && $deptCompletionRate < 85 ? 'Review' : 'Aktif',
                ];
            })
            ->sortByDesc('total_tickets')
            ->values();

        return response()->json([
            'data' => [
                'settings' => $visibleSettings,
                'user_counts' => $userCounts,
                'staff_users' => $staffUsers,
                'departments' => $departments,
                'recent_complaints' => ComplaintResource::collection($recentComplaints),
                'audit_logs' => $auditLogs,
                'overview' => [
                    'kpis' => [
                        'total_reports' => $totalReports,
                        'reports_growth_pct' => $reportsGrowthPct,
                        'completion_rate' => $completionRate,
                        'completion_growth_pct' => $completionGrowthPct,
                        'active_departments' => $departments->count(),
                        'new_departments_30d' => $newDepartments30d,
                        'total_users' => $totalUsers,
                        'users_growth_pct' => $usersGrowthPct,
                    ],
                    'trend' => $trend,
                    'category_distribution' => $categoryDistribution,
                    'department_performance' => $departmentPerformance,
                ],
                'integrations' => [
                    [
                        'key' => 'whatsapp',
                        'name' => 'WhatsApp Business Cloud API',
                        'status' => $waReady ? 'Aktif (Terhubung)' : 'Siap Dikonfigurasi',
                        'active' => $waReady,
                        'webhook_path' => '/api/v1/webhooks/whatsapp',
                        'configured_fields' => [
                            'whatsapp_phone_number_id' => filled($waPhoneId),
                            'whatsapp_access_token' => filled($waToken),
                            'whatsapp_app_secret' => filled($waSecret),
                            'whatsapp_verify_token' => filled($settingMap->get('whatsapp_verify_token') ?: config('laporin.whatsapp.verify_token')),
                        ],
                    ],
                    [
                        'key' => 'telegram',
                        'name' => 'Telegram Bot API',
                        'status' => $tgReady ? 'Aktif (Terhubung)' : 'Siap Dikonfigurasi',
                        'active' => $tgReady,
                        'webhook_path' => '/api/v1/webhooks/telegram',
                        'configured_fields' => [
                            'telegram_bot_token' => filled($tgToken),
                            'telegram_webhook_secret' => filled($tgSecret),
                        ],
                    ],
                    [
                        'key' => 'map',
                        'name' => 'Peta (Leaflet + OpenStreetMap)',
                        'status' => 'Aktif',
                        'active' => true,
                    ],
                    [
                        'key' => 'database',
                        'name' => 'Database ('.config('database.default').')',
                        'status' => $dbConnected ? 'Terhubung' : 'Terputus',
                        'active' => $dbConnected,
                    ],
                ],
            ],
        ]);
    }

    public function updateIntegrations(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'channel' => ['required', Rule::in(['whatsapp', 'telegram'])],
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'string', 'max:500'],
        ]);

        $allowedKeys = $validated['channel'] === 'whatsapp'
            ? [
                'whatsapp_phone_number_id',
                'whatsapp_access_token',
                'whatsapp_app_secret',
                'whatsapp_verify_token',
            ]
            : [
                'telegram_bot_token',
                'telegram_webhook_secret',
            ];

        foreach ($allowedKeys as $key) {
            if (! array_key_exists($key, $validated['settings'])) {
                continue;
            }
            $value = trim((string) ($validated['settings'][$key] ?? ''));
            if ($value === '') {
                continue;
            }
            SystemSetting::query()->updateOrCreate(
                ['key' => $key],
                [
                    'value' => $value,
                    'group' => 'integrations',
                ],
            );
        }

        return response()->json([
            'message' => 'Konfigurasi integrasi berhasil disimpan.',
        ]);
    }

    public function testIntegration(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'key' => ['required', Rule::in(['whatsapp', 'telegram', 'map', 'database'])],
        ]);

        $settingMap = SystemSetting::query()
            ->where('group', 'integrations')
            ->pluck('value', 'key');

        $key = $validated['key'];

        if ($key === 'database') {
            try {
                DB::select('SELECT 1');

                return response()->json([
                    'data' => [
                        'ok' => true,
                        'message' => 'Koneksi database '.config('database.default').' berjalan normal.',
                    ],
                ]);
            } catch (Throwable $e) {
                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Gagal terhubung ke database: '.$e->getMessage(),
                    ],
                ], 422);
            }
        }

        if ($key === 'map') {
            return response()->json([
                'data' => [
                    'ok' => true,
                    'message' => 'Layanan peta Leaflet & OpenStreetMap aktif dan siap menampilkan titik koordinat.',
                ],
            ]);
        }

        if ($key === 'telegram') {
            $token = $settingMap->get('telegram_bot_token') ?: config('laporin.telegram.bot_token');
            if (! filled($token)) {
                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Token Telegram Bot belum diisi.',
                    ],
                ], 422);
            }

            try {
                $response = Http::timeout(5)->get("https://api.telegram.org/bot{$token}/getMe");
                if ($response->successful() && ($response->json('ok') === true)) {
                    $username = $response->json('result.username') ?? 'bot';

                    return response()->json([
                        'data' => [
                            'ok' => true,
                            'message' => "Telegram Bot @{$username} terhubung dan aktif.",
                        ],
                    ]);
                }

                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Token Telegram ditolak oleh API Telegram.',
                    ],
                ], 422);
            } catch (Throwable) {
                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Tidak dapat menjangkau api.telegram.org dari server.',
                    ],
                ], 422);
            }
        }

        // WhatsApp Business Cloud API
        $waToken = $settingMap->get('whatsapp_access_token') ?: config('laporin.whatsapp.access_token');
        $waPhoneId = $settingMap->get('whatsapp_phone_number_id') ?: config('laporin.whatsapp.phone_number_id');
        $waSecret = $settingMap->get('whatsapp_app_secret') ?: config('laporin.whatsapp.app_secret');

        if (! filled($waToken) || ! filled($waSecret)) {
            return response()->json([
                'data' => [
                    'ok' => false,
                    'message' => 'Access Token dan App Secret WhatsApp belum lengkap.',
                ],
            ], 422);
        }

        if (filled($waPhoneId)) {
            try {
                $version = config('laporin.whatsapp.api_version', 'v21.0');
                $response = Http::timeout(5)
                    ->withToken((string) $waToken)
                    ->get("https://graph.facebook.com/{$version}/{$waPhoneId}");

                if ($response->successful()) {
                    $displayPhone = $response->json('display_phone_number') ?? $waPhoneId;

                    return response()->json([
                        'data' => [
                            'ok' => true,
                            'message' => "WhatsApp Cloud API aktif ({$displayPhone}).",
                        ],
                    ]);
                }

                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Kredensial WhatsApp tidak valid atau Phone Number ID tidak ditemukan.',
                    ],
                ], 422);
            } catch (Throwable) {
                return response()->json([
                    'data' => [
                        'ok' => false,
                        'message' => 'Tidak dapat menjangkau graph.facebook.com dari server.',
                    ],
                ], 422);
            }
        }

        return response()->json([
            'data' => [
                'ok' => true,
                'message' => 'Access Token & App Secret WhatsApp tersimpan. Isi Phone Number ID untuk verifikasi ke Meta Graph API.',
            ],
        ]);
    }

    public function setTelegramWebhook(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'public_url' => ['nullable', 'url', 'max:255'],
        ]);

        $token = SystemSetting::getIntegrationValue(
            'telegram_bot_token',
            config('laporin.telegram.bot_token'),
        );
        $secret = SystemSetting::getIntegrationValue(
            'telegram_webhook_secret',
            config('laporin.telegram.webhook_secret'),
        );

        if (! filled($token)) {
            return response()->json([
                'data' => [
                    'ok' => false,
                    'message' => 'Simpan Telegram Bot Token terlebih dahulu sebelum mendaftarkan webhook.',
                ],
            ], 422);
        }

        $baseUrl = rtrim((string) ($validated['public_url'] ?? config('app.url')), '/');
        if (! str_starts_with($baseUrl, 'https://')) {
            return response()->json([
                'data' => [
                    'ok' => false,
                    'message' => 'URL backend untuk webhook Telegram wajib menggunakan https:// (misalnya hasil herd share atau domain hosting).',
                ],
            ], 422);
        }

        $webhookUrl = $baseUrl.'/api/v1/webhooks/telegram';

        try {
            $payload = ['url' => $webhookUrl];
            if (filled($secret)) {
                $payload['secret_token'] = $secret;
            }

            $response = Http::timeout(8)->post("https://api.telegram.org/bot{$token}/setWebhook", $payload);
            if ($response->successful() && ($response->json('ok') === true)) {
                return response()->json([
                    'data' => [
                        'ok' => true,
                        'message' => "Webhook Telegram berhasil diaktifkan ke {$webhookUrl}",
                    ],
                ]);
            }

            return response()->json([
                'data' => [
                    'ok' => false,
                    'message' => (string) ($response->json('description') ?? 'Gagal mendaftarkan webhook ke Telegram.'),
                ],
            ], 422);
        } catch (Throwable) {
            return response()->json([
                'data' => [
                    'ok' => false,
                    'message' => 'Tidak dapat menjangkau api.telegram.org dari server.',
                ],
            ], 422);
        }
    }

    public function simulateBotMessage(Request $request, BotFlowService $botFlowService): JsonResponse
    {
        $validated = $request->validate([
            'channel' => ['required', Rule::in(['whatsapp', 'telegram'])],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        $channel = $validated['channel'] === 'whatsapp'
            ? ComplaintChannel::Whatsapp
            : ComplaintChannel::Telegram;

        $reply = $botFlowService->handleInbound(
            channel: $channel,
            messageId: 'sim-'.uniqid('', true),
            senderId: 'superadmin-simulator',
            text: $validated['message'],
        );

        return response()->json([
            'data' => [
                'reply' => $reply ?? '(Pesan diabaikan / duplikat)',
            ],
        ]);
    }

    public function createStaffUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', Rule::in([
                RoleName::SuperAdmin->value,
                RoleName::Admin->value,
                RoleName::Officer->value,
                RoleName::Citizen->value,
            ])],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
        ]);

        $staff = User::query()->create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'password' => $validated['password'],
            'role' => RoleName::from($validated['role']),
            'department_id' => $validated['department_id'] ?? null,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $staff->load('department:id,name');

        /** @var User $actor */
        $actor = $request->user();

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'staff.created',
            'auditable_type' => User::class,
            'auditable_id' => $staff->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Akun pengguna berhasil dibuat.',
            'data' => [
                'id' => $staff->id,
                'name' => $staff->name,
                'email' => $staff->email,
                'phone' => $staff->phone,
                'role' => $staff->role?->value ?? $validated['role'],
                'is_active' => (bool) $staff->is_active,
                'department' => $staff->department ? [
                    'id' => $staff->department->id,
                    'name' => $staff->department->name,
                ] : null,
            ],
        ], 201);
    }

    public function updateStaffUser(Request $request, User $staffUser): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($staffUser->id)],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique('users', 'phone')->ignore($staffUser->id)],
            'password' => ['nullable', 'string', 'min:8'],
            'role' => ['required', Rule::in([
                RoleName::SuperAdmin->value,
                RoleName::Admin->value,
                RoleName::Officer->value,
                RoleName::Citizen->value,
            ])],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if ($staffUser->id === $actor->id) {
            if ($validated['role'] !== RoleName::SuperAdmin->value) {
                return response()->json([
                    'message' => 'Anda tidak dapat menurunkan role akun Super Admin Anda sendiri.',
                ], 422);
            }
            if (array_key_exists('is_active', $validated) && ! $validated['is_active']) {
                return response()->json([
                    'message' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
                ], 422);
            }
        }

        $updates = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'role' => RoleName::from($validated['role']),
            'department_id' => in_array($validated['role'], [RoleName::Admin->value, RoleName::Officer->value], true)
                ? ($validated['department_id'] ?? null)
                : null,
        ];

        if (! empty($validated['password'])) {
            $updates['password'] = $validated['password'];
        }

        if (array_key_exists('is_active', $validated)) {
            $updates['is_active'] = (bool) $validated['is_active'];
        }

        $staffUser->update($updates);

        if (! $staffUser->is_active) {
            ApiToken::query()->where('user_id', $staffUser->id)->delete();
        }

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'staff.updated',
            'auditable_type' => User::class,
            'auditable_id' => $staffUser->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $staffUser->load('department:id,name');

        return response()->json([
            'message' => 'Akun pengguna berhasil diperbarui.',
            'data' => [
                'id' => $staffUser->id,
                'name' => $staffUser->name,
                'email' => $staffUser->email,
                'phone' => $staffUser->phone,
                'role' => $staffUser->role?->value ?? $validated['role'],
                'is_active' => (bool) $staffUser->is_active,
                'department' => $staffUser->department ? [
                    'id' => $staffUser->department->id,
                    'name' => $staffUser->department->name,
                ] : null,
            ],
        ]);
    }

    public function toggleStaffUserStatus(Request $request, User $staffUser): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        if ($staffUser->id === $actor->id) {
            return response()->json([
                'message' => 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
            ], 422);
        }

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $staffUser->update([
            'is_active' => (bool) $validated['is_active'],
        ]);

        if (! $staffUser->is_active) {
            ApiToken::query()->where('user_id', $staffUser->id)->delete();
        }

        /** @var User $actor */
        $actor = $request->user();

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => $staffUser->is_active ? 'staff.activated' : 'staff.suspended',
            'auditable_type' => User::class,
            'auditable_id' => $staffUser->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $staffUser->load('department:id,name');

        return response()->json([
            'message' => $staffUser->is_active
                ? 'Akun berhasil diaktifkan kembali.'
                : 'Akun berhasil dihentikan.',
            'data' => [
                'id' => $staffUser->id,
                'name' => $staffUser->name,
                'email' => $staffUser->email,
                'phone' => $staffUser->phone,
                'role' => $staffUser->role?->value ?? 'officer',
                'is_active' => (bool) $staffUser->is_active,
                'department' => $staffUser->department ? [
                    'id' => $staffUser->department->id,
                    'name' => $staffUser->department->name,
                ] : null,
            ],
        ]);
    }

    public function deleteStaffUser(Request $request, User $staffUser): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        if ($staffUser->id === $actor->id) {
            return response()->json([
                'message' => 'Anda tidak dapat menghapus akun Anda sendiri.',
            ], 422);
        }

        $deletedId = $staffUser->id;

        ApiToken::query()->where('user_id', $deletedId)->delete();
        $staffUser->delete();

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'staff.deleted',
            'auditable_type' => User::class,
            'auditable_id' => $deletedId,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Akun staf berhasil dihapus.',
        ]);
    }

    public function createDepartment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:150'],
            'code' => ['required', 'string', 'min:2', 'max:30', 'unique:departments,code'],
        ]);

        $department = Department::query()->create([
            'name' => $validated['name'],
            'code' => strtoupper(trim($validated['code'])),
            'is_active' => true,
        ]);

        /** @var User $actor */
        $actor = $request->user();

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'department.created',
            'auditable_type' => Department::class,
            'auditable_id' => $department->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Instansi/OPD berhasil ditambahkan.',
            'data' => [
                'id' => $department->id,
                'name' => $department->name,
            ],
        ], 201);
    }

    public function updateSystemSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'string', 'max:500'],
        ]);

        /** @var User $actor */
        $actor = $request->user();

        foreach ($validated['settings'] as $key => $value) {
            if (! is_string($key) || str_contains($key, 'secret') || str_contains($key, 'token')) {
                continue;
            }
            SystemSetting::query()->where('key', $key)->update([
                'value' => $value !== null ? trim($value) : null,
            ]);
        }

        AuditLog::query()->create([
            'actor_user_id' => $actor->id,
            'action' => 'settings.updated',
            'auditable_type' => SystemSetting::class,
            'auditable_id' => null,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Konfigurasi sistem berhasil diperbarui.',
        ]);
    }
}
