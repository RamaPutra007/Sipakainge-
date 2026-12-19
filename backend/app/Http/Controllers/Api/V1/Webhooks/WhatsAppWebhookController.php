<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Webhooks;

use App\Enums\ComplaintChannel;
use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\Channels\BotFlowService;
use App\Services\Channels\WhatsAppGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class WhatsAppWebhookController extends Controller
{
    public function __construct(
        private readonly BotFlowService $botFlowService,
        private readonly WhatsAppGateway $whatsAppGateway,
    ) {}

    public function verify(Request $request): Response
    {
        $mode = $request->query('hub_mode');
        $token = (string) $request->query('hub_verify_token', '');
        $challenge = (string) $request->query('hub_challenge', '');
        $expectedToken = (string) (SystemSetting::getIntegrationValue(
            'whatsapp_verify_token',
            config('laporin.whatsapp.verify_token'),
        ) ?? '');

        if ($mode === 'subscribe' && $expectedToken !== '' && hash_equals($expectedToken, $token)) {
            return response($challenge, 200)->header('Content-Type', 'text/plain');
        }

        return response()->json(['message' => 'Verifikasi webhook WhatsApp gagal.'], 403);
    }

    public function handle(Request $request): JsonResponse
    {
        $entries = $request->input('entry', []);

        if (! is_array($entries)) {
            return response()->json(['status' => 'ignored']);
        }

        foreach ($entries as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                $messages = $change['value']['messages'] ?? [];
                foreach ($messages as $message) {
                    $messageId = (string) ($message['id'] ?? '');
                    $senderId = (string) ($message['from'] ?? '');

                    if ($messageId === '' || $senderId === '') {
                        continue;
                    }

                    $text = $message['text']['body'] ?? null;
                    $lat = isset($message['location']['latitude']) ? (float) $message['location']['latitude'] : null;
                    $lng = isset($message['location']['longitude']) ? (float) $message['location']['longitude'] : null;

                    $reply = $this->botFlowService->handleInbound(
                        channel: ComplaintChannel::Whatsapp,
                        messageId: $messageId,
                        senderId: $senderId,
                        text: is_string($text) ? $text : null,
                        latitude: $lat,
                        longitude: $lng,
                    );

                    if ($reply !== null) {
                        $this->whatsAppGateway->sendText($senderId, $reply);
                    }
                }
            }
        }

        return response()->json(['status' => 'ok']);
    }
}
