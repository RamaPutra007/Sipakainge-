<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\RoleName;
use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\ApiToken;
use App\Models\AuditLog;
use App\Models\Complaint;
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
            ->with(['category', 'department', 'location', 'histories'])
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
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::enum(ComplaintStatus::class)],
            'note' => ['nullable', 'string', 'max:2000'],
            'reason' => ['nullable', 'string', 'max:1000'],
            'estimated_follow_up_at' => ['nullable', 'date'],
            'visibility' => ['nullable', 'string', Rule::in(['public', 'internal'])],
        ]);

        /** @var User $actor */
        $actor = $request->user();
        $actor->loadMissing('department');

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

        return response()->json([
            'data' => new ComplaintResource($updated),
        ]);
    }

    public function admin(Request $request): JsonResponse
    {
        $request->attributes->set('include_internal_history', true);

        $complaints = Complaint::query()
            ->with(['category', 'department', 'location'])
            ->latest('submitted_at')
            ->limit(50)
            ->get();

        $departments = Department::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'code']);
        $officersCount = User::query()->where('role', RoleName::Officer->value)->where('is_active', true)->count();

        $auditLogs = AuditLog::query()
            ->latest('id')
            ->limit(10)
            ->get(['id', 'action', 'auditable_type', 'auditable_id', 'metadata', 'created_at']);

        return response()->json([
            'data' => [
                'summary' => [
                    'overdue' => Complaint::query()->where('is_overdue', true)->count(),
                    'departments' => $departments->count(),
                    'officers' => $officersCount,
                ],
                'complaints' => ComplaintResource::collection($complaints),
                'departments' => $departments,
                'audit_logs' => $auditLogs,
            ],
        ]);
    }

    public function assignComplaint(Request $request, Complaint $complaint): JsonResponse
    {
        $validated = $request->validate([
            'department_id' => ['required', 'integer', 'exists:departments,id'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        /** @var User $actor */
        $actor = $request->user();

        DB::transaction(function () use ($complaint, $validated, $actor): void {
            $complaint->update([
                'department_id' => $validated['department_id'],
            ]);

            DB::table('complaint_assignments')->insert([
                'complaint_id' => $complaint->id,
                'department_id' => $validated['department_id'],
                'assigned_by_user_id' => $actor->id,
                'reason' => $validated['reason'] ?? 'Distribusi admin',
                'created_at' => now(),
            ]);

            AuditLog::query()->create([
                'actor_user_id' => $actor->id,
                'action' => 'complaints.assigned',
                'auditable_type' => Complaint::class,
                'auditable_id' => $complaint->id,
                'metadata' => ['department_id' => $validated['department_id']],
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'data' => new ComplaintResource($complaint->fresh(['category', 'department', 'location'])),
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
            ->whereIn('role', [RoleName::Admin->value, RoleName::Officer->value])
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
            ->with(['category', 'department', 'location'])
            ->latest('submitted_at')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => [
                'settings' => $visibleSettings,
                'user_counts' => $userCounts,
                'staff_users' => $staffUsers,
                'departments' => $departments,
                'recent_complaints' => ComplaintResource::collection($recentComplaints),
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
            'role' => ['required', Rule::in([RoleName::Admin->value, RoleName::Officer->value])],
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
            'message' => 'Akun staf berhasil dibuat.',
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

    public function toggleStaffUserStatus(Request $request, User $staffUser): JsonResponse
    {
        if (! in_array($staffUser->role, [RoleName::Admin, RoleName::Officer], true)) {
            return response()->json([
                'message' => 'Hanya akun Admin dan Petugas yang dapat dikelola melalui menu ini.',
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
        if (! in_array($staffUser->role, [RoleName::Admin, RoleName::Officer], true)) {
            return response()->json([
                'message' => 'Hanya akun Admin dan Petugas yang dapat dihapus melalui menu ini.',
            ], 422);
        }

        /** @var User $actor */
        $actor = $request->user();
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
}
