<?php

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
        Schema::create('channel_sessions', function (Blueprint $table): void {
            $table->id();
            $table->string('channel', 30);
            $table->string('sender_hash', 64);
            $table->string('state', 50)->default('idle');
            $table->json('payload')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();

            $table->unique(['channel', 'sender_hash']);
        });

        Schema::create('channel_inbound_messages', function (Blueprint $table): void {
            $table->id();
            $table->string('channel', 30);
            $table->string('message_id', 150);
            $table->timestamp('processed_at')->useCurrent();

            $table->unique(['channel', 'message_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('channel_inbound_messages');
        Schema::dropIfExists('channel_sessions');
    }
};
