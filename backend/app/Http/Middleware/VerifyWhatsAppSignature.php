<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyWhatsAppSignature
{
    public function handle(Request $request, Closure $next): Response
    {
        $appSecret = (string) (SystemSetting::getIntegrationValue(
            'whatsapp_app_secret',
            config('laporin.whatsapp.app_secret'),
        ) ?? '');

        if ($appSecret === '') {
            return response()->json(['message' => 'WhatsApp webhook secret belum dikonfigurasi.'], 503);
        }

        $signatureHeader = (string) $request->header('X-Hub-Signature-256', '');
        $expected = 'sha256='.hash_hmac('sha256', $request->getContent(), $appSecret);

        if ($signatureHeader === '' || ! hash_equals($expected, $signatureHeader)) {
            return response()->json(['message' => 'Tanda tangan webhook WhatsApp tidak valid.'], 403);
        }

        return $next($request);
    }
}
