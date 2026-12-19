<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\ComplaintUrgency;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Complaint extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'ticket_number',
        'user_id',
        'category_id',
        'department_id',
        'assigned_officer_id',
        'duplicate_of_id',
        'title',
        'description',
        'status',
        'urgency',
        'channel',
        'is_anonymous',
        'tracking_code_hash',
        'is_overdue',
        'sla_due_at',
        'submitted_at',
        'verified_at',
        'resolved_at',
        'rating',
        'rating_feedback',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'tracking_code_hash',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ComplaintStatus::class,
            'urgency' => ComplaintUrgency::class,
            'channel' => ComplaintChannel::class,
            'is_anonymous' => 'boolean',
            'is_overdue' => 'boolean',
            'sla_due_at' => 'datetime',
            'submitted_at' => 'datetime',
            'verified_at' => 'datetime',
            'resolved_at' => 'datetime',
            'rating' => 'integer',
        ];
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ComplaintCategory::class, 'category_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function assignedOfficer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_officer_id');
    }

    public function location(): HasOne
    {
        return $this->hasOne(ComplaintLocation::class);
    }

    public function reporterContact(): HasOne
    {
        return $this->hasOne(ComplaintReporterContact::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ComplaintAttachment::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(ComplaintHistory::class)->orderByDesc('created_at')->orderByDesc('id');
    }
}
