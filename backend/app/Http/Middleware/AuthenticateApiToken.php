<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $plainToken = $request->bearerToken();

        if (! $plainToken) {
            return response()->json(['message' => 'Autentikasi diperlukan.'], 401);
        }

        $token = ApiToken::query()
            ->with('user.department')
            ->where('token_hash', hash('sha256', $plainToken))
            ->first();

        if ($token === null || ($token->expires_at !== null && $token->expires_at->isPast())) {
            return response()->json(['message' => 'Sesi tidak valid atau telah kedaluwarsa.'], 401);
        }

        if ($token->user === null || ! $token->user->is_active) {
            return response()->json(['message' => 'Akun tidak aktif.'], 403);
        }

        $token->forceFill(['last_used_at' => now()])->save();
        $request->attributes->set('api_token', $token);
        Auth::setUser($token->user);

        return $next($request);
    }
}
