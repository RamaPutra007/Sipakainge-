<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyTelegramSecret
{
    public function handle(Request $request, Closure $next): Response
    {
        $expectedSecret = (string) (SystemSetting::getIntegrationValue(
            'telegram_webhook_secret',
            config('laporin.telegram.webhook_secret'),
        ) ?? '');

        if ($expectedSecret === '') {
            return response()->json(['message' => 'Telegram webhook secret belum dikonfigurasi.'], 503);
        }

        $provided = (string) $request->header('X-Telegram-Bot-Api-Secret-Token', '');

        if ($provided === '' || ! hash_equals($expectedSecret, $provided)) {
            return response()->json(['message' => 'Secret token Telegram tidak valid.'], 403);
        }

        return $next($request);
    }
}
