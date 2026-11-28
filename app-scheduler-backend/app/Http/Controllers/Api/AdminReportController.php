<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\HealthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AdminReportController extends Controller
{
    public function utilization(Request $request): JsonResponse
    {
        /** @var array{from?: string, to?: string} $validated */
        $validated = $request->validate([
            'from' => ['sometimes', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $from = $validated['from'] ?? Carbon::today()->startOfMonth()->toDateString();
        $to = $validated['to'] ?? Carbon::today()->endOfMonth()->toDateString();

        $appointments = Appointment::query()
            ->whereDate('appointment_date', '>=', $from)
            ->whereDate('appointment_date', '<=', $to)
            ->get();

        $activeAppointments = $appointments->where('status', '!=', 'cancelled');

        $totals = [
            'total_booked' => $activeAppointments->count(),
            'confirmed' => $appointments->where('status', 'confirmed')->count(),
            'completed' => $appointments->where('status', 'completed')->count(),
            'no_show' => $appointments->where('status', 'no_show')->count(),
            'cancelled' => $appointments->where('status', 'cancelled')->count(),
        ];

        $grouped = $appointments->groupBy('service_id');

        $byService = HealthService::query()
            ->orderBy('service_category')
            ->orderBy('service_id')
            ->get()
            ->map(static function (HealthService $service) use ($grouped): array {
                $rows = $grouped->get($service->service_id) ?? collect();
                $active = $rows->where('status', '!=', 'cancelled');

                return [
                    'service_id' => $service->service_id,
                    'service_name' => $service->service_name,
                    'service_category' => $service->service_category,
                    'daily_capacity' => $service->daily_capacity,
                    'total_booked' => $active->count(),
                    'confirmed' => $rows->where('status', 'confirmed')->count(),
                    'completed' => $rows->where('status', 'completed')->count(),
                    'no_show' => $rows->where('status', 'no_show')->count(),
                    'cancelled' => $rows->where('status', 'cancelled')->count(),
                ];
            });

        return response()->json([
            'from' => $from,
            'to' => $to,
            'generated_at' => Carbon::now()->toIso8601String(),
            'totals' => $totals,
            'by_service' => $byService,
        ]);
    }
}
