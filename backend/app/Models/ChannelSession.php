<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ComplaintChannel;
use Illuminate\Database\Eloquent\Model;

class ChannelSession extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'channel',
        'sender_hash',
        'state',
        'payload',
        'expires_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'channel' => ComplaintChannel::class,
            'payload' => 'array',
            'expires_at' => 'datetime',
        ];
    }
}
