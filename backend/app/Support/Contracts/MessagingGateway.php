<?php

declare(strict_types=1);

namespace App\Support\Contracts;

interface MessagingGateway
{
    public function sendText(string $recipientId, string $message): void;
}
