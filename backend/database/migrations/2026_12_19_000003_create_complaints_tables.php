<?php

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintStatus;
use App\Enums\ComplaintUrgency;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('complaints', function (Blueprint $table): void {
            $table->id();
            $table->string('ticket_number', 30)->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('category_id')->constrained('complaint_categories');
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->foreignId('assigned_officer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('duplicate_of_id')->nullable()->constrained('complaints')->nullOnDelete();
            $table->string('title', 200);
            $table->text('description');
            $table->string('status', 30)->default(ComplaintStatus::Pending->value)->index();
            $table->string('urgency', 20)->default(ComplaintUrgency::Medium->value)->index();
            $table->string('channel', 30)->default(ComplaintChannel::Web->value)->index();
            $table->boolean('is_anonymous')->default(false)->index();
            $table->string('tracking_code_hash', 64)->nullable()->unique();
            $table->boolean('is_overdue')->default(false)->index();
            $table->timestamp('sla_due_at')->nullable();
            $table->timestamp('submitted_at');
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('rating_feedback')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('complaint_reporter_contacts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('complaint_id')->unique()->constrained('complaints')->cascadeOnDelete();
            $table->string('channel', 30);
            $table->text('encrypted_contact');
            $table->string('contact_blind_index', 64)->nullable()->index();
            $table->timestamps();
        });

        Schema::create('complaint_locations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('complaint_id')->unique()->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('region_id')->nullable()->constrained('regions')->nullOnDelete();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('public_latitude', 10, 7)->nullable();
            $table->decimal('public_longitude', 10, 7)->nullable();
            $table->string('address_text', 255);
            $table->timestamps();

            $table->index(['latitude', 'longitude']);
        });

        Schema::create('complaint_attachments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('uploaded_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 30);
            $table->string('disk', 30)->default('local');
            $table->string('path', 255);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('size_bytes');
            $table->string('caption', 255)->nullable();
            $table->timestamps();
        });

        Schema::create('complaint_histories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('from_status', 30)->nullable();
            $table->string('to_status', 30);
            $table->string('actor_label', 120);
            $table->string('visibility', 20)->default('public');
            $table->text('note')->nullable();
            $table->text('reason')->nullable();
            $table->timestamp('estimated_follow_up_at')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('complaint_assignments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->foreignId('officer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 100)->index();
            $table->string('auditable_type', 100)->nullable();
            $table->unsignedBigInteger('auditable_id')->nullable();
            $table->json('metadata')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('complaint_assignments');
        Schema::dropIfExists('complaint_histories');
        Schema::dropIfExists('complaint_attachments');
        Schema::dropIfExists('complaint_locations');
        Schema::dropIfExists('complaint_reporter_contacts');
        Schema::dropIfExists('complaints');
    }
};
