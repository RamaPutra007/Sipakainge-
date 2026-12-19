<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Webhooks;

use App\Enums\ComplaintChannel;
use App\Http\Controllers\Controller;
use App\Services\Channels\BotFlowService;
use App\Services\Channels\TelegramGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramWebhookController extends Controller
{
    public function __construct(
        private readonly BotFlowService $botFlowService,
        private readonly TelegramGateway $telegramGateway,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $message = $request->input('message');

        if (! is_array($message)) {
            return response()->json(['status' => 'ignored']);
        }

        $messageId = (string) ($request->input('update_id') ?? $message['message_id'] ?? '');
        $chatId = (string) ($message['chat']['id'] ?? '');

        if ($messageId === '' || $chatId === '') {
            return response()->json(['status' => 'ignored']);
        }

        $text = $message['text'] ?? null;
        $lat = isset($message['location']['latitude']) ? (float) $message['location']['latitude'] : null;
        $lng = isset($message['location']['longitude']) ? (float) $message['location']['longitude'] : null;

        $reply = $this->botFlowService->handleInbound(
            channel: ComplaintChannel::Telegram,
            messageId: $messageId,
            senderId: $chatId,
            text: is_string($text) ? $text : null,
            latitude: $lat,
            longitude: $lng,
        );

        if ($reply !== null) {
            $this->telegramGateway->sendText($chatId, $reply);
        }

        return response()->json(['status' => 'ok']);
    }
}
