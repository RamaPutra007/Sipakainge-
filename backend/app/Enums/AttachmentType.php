<?php

declare(strict_types=1);

namespace App\Enums;

enum AttachmentType: string
{
    case ComplaintEvidence = 'complaint_evidence';
    case ResolutionEvidence = 'resolution_evidence';
}
