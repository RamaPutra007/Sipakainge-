<?php

declare(strict_types=1);

namespace App\Services\Channels;

use App\Models\SystemSetting;
use App\Support\Contracts\MessagingGateway;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsAppGateway implements MessagingGateway
{
    public function sendText(string $recipientId, string $message): void
    {
        $phoneNumberId = SystemSetting::getIntegrationValue(
            'whatsapp_phone_number_id',
            config('laporin.whatsapp.phone_number_id'),
        );
        $accessToken = SystemSetting::getIntegrationValue(
            'whatsapp_access_token',
            config('laporin.whatsapp.access_token'),
        );
        $version = config('laporin.whatsapp.api_version', 'v21.0');

        if (! $phoneNumberId || ! $accessToken) {
            Log::info('WhatsAppGateway skipped send (credentials not configured).');

            return;
        }

        $response = Http::withToken($accessToken)
            ->post("https://graph.facebook.com/{$version}/{$phoneNumberId}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $recipientId,
                'type' => 'text',
                'text' => ['body' => $message],
            ]);

        if ($response->failed()) {
            Log::warning('WhatsAppGateway failed to send message.', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
        }
    }
}
