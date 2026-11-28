<?php

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

Route::get('/', static fn (): JsonResponse => response()->json([
    'service' => 'Cabuyao HAIN Center — Priority Health Appointment API',
    'status' => 'ok',
    'sprint' => 1,
]))->name('home');
