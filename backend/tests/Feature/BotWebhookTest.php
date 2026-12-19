<?php

declare(strict_types=1);

use App\Enums\ComplaintChannel;
use App\Models\Complaint;
use Database\Seeders\LaporinReferenceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->seed(LaporinReferenceSeeder::class);
    Http::fake();

    config()->set('laporin.whatsapp.app_secret', 'wa-test-secret');
    config()->set('laporin.whatsapp.verify_token', 'wa-verify-token');
    config()->set('laporin.whatsapp.phone_number_id', '123456789');
    config()->set('laporin.whatsapp.access_token', 'wa-access-token');

    config()->set('laporin.telegram.bot_token', 'tg-bot-token');
    config()->set('laporin.telegram.webhook_secret', 'tg-secret-token');
});

function sendWhatsAppMessage($test, string $messageId, string $from, array $messagePayload): TestResponse
{
    $body = json_encode([
        'entry' => [[
            'changes' => [[
                'value' => [
                    'messages' => [array_merge(['id' => $messageId, 'from' => $from], $messagePayload)],
                ],
            ]],
        ]],
    ], JSON_THROW_ON_ERROR);

    $signature = 'sha256='.hash_hmac('sha256', $body, 'wa-test-secret');

    return $test->call(
        'POST',
        '/api/v1/webhooks/whatsapp',
        [],
        [],
        [],
        [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_HUB_SIGNATURE_256' => $signature,
        ],
        $body,
    );
}

it('verifies whatsapp webhook challenge and rejects invalid HMAC signature', function (): void {
    $this->get('/api/v1/webhooks/whatsapp?hub_mode=subscribe&hub_verify_token=wa-verify-token&hub_challenge=12345')
        ->assertOk()
        ->assertSee('12345');

    $this->get('/api/v1/webhooks/whatsapp?hub_mode=subscribe&hub_verify_token=wrong&hub_challenge=12345')
        ->assertForbidden();

    $this->postJson('/api/v1/webhooks/whatsapp', ['entry' => []], [
        'X-Hub-Signature-256' => 'sha256=invalid',
    ])->assertForbidden();
});

it('processes guided whatsapp reporting flow and enforces idempotency', function (): void {
    sendWhatsAppMessage($this, 'wa-msg-1', '6281234567890', ['text' => ['body' => 'lapor']])->assertOk();
    sendWhatsAppMessage($this, 'wa-msg-2', '6281234567890', ['text' => ['body' => '1']])->assertOk();
    sendWhatsAppMessage($this, 'wa-msg-3', '6281234567890', ['text' => ['body' => 'Jalan berlubang parah di Jl. Pettarani']])->assertOk();
    sendWhatsAppMessage($this, 'wa-msg-4', '6281234567890', ['location' => ['latitude' => -5.1476, 'longitude' => 119.4327]])->assertOk();
    sendWhatsAppMessage($this, 'wa-msg-5', '6281234567890', ['text' => ['body' => 'ya']])->assertOk();

    // Duplicate message ID must not create a second complaint
    sendWhatsAppMessage($this, 'wa-msg-5', '6281234567890', ['text' => ['body' => 'ya']])->assertOk();

    expect(Complaint::query()->count())->toBe(1);
    $complaint = Complaint::query()->firstOrFail();
    expect($complaint->channel)->toBe(ComplaintChannel::Whatsapp);
    expect($complaint->is_anonymous)->toBeTrue();
});

it('rejects invalid telegram secret and creates complaint via telegram flow', function (): void {
    $this->postJson('/api/v1/webhooks/telegram', ['update_id' => 1], [
        'X-Telegram-Bot-Api-Secret-Token' => 'wrong-secret',
    ])->assertForbidden();

    $headers = ['X-Telegram-Bot-Api-Secret-Token' => 'tg-secret-token'];

    $this->postJson('/api/v1/webhooks/telegram', [
        'update_id' => 101,
        'message' => ['message_id' => 1, 'chat' => ['id' => 998877], 'text' => 'lapor'],
    ], $headers)->assertOk();

    $this->postJson('/api/v1/webhooks/telegram', [
        'update_id' => 102,
        'message' => ['message_id' => 2, 'chat' => ['id' => 998877], 'text' => '2'],
    ], $headers)->assertOk();

    $this->postJson('/api/v1/webhooks/telegram', [
        'update_id' => 103,
        'message' => ['message_id' => 3, 'chat' => ['id' => 998877], 'text' => 'Drainase tersumbat menimbulkan genangan air'],
    ], $headers)->assertOk();

    $this->postJson('/api/v1/webhooks/telegram', [
        'update_id' => 104,
        'message' => ['message_id' => 4, 'chat' => ['id' => 998877], 'location' => ['latitude' => -5.1582, 'longitude' => 119.4472]],
    ], $headers)->assertOk();

    $this->postJson('/api/v1/webhooks/telegram', [
        'update_id' => 105,
        'message' => ['message_id' => 5, 'chat' => ['id' => 998877], 'text' => 'tidak'],
    ], $headers)->assertOk();

    expect(Complaint::query()->count())->toBe(1);
    $complaint = Complaint::query()->firstOrFail();
    expect($complaint->channel)->toBe(ComplaintChannel::Telegram);
    expect($complaint->is_anonymous)->toBeFalse();
});
