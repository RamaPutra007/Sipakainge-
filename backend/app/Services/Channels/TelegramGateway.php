<?php

declare(strict_types=1);

namespace App\Services\Channels;

use App\Models\SystemSetting;
use App\Support\Contracts\MessagingGateway;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TelegramGateway implements MessagingGateway
{
    public function sendText(string $recipientId, string $message): void
    {
        $botToken = SystemSetting::getIntegrationValue(
            'telegram_bot_token',
            config('laporin.telegram.bot_token'),
        );

        if (! $botToken) {
            Log::info('TelegramGateway skipped send (bot token not configured).');

            return;
        }

        $response = Http::post("https://api.telegram.org/bot{$botToken}/sendMessage", [
            'chat_id' => $recipientId,
            'text' => $message,
        ]);

        if ($response->failed()) {
            Log::warning('TelegramGateway failed to send message.', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
        }
    }
}
