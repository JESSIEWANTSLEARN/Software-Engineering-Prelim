<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\User;
use App\Services\PriorityIndexService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\Response;

class PortalController extends Controller
{
    public function __construct(
        private readonly PriorityIndexService $priorityIndexService,
    ) {}

    public function residentDashboard(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['message' => 'Unauthenticated.'], Response::HTTP_UNAUTHORIZED);
        }

        $appointments = $user->appointments()
            ->with(['service', 'medicalAidRequest'])
            ->latest('appointment_date')
            ->latest('created_at')
            ->latest('appointment_id')
            ->get();

        return response()->json([
            'role' => $user->role,
            'sector_type' => $user->sector_type,
            'sector_weight' => $this->priorityIndexService->sectorWeight($user->sector_type),
            'active_appointments_count' => $appointments->where('status', 'confirmed')->count(),
            'appointments' => $appointments,
        ]);
    }

    public function staffQueue(Request $request): JsonResponse
    {
        /** @var array{date?: string|null} $validated */
        $validated = $request->validate([
            'date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
        ]);

        $selectedDate = $validated['date'] ?? Carbon::today()->toDateString();

        $queue = Appointment::query()
            ->with(['patient:user_id,full_name,barangay,sector_type,contact_number', 'service:service_id,service_name,service_category', 'medicalAidRequest'])
            ->where('appointment_date', $selectedDate)
            ->where('status', '!=', 'cancelled')
            ->orderByDesc('priority_score')
            ->orderBy('created_at')
            ->orderBy('appointment_id')
            ->get();

        return response()->json([
            'date' => $selectedDate,
            'total_in_queue' => $queue->count(),
            'queue' => $queue,
        ]);
    }

    public function adminOverview(): JsonResponse
    {
        $services = HealthService::query()
            ->orderBy('service_category')
            ->orderBy('service_id')
            ->get();

        return response()->json([
            'summary' => [
                'total_services' => $services->count(),
                'active_services' => $services->where('is_active', true)->count(),
                'total_daily_capacity' => (int) $services->where('is_active', true)->sum('daily_capacity'),
                'users_by_role' => [
                    'resident' => User::query()->where('role', 'resident')->count(),
                    'health_staff' => User::query()->where('role', 'health_staff')->count(),
                    'admin' => User::query()->where('role', 'admin')->count(),
                ],
                'appointments_by_status' => [
                    'confirmed' => Appointment::query()->where('status', 'confirmed')->count(),
                    'completed' => Appointment::query()->where('status', 'completed')->count(),
                    'no_show' => Appointment::query()->where('status', 'no_show')->count(),
                    'cancelled' => Appointment::query()->where('status', 'cancelled')->count(),
                ],
            ],
            'services' => $services,
        ]);
    }
}
