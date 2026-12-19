<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\ComplaintStatus;
use App\Enums\RoleName;
use App\Http\Controllers\Controller;
use App\Http\Resources\ComplaintResource;
use App\Models\AuditLog;
use App\Models\Complaint;
use App\Models\Department;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\Tracking\ComplaintTrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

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
                    ->orWhere('assigned_officer_id', $user->id);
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
        $settings = SystemSetting::query()->orderBy('group')->orderBy('key')->get(['key', 'value', 'group']);

        $userCounts = [
            'citizen' => User::query()->where('role', RoleName::Citizen->value)->count(),
            'officer' => User::query()->where('role', RoleName::Officer->value)->count(),
            'admin' => User::query()->where('role', RoleName::Admin->value)->count(),
            'super_admin' => User::query()->where('role', RoleName::SuperAdmin->value)->count(),
        ];

        return response()->json([
            'data' => [
                'settings' => $settings,
                'user_counts' => $userCounts,
                'integrations' => [
                    ['name' => 'WhatsApp Business Cloud API', 'status' => 'Belum Terhubung'],
                    ['name' => 'Telegram Bot API', 'status' => 'Belum Terhubung'],
                    ['name' => 'Peta (Leaflet + OpenStreetMap)', 'status' => 'Aktif'],
                    ['name' => 'Database MySQL (Laporan+)', 'status' => 'Terhubung'],
                ],
            ],
        ]);
    }
}
