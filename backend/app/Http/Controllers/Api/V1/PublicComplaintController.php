<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAnonymousComplaintRequest;
use App\Http\Resources\ComplaintResource;
use App\Models\Complaint;
use App\Models\ComplaintCategory;
use App\Services\Complaint\ComplaintService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PublicComplaintController extends Controller
{
    public function __construct(private readonly ComplaintService $complaintService) {}

    public function categories(): JsonResponse
    {
        $categories = ComplaintCategory::query()
            ->with('department:id,name,code')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $categories]);
    }

    public function storeAnonymous(StoreAnonymousComplaintRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $channel = isset($validated['channel'])
            ? ComplaintChannel::from($validated['channel'])
            : ComplaintChannel::Web;

        $result = $this->complaintService->create(
            data: array_merge($validated, ['is_anonymous' => true]),
            actor: null,
            channel: $channel,
        );

        return response()->json([
            'data' => new ComplaintResource($result['complaint']),
            'meta' => [
                'tracking_code' => $result['tracking_code'],
            ],
        ], 201);
    }

    public function storeAuthenticated(StoreAnonymousComplaintRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $channel = isset($validated['channel'])
            ? ComplaintChannel::from($validated['channel'])
            : ComplaintChannel::Web;

        $result = $this->complaintService->create(
            data: array_merge($validated, [
                'is_anonymous' => $request->boolean('is_anonymous', false),
            ]),
            actor: $request->user(),
            channel: $channel,
        );

        return response()->json([
            'data' => new ComplaintResource($result['complaint']),
            'meta' => [
                'tracking_code' => $result['tracking_code'],
            ],
        ], 201);
    }

    public function listPublic(Request $request): JsonResponse
    {
        $query = Complaint::query()
            ->with(['category', 'department', 'location', 'histories', 'attachments', 'reporter:id,name'])
            ->latest('submitted_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('urgency')) {
            $query->where('urgency', $request->string('urgency')->toString());
        }

        if ($request->filled('q')) {
            $term = $request->string('q')->trim()->toString();
            $hashed = hash('sha256', $term);
            $likeOp = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';

            $query->where(function ($q) use ($term, $hashed, $likeOp): void {
                $q->where('ticket_number', $likeOp, "%{$term}%")
                    ->orWhere('tracking_code_hash', $hashed)
                    ->orWhere('title', $likeOp, "%{$term}%")
                    ->orWhereHas('location', function ($locQuery) use ($term, $likeOp): void {
                        $locQuery->where('address_text', $likeOp, "%{$term}%");
                    });
            });
        }

        $complaints = $query->limit(20)->get();

        return response()->json([
            'data' => ComplaintResource::collection($complaints),
        ]);
    }

    public function track(string $ticketOrCode): JsonResponse
    {
        $hashedCode = hash('sha256', $ticketOrCode);

        $complaint = Complaint::query()
            ->with(['category', 'department', 'location', 'histories', 'attachments', 'reporter:id,name'])
            ->where('ticket_number', $ticketOrCode)
            ->orWhere('tracking_code_hash', $hashedCode)
            ->first();

        if ($complaint === null) {
            return response()->json([
                'message' => 'Laporan tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'data' => new ComplaintResource($complaint),
        ]);
    }

    public function mapLocations(Request $request): JsonResponse
    {
        $query = Complaint::query()
            ->with(['category:id,name,slug,icon', 'location', 'attachments', 'reporter:id,name'])
            ->latest('submitted_at')
            ->limit(100);

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        if ($request->filled('q')) {
            $term = $request->string('q')->trim()->toString();
            $likeOp = DB::connection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
            $query->where(function ($q) use ($term, $likeOp): void {
                $q->where('ticket_number', $likeOp, "%{$term}%")
                    ->orWhere('title', $likeOp, "%{$term}%")
                    ->orWhereHas('location', function ($locQuery) use ($term, $likeOp): void {
                        $locQuery->where('address_text', $likeOp, "%{$term}%");
                    });
            });
        }

        return response()->json([
            'data' => ComplaintResource::collection($query->get()),
        ]);
    }

    public function summary(): JsonResponse
    {
        $total = Complaint::query()->count();
        $resolved = Complaint::query()->where('status', ComplaintStatus::Resolved)->count();
        $inProgress = Complaint::query()
            ->whereIn('status', [
                ComplaintStatus::Pending,
                ComplaintStatus::Verified,
                ComplaintStatus::InProgress,
                ComplaintStatus::OnHold,
            ])
            ->count();

        return response()->json([
            'data' => [
                'total' => $total,
                'resolved' => $resolved,
                'in_progress' => $inProgress,
            ],
        ]);
    }
}
