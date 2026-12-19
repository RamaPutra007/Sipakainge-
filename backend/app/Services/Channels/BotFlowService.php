<?php

declare(strict_types=1);

namespace App\Services\Channels;

use App\Enums\ComplaintChannel;
use App\Models\ChannelInboundMessage;
use App\Models\ChannelSession;
use App\Models\Complaint;
use App\Models\ComplaintCategory;
use App\Models\ComplaintReporterContact;
use App\Services\Complaint\ComplaintService;
use Illuminate\Support\Str;

class BotFlowService
{
    public function __construct(private readonly ComplaintService $complaintService) {}

    /**
     * Process an incoming message idempotently and return the bot reply text, or null if duplicate.
     */
    public function handleInbound(
        ComplaintChannel $channel,
        string $messageId,
        string $senderId,
        ?string $text,
        ?float $latitude = null,
        ?float $longitude = null,
    ): ?string {
        $alreadyProcessed = ChannelInboundMessage::query()
            ->where('channel', $channel->value)
            ->where('message_id', $messageId)
            ->exists();

        if ($alreadyProcessed) {
            return null;
        }

        ChannelInboundMessage::query()->create([
            'channel' => $channel->value,
            'message_id' => $messageId,
            'processed_at' => now(),
        ]);

        $senderHash = hash('sha256', $channel->value.':'.$senderId);

        /** @var ChannelSession $session */
        $session = ChannelSession::query()->firstOrCreate(
            [
                'channel' => $channel->value,
                'sender_hash' => $senderHash,
            ],
            [
                'state' => 'idle',
                'payload' => [],
                'expires_at' => now()->addHours(2),
            ],
        );

        if ($session->expires_at !== null && $session->expires_at->isPast()) {
            $session->update([
                'state' => 'idle',
                'payload' => [],
            ]);
        }

        $trimmed = trim((string) $text);
        $lower = Str::lower($trimmed);

        // Global commands
        if (in_array($lower, ['batal', 'ulang', 'menu', '/start', '/menu', 'halo', 'hai'], true)) {
            $session->update([
                'state' => 'idle',
                'payload' => [],
                'expires_at' => now()->addHours(2),
            ]);

            return $this->mainMenuText();
        }

        if (preg_match('/^(?:cek|status)\s+(\S+)$/i', $trimmed, $matches)) {
            return $this->checkStatusText($matches[1]);
        }

        return match ($session->state) {
            'awaiting_category' => $this->handleCategoryStep($session, $trimmed),
            'awaiting_description' => $this->handleDescriptionStep($session, $trimmed),
            'awaiting_location' => $this->handleLocationStep($session, $trimmed, $latitude, $longitude),
            'awaiting_anonymous' => $this->handleAnonymousStep($session, $channel, $senderId, $lower),
            default => $this->handleIdleStep($session, $lower),
        };
    }

    private function handleIdleStep(ChannelSession $session, string $lower): string
    {
        if (in_array($lower, ['1', 'lapor', '/lapor', 'buat laporan'], true)) {
            $categories = ComplaintCategory::query()
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['id', 'name']);

            if ($categories->isEmpty()) {
                return 'Maaf, kategori laporan belum tersedia saat ini.';
            }

            $session->update([
                'state' => 'awaiting_category',
                'payload' => [
                    'categories' => $categories->map(fn (ComplaintCategory $c): array => [
                        'id' => $c->id,
                        'name' => $c->name,
                    ])->values()->all(),
                ],
                'expires_at' => now()->addHours(2),
            ]);

            $lines = ["Pilih nomor kategori laporan:\n"];
            foreach ($categories as $index => $cat) {
                $lines[] = ($index + 1).'. '.$cat->name;
            }
            $lines[] = "\nKetik 'batal' untuk membatalkan.";

            return implode("\n", $lines);
        }

        if (in_array($lower, ['2', 'cek', 'cek status'], true)) {
            return "Untuk mengecek status laporan, ketik:\ncek <NOMOR_TIKET>\nContoh: cek LPR-202612-000089";
        }

