<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\AttachmentType;
use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Models\Complaint;
use App\Models\ComplaintCategory;
use Illuminate\Database\Seeder;

class LaporinSampleComplaintsSeeder extends Seeder
{
    /**
     * Seed non-production sample complaints for local development.
     */
    public function run(): void
    {
        $categories = ComplaintCategory::query()->get()->keyBy('slug');

        $samples = [
            [
                'ticket_number' => 'LPR-202612-000089',
                'category_slug' => 'jalan-jembatan',
                'title' => 'Jalan Berlubang Cukup Dalam di Jl. A. P. Pettarani',
                'description' => 'Lubang berdiameter sekitar 1 meter di jalur lambat depan kantor pos, membahayakan pengendara motor.',
                'status' => ComplaintStatus::InProgress,
                'urgency' => 'high',
                'channel' => ComplaintChannel::Web,
                'is_anonymous' => false,
                'lat' => -5.1476,
                'lng' => 119.4327,
                'address' => 'Jl. A. P. Pettarani, Panakkukang, Makassar',
                'note' => 'Tim Reaksi Cepat Bina Marga sedang melakukan penambalan aspal.',
                'reason' => null,
                'photo' => '/images/complaints/jalan-berlubang.png',
                'photo_caption' => 'Foto kondisi jalan berlubang di Jl. A. P. Pettarani',
            ],
            [
                'ticket_number' => 'LPR-202612-000084',
                'category_slug' => 'drainase-banjir',
                'title' => 'Saluran Drainase Tersumbat Menimbulkan Genangan di Jl. Boulevard',
                'description' => 'Air meluap hingga 40 cm ke badan jalan setiap kali hujan deras lebih dari 30 menit.',
                'status' => ComplaintStatus::OnHold,
                'urgency' => 'critical',
                'channel' => ComplaintChannel::Whatsapp,
                'is_anonymous' => true,
                'lat' => -5.1582,
                'lng' => 119.4472,
                'address' => 'Jl. Boulevard, Panakkukang, Makassar',
                'note' => 'Penanganan sementara ditunda menunggu jadwal armada penyedot lumpur (vactor).',
                'reason' => 'Armada vactor sedang menyelesaikan penyedotan darurat di Kecamatan Biringkanaya.',
                'photo' => '/images/complaints/jalan-berlubang.png',
                'photo_caption' => 'Foto genangan dan kondisi saluran di Jl. Boulevard',
            ],
            [
                'ticket_number' => 'LPR-202612-000078',
                'category_slug' => 'lampu-jalan',
                'title' => 'Lampu Penerangan Jalan Umum (PJU) Padam di Jl. Penghibur',
                'description' => 'Empat tiang lampu jalan di sekitar Anjungan Pantai Losari padam total pada malam hari.',
                'status' => ComplaintStatus::Resolved,
                'urgency' => 'medium',
                'channel' => ComplaintChannel::Telegram,
                'is_anonymous' => false,
                'lat' => -5.1436,
                'lng' => 119.4071,
                'address' => 'Jl. Penghibur, Ujung Pandang, Makassar',
                'note' => 'Penggantian MCB panel dan 4 unit lampu LED selesai dilakukan.',
                'reason' => null,
                'photo' => '/images/complaints/lampu-padam.png',
                'photo_caption' => 'Foto tiang lampu PJU padam di Jl. Penghibur',
            ],
            [
                'ticket_number' => 'LPR-202612-000092',
                'category_slug' => 'kebersihan-sampah',
                'title' => 'Penumpukan Sampah Rumah Tangga di Jl. Perintis Kemerdekaan KM 9',
                'description' => 'Bak kontainer sampah penuh dan meluber ke bahu jalan sejak 2 hari terakhir.',
                'status' => ComplaintStatus::Verified,
                'urgency' => 'medium',
                'channel' => ComplaintChannel::Web,
                'is_anonymous' => true,
                'lat' => -5.1342,
                'lng' => 119.4882,
                'address' => 'Jl. Perintis Kemerdekaan KM 9, Tamalanrea, Makassar',
                'note' => 'Laporan terverifikasi dan diteruskan ke Dinas Lingkungan Hidup.',
                'reason' => null,
                'photo' => '/images/complaints/sampah-menumpuk.png',
                'photo_caption' => 'Foto tumpukan sampah di Jl. Perintis Kemerdekaan KM 9',
            ],
        ];

        $alreadyHasComplaints = Complaint::query()->exists();

        foreach ($samples as $index => $item) {
            $existing = Complaint::query()
                ->where('ticket_number', $item['ticket_number'])
                ->first();

            if ($existing !== null) {
                if (! $existing->attachments()->exists()) {
                    $existing->attachments()->create([
                        'type' => AttachmentType::ComplaintEvidence,
                        'disk' => 'public_web',
                        'path' => $item['photo'],
                        'mime_type' => 'image/png',
                        'size_bytes' => 0,
                        'caption' => $item['photo_caption'],
                    ]);
                }

                continue;
            }

            if ($alreadyHasComplaints) {
                continue;
            }

            $category = $categories->get($item['category_slug']);
            if ($category === null) {
                continue;
            }

            $submittedAt = now()->subDays(4 - $index);

            $complaint = Complaint::query()->create([
                'ticket_number' => $item['ticket_number'],
                'user_id' => null,
                'category_id' => $category->id,
                'department_id' => $category->department_id,
                'title' => $item['title'],
                'description' => $item['description'],
                'status' => $item['status'],
                'urgency' => $item['urgency'],
                'channel' => $item['channel'],
                'is_anonymous' => $item['is_anonymous'],
                'submitted_at' => $submittedAt,
                'verified_at' => $item['status'] !== ComplaintStatus::Pending ? $submittedAt->copy()->addHours(2) : null,
                'resolved_at' => $item['status'] === ComplaintStatus::Resolved ? $submittedAt->copy()->addDay() : null,
            ]);

            $complaint->location()->create([
                'latitude' => $item['lat'],
                'longitude' => $item['lng'],
                'public_latitude' => $item['is_anonymous'] ? round($item['lat'], 3) : $item['lat'],
                'public_longitude' => $item['is_anonymous'] ? round($item['lng'], 3) : $item['lng'],
                'address_text' => $item['address'],
            ]);

            $complaint->attachments()->create([
                'type' => AttachmentType::ComplaintEvidence,
                'disk' => 'public_web',
                'path' => $item['photo'],
                'mime_type' => 'image/png',
                'size_bytes' => 0,
                'caption' => $item['photo_caption'],
            ]);

            $complaint->histories()->create([
                'from_status' => null,
                'to_status' => ComplaintStatus::Pending,
                'actor_label' => 'Sistem ('.$item['channel']->value.')',
                'visibility' => 'public',
                'note' => 'Laporan diterima dan masuk antrean verifikasi.',
                'created_at' => $submittedAt,
            ]);

            if ($item['status'] !== ComplaintStatus::Pending) {
                $complaint->histories()->create([
                    'from_status' => ComplaintStatus::Pending,
                    'to_status' => $item['status'],
                    'actor_label' => 'Petugas '.$category->department?->name,
                    'visibility' => 'public',
                    'note' => $item['note'],
                    'reason' => $item['reason'],
                    'estimated_follow_up_at' => $item['status'] === ComplaintStatus::OnHold ? now()->addDays(2) : null,
                    'created_at' => $submittedAt->copy()->addHours(3),
                ]);
            }
        }
    }
}
