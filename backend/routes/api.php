<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\PublicComplaintController;
use App\Http\Controllers\Api\V1\Webhooks\TelegramWebhookController;
use App\Http\Controllers\Api\V1\Webhooks\WhatsAppWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    // Public endpoints
    Route::get('/categories', [PublicComplaintController::class, 'categories']);
    Route::post('/complaints/anonymous', [PublicComplaintController::class, 'storeAnonymous'])
        ->middleware('throttle:10,1');
    Route::get('/tracking', [PublicComplaintController::class, 'listPublic'])
        ->middleware('throttle:30,1');
    Route::get('/tracking/{ticketOrCode}', [PublicComplaintController::class, 'track'])
        ->middleware('throttle:30,1');
    Route::get('/locations/map', [PublicComplaintController::class, 'mapLocations']);
    Route::get('/reports/summary', [PublicComplaintController::class, 'summary']);

    // Bot Webhooks
    Route::get('/webhooks/whatsapp', [WhatsAppWebhookController::class, 'verify']);
    Route::post('/webhooks/whatsapp', [WhatsAppWebhookController::class, 'handle'])
        ->middleware('whatsapp.signature');
    Route::post('/webhooks/telegram', [TelegramWebhookController::class, 'handle'])
        ->middleware('telegram.secret');

    // Authentication
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    Route::middleware('auth.api')->group(function (): void {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        // Citizen complaints & dashboard
        Route::post('/complaints', [PublicComplaintController::class, 'storeAuthenticated'])
            ->middleware('role:citizen');
        Route::get('/dashboard/citizen', [DashboardController::class, 'citizen'])
            ->middleware('role:citizen');

        // Officer endpoints
        Route::get('/dashboard/officer', [DashboardController::class, 'officer'])
            ->middleware('role:officer,admin,super_admin');
        Route::patch('/complaints/{complaint}/status', [DashboardController::class, 'updateStatus'])
            ->middleware('role:officer,admin,super_admin');

        // Admin endpoints
        Route::get('/dashboard/admin', [DashboardController::class, 'admin'])
            ->middleware('role:admin,super_admin');
        Route::post('/admin/complaints/{complaint}/assign', [DashboardController::class, 'assignComplaint'])
            ->middleware('role:admin,super_admin');

        // Super Admin endpoints
        Route::get('/dashboard/super-admin', [DashboardController::class, 'superAdmin'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/staff-users', [DashboardController::class, 'createStaffUser'])
            ->middleware('role:super_admin');
        Route::put('/super-admin/staff-users/{staffUser}', [DashboardController::class, 'updateStaffUser'])
            ->middleware('role:super_admin');
        Route::delete('/super-admin/staff-users/{staffUser}', [DashboardController::class, 'deleteStaffUser'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/departments', [DashboardController::class, 'createDepartment'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/settings', [DashboardController::class, 'updateSystemSettings'])
            ->middleware('role:super_admin');
        Route::patch('/super-admin/staff-users/{staffUser}/status', [DashboardController::class, 'toggleStaffUserStatus'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/integrations', [DashboardController::class, 'updateIntegrations'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/integrations/test', [DashboardController::class, 'testIntegration'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/integrations/telegram/webhook', [DashboardController::class, 'setTelegramWebhook'])
            ->middleware('role:super_admin');
        Route::post('/super-admin/integrations/simulate', [DashboardController::class, 'simulateBotMessage'])
            ->middleware('role:super_admin');
    });
});
