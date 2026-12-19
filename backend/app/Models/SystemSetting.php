<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'key',
        'value',
        'group',
    ];

    public static function getIntegrationValue(string $key, mixed $fallback = null): ?string
    {
        $dbValue = static::query()
            ->where('key', $key)
            ->value('value');

        if (is_string($dbValue) && trim($dbValue) !== '') {
            return trim($dbValue);
        }

        if (is_string($fallback) && trim($fallback) !== '') {
            return trim($fallback);
        }

        return null;
    }
}
