<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ComplaintChannel;
use Illuminate\Database\Eloquent\Model;

class ChannelInboundMessage extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'channel',
        'message_id',
        'processed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'channel' => ComplaintChannel::class,
            'processed_at' => 'datetime',
        ];
    }
}
