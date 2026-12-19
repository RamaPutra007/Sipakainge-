<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ComplaintChannel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComplaintReporterContact extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'complaint_id',
        'channel',
        'encrypted_contact',
        'contact_blind_index',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'encrypted_contact',
        'contact_blind_index',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'channel' => ComplaintChannel::class,
            'encrypted_contact' => 'encrypted',
        ];
    }

    public function complaint(): BelongsTo
    {
        return $this->belongsTo(Complaint::class);
    }
}
