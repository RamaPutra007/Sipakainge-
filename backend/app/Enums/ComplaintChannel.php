<?php

declare(strict_types=1);

namespace App\Enums;

enum ComplaintChannel: string
{
    case Web = 'web';
    case AndroidWebview = 'android_webview';
    case Whatsapp = 'whatsapp';
    case Telegram = 'telegram';
}
