<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\PublicComplaintController;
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
    });
});
