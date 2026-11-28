<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HealthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class HealthServiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var array{date?: string|null} $validated */
        $validated = $request->validate([
            'date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ]);

        $selectedDate = $validated['date'] ?? Carbon::today()->toDateString();

        $services = HealthService::query()
            ->where('is_active', true)
            ->withCount([
                'appointments as booked_count' => function ($query) use ($selectedDate): void {
                    $query->where('appointment_date', $selectedDate)
                        ->where('status', '!=', 'cancelled');
                },
            ])
            ->orderBy('service_category')
            ->orderBy('service_id')
            ->get()
            ->map(static function (HealthService $service): array {
                $bookedCount = (int) ($service->getAttribute('booked_count') ?? 0);
                $remainingSlots = max(0, $service->daily_capacity - $bookedCount);

                return [
                    'service_id' => $service->service_id,
                    'service_name' => $service->service_name,
                    'service_category' => $service->service_category,
                    'daily_capacity' => $service->daily_capacity,
                    'booked_count' => $bookedCount,
                    'remaining_slots' => $remainingSlots,
                    'requirements_note' => $service->requirements_note,
                    'is_active' => $service->is_active,
                ];
            });

        return response()->json([
            'date' => $selectedDate,
            'services' => $services,
        ]);
    }
}
