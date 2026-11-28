<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HealthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminReportController extends Controller
{
    public function utilization(Request $request): JsonResponse
    {
        /** @var array{from?: string|null, to?: string|null} $validated */
        $validated = $request->validate([
            'from' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ]);

        $from = $validated['from'] ?? Carbon::today()->startOfMonth()->toDateString();
        $to = $validated['to'] ?? Carbon::today()->endOfMonth()->toDateString();

        if ($from > $to) {
            throw ValidationException::withMessages([
                'to' => ['The to date must be a date after or equal to the from date.'],
            ]);
        }

        $aggregates = DB::table('appointments')
            ->select('service_id', 'status')
            ->selectRaw('COUNT(*) as aggregate_count')
            ->whereBetween('appointment_date', [$from, $to])
            ->groupBy('service_id', 'status')
            ->get();

        /** @var array<int, array<string, int>> $countsByService */
        $countsByService = [];
        $totals = [
            'total_booked' => 0,
            'confirmed' => 0,
            'completed' => 0,
            'no_show' => 0,
            'cancelled' => 0,
        ];

        foreach ($aggregates as $row) {
            /** @var object{service_id: int|string, status: string, aggregate_count: int|string} $row */
            $serviceId = (int) $row->service_id;
            $status = $row->status;
            $count = (int) $row->aggregate_count;

            $countsByService[$serviceId][$status] = $count;

            if (array_key_exists($status, $totals)) {
                $totals[$status] += $count;
            }
            if ($status !== 'cancelled') {
                $totals['total_booked'] += $count;
            }
        }

        $byService = HealthService::query()
            ->orderBy('service_category')
            ->orderBy('service_id')
            ->get()
            ->map(static function (HealthService $service) use ($countsByService): array {
                $statusCounts = $countsByService[$service->service_id] ?? [];
                $confirmed = $statusCounts['confirmed'] ?? 0;
                $completed = $statusCounts['completed'] ?? 0;
                $noShow = $statusCounts['no_show'] ?? 0;
                $cancelled = $statusCounts['cancelled'] ?? 0;

                return [
                    'service_id' => $service->service_id,
                    'service_name' => $service->service_name,
                    'service_category' => $service->service_category,
                    'daily_capacity' => $service->daily_capacity,
                    'total_booked' => $confirmed + $completed + $noShow,
                    'confirmed' => $confirmed,
                    'completed' => $completed,
                    'no_show' => $noShow,
                    'cancelled' => $cancelled,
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
