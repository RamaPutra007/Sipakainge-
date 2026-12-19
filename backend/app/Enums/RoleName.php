<?php

declare(strict_types=1);

namespace App\Enums;

enum RoleName: string
{
    case Citizen = 'citizen';
    case Officer = 'officer';
    case Admin = 'admin';
    case SuperAdmin = 'super_admin';
}
