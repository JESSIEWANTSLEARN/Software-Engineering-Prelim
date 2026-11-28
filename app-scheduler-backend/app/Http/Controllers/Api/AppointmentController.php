<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\DailyCapacityReachedException;
use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\MedicalAidRequest;
use App\Models\User;
use App\Services\AppointmentBookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response;

class AppointmentController extends Controller
{
    public function __construct(
        private readonly AppointmentBookingService $bookingService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['message' => 'Unauthenticated.'], Response::HTTP_UNAUTHORIZED);
        }

        $today = Carbon::today()->toDateString();
        $maxBookingDate = Carbon::today()->addMonths(6)->toDateString();

        /** @var array{service_id: int, appointment_date: string, urgency_level: string, patient_notes?: string|null, assistance_type?: string|null} $validated */
        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:health_services,service_id'],
            'appointment_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:'.$today,
                'before_or_equal:'.$maxBookingDate,
            ],
            'urgency_level' => ['required', 'string', Rule::in(Appointment::URGENCY_LEVELS)],
            'patient_notes' => ['nullable', 'string', 'max:255'],
            'assistance_type' => ['nullable', 'string', Rule::in(MedicalAidRequest::ASSISTANCE_TYPES)],
        ]);

        $service = HealthService::query()->findOrFail($validated['service_id']);

        try {
            $appointment = $this->bookingService->book(
                patient: $user,
                service: $service,
                appointmentDate: $validated['appointment_date'],
                urgencyLevel: $validated['urgency_level'],
                patientNotes: $validated['patient_notes'] ?? null,
                assistanceType: $validated['assistance_type'] ?? null,
            );
        } catch (DailyCapacityReachedException $e) {
            return response()->json([
                'message' => $e->getMessage(),
                'errors' => [
                    'appointment_date' => [$e->getMessage()],
                ],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return response()->json([
            'message' => 'Appointment booked successfully.',
            'appointment' => $appointment,
        ], Response::HTTP_CREATED);
    }

    public function cancel(Request $request, Appointment $appointment): JsonResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return response()->json(['message' => 'Unauthenticated.'], Response::HTTP_UNAUTHORIZED);
        }

        return DB::transaction(function () use ($appointment, $user): JsonResponse {
            $locked = Appointment::query()
                ->where('appointment_id', $appointment->appointment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->patient_id !== $user->user_id) {
                return response()->json([
                    'message' => 'Forbidden. You may only cancel your own appointments.',
                ], Response::HTTP_FORBIDDEN);
            }

            if ($locked->status !== 'confirmed') {
                return response()->json([
                    'message' => 'Only confirmed appointments can be cancelled.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            if ($locked->appointment_date->lt(Carbon::today())) {
                return response()->json([
                    'message' => 'Past appointments cannot be cancelled.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $locked->update(['status' => 'cancelled']);

            return response()->json([
                'message' => 'Appointment cancelled and daily slot released.',
                'appointment' => $locked->fresh(['service', 'medicalAidRequest']),
            ]);
        }, 3);
    }
}
