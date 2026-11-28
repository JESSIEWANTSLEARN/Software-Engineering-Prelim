<?php

use App\Http\Controllers\Api\AdminReportController;
use App\Http\Controllers\Api\AdminServiceController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HealthServiceController;
use App\Http\Controllers\Api\PortalController;
use App\Http\Controllers\Api\StaffQueueController;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::get('/csrf-cookie', static fn (): Response => response()->noContent());
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth-register');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth-login');
    Route::get('/me', [AuthController::class, 'me']);
});

Route::get('/services', [HealthServiceController::class, 'index']);

Route::middleware('auth')->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Resident endpoints
    Route::middleware('role:resident')->group(function (): void {
        Route::get('/resident/dashboard', [PortalController::class, 'residentDashboard']);
        Route::post('/appointments', [AppointmentController::class, 'store']);
        Route::patch('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel']);
    });

    // Health Staff & Admin queue/disposition/checklist endpoints
    Route::middleware('role:health_staff,admin')->group(function (): void {
        Route::get('/staff/queue', [PortalController::class, 'staffQueue']);
        Route::patch('/staff/appointments/{appointment}/status', [StaffQueueController::class, 'updateStatus']);
        Route::patch('/staff/medical-aid/{medicalAidRequest}', [StaffQueueController::class, 'updateMedicalAid']);
    });

    // Admin capacity & utilization reporting endpoints
    Route::middleware('role:admin')->group(function (): void {
        Route::get('/admin/overview', [PortalController::class, 'adminOverview']);
        Route::post('/admin/services', [AdminServiceController::class, 'store']);
        Route::patch('/admin/services/{service}', [AdminServiceController::class, 'update']);
        Route::get('/admin/reports/utilization', [AdminReportController::class, 'utilization']);
    });
});