        return $this->mainMenuText();
    }

    private function handleCategoryStep(ChannelSession $session, string $input): string
    {
        /** @var array<int, array{id: int, name: string}> $categories */
        $categories = $session->payload['categories'] ?? [];
        $index = is_numeric($input) ? ((int) $input) - 1 : -1;

        if (! isset($categories[$index])) {
            return 'Pilihan tidak valid. Balas dengan angka kategori (mis. 1), atau ketik "batal".';
        }

        $chosen = $categories[$index];
        $payload = $session->payload ?? [];
        $payload['category_id'] = $chosen['id'];
        $payload['category_name'] = $chosen['name'];

        $session->update([
            'state' => 'awaiting_description',
            'payload' => $payload,
            'expires_at' => now()->addHours(2),
        ]);

        return "Kategori: {$chosen['name']}.\n\nSekarang jelaskan detail masalahnya (minimal 10 karakter):";
    }

    private function handleDescriptionStep(ChannelSession $session, string $input): string
    {
        if (mb_strlen($input) < 10) {
            return 'Deskripsi terlalu singkat (minimal 10 karakter). Jelaskan kondisi dan dampaknya.';
        }

        $payload = $session->payload ?? [];
        $payload['description'] = $input;
        $payload['title'] = Str::limit($input, 80, '');

        $session->update([
            'state' => 'awaiting_location',
            'payload' => $payload,
            'expires_at' => now()->addHours(2),
        ]);

        return "Deskripsi dicatat.\n\nKirim *Location Pin* (Share Location) atau ketik alamat lengkap lokasi kejadian di Kota Makassar:";
    }

    private function handleLocationStep(
        ChannelSession $session,
        string $input,
        ?float $latitude,
        ?float $longitude,
    ): string {
        $lat = $latitude ?? -5.1476;
        $lng = $longitude ?? 119.4327;
        $address = $input !== '' ? $input : "Koordinat GPS ({$lat}, {$lng}), Makassar";

        if ($latitude === null && $input === '') {
            return 'Lokasi belum diterima. Kirim Location Pin atau ketik alamat lokasi kejadian.';
        }

        $payload = $session->payload ?? [];
        $payload['latitude'] = $lat;
        $payload['longitude'] = $lng;
        $payload['address_text'] = $address;

        $session->update([
            'state' => 'awaiting_anonymous',
            'payload' => $payload,
            'expires_at' => now()->addHours(2),
        ]);

        return "Lokasi: {$address}.\n\nApakah Anda ingin melapor secara *Anonim* (identitas disembunyikan dari petugas & publik)?\nBalas *Ya* atau *Tidak*.";
    }

    private function handleAnonymousStep(
        ChannelSession $session,
        ComplaintChannel $channel,
        string $senderId,
        string $lower,
    ): string {
        if (! in_array($lower, ['ya', 'y', 'tidak', 't', 'anonim'], true)) {
            return 'Balas *Ya* untuk melapor secara anonim, atau *Tidak* untuk menyertakan kontak.';
        }

        $isAnonymous = in_array($lower, ['ya', 'y', 'anonim'], true);
        $payload = $session->payload ?? [];

        $result = $this->complaintService->create([
            'category_id' => (int) ($payload['category_id'] ?? 1),
            'title' => (string) ($payload['title'] ?? 'Laporan via '.$channel->value),
            'description' => (string) ($payload['description'] ?? '-'),
            'is_anonymous' => $isAnonymous,
            'latitude' => (float) ($payload['latitude'] ?? -5.1476),
            'longitude' => (float) ($payload['longitude'] ?? 119.4327),
            'address_text' => (string) ($payload['address_text'] ?? 'Kota Makassar'),
        ], null, $channel);

        $complaint = $result['complaint'];

        ComplaintReporterContact::query()->create([
            'complaint_id' => $complaint->id,
            'channel' => $channel,
            'encrypted_contact' => $senderId,
            'contact_blind_index' => hash('sha256', $channel->value.':'.$senderId),
        ]);

        $session->update([
            'state' => 'idle',
            'payload' => [],
            'expires_at' => now()->addHours(2),
        ]);

        $reply = "Terima kasih! Laporan Anda telah resmi tercatat di *Laporin+ Kota Makassar*.\n\n"
            ."Nomor Tiket: *{$complaint->ticket_number}*\n"
            ."Status: Menunggu Verifikasi\n"
            .'Tim kami akan segera menindaklanjuti laporan Anda.';

        if ($result['tracking_code'] !== null) {
            $reply .= "\n\nKode Pelacakan Anonim: *{$result['tracking_code']}*\n"
                .'(Simpan kode ini untuk memantau progres tanpa membuka identitas)';
        }

        $reply .= "\n\nButuh bantuan? Hubungi laporinplus@gmail.com atau WhatsApp 0882022131402.";

        return $reply;
    }

    private function checkStatusText(string $ticketOrCode): string
    {
        $hashed = hash('sha256', $ticketOrCode);

        $complaint = Complaint::query()
            ->with('histories')
            ->where('ticket_number', $ticketOrCode)
            ->orWhere('tracking_code_hash', $hashed)
            ->first();

        if ($complaint === null) {
            return "Laporan dengan nomor/kode \"{$ticketOrCode}\" tidak ditemukan.";
        }

        $latestHistory = $complaint->histories
            ->where('visibility', 'public')
            ->first();

        $text = "Tiket: {$complaint->ticket_number}\n"
            ."Judul: {$complaint->title}\n"
            ."Status: {$complaint->status->value}";

        if ($latestHistory?->reason) {
            $text .= "\nAlasan: {$latestHistory->reason}";
        } elseif ($latestHistory?->note) {
            $text .= "\nCatatan: {$latestHistory->note}";
        }

        return $text;
    }

    private function mainMenuText(): string
    {
        return "Halo! Selamat datang di layanan pengaduan resmi *Laporin+ Kota Makassar*.\n"
            ."Sampaikan masalah di sekitar Anda dengan cepat, transparan, dan terpantau.\n\n"
            ."Pilih menu dengan mengetik angka atau perintah:\n"
            ."1. Buat Laporan Baru\n"
            ."2. Cek Status (contoh: cek LPR-202612-000089)\n\n"
            ."Kanal Resmi:\n"
            ."• WhatsApp: 0882022131402\n"
            ."• Telegram: Laporin Plus\n"
            ."• Email: laporinplus@gmail.com\n\n"
            ."Ketik 'batal' kapan saja untuk kembali ke menu utama.";
    }
}
