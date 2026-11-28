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

        /** @var array{service_id: int, appointment_date: string, urgency_level: string, patient_notes?: string|null, assistance_type?: string|null} $validated */
        $validated = $request->validate([
            'service_id' => ['required', 'integer', 'exists:health_services,service_id'],
            'appointment_date' => ['required', 'date_format:Y-m-d'],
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

        if ($appointment->patient_id !== $user->user_id) {
            return response()->json([
                'message' => 'Forbidden. You may only cancel your own appointments.',
            ], Response::HTTP_FORBIDDEN);
        }

        if ($appointment->status !== 'confirmed') {
            return response()->json([
                'message' => 'Only confirmed appointments can be cancelled.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $appointment->update(['status' => 'cancelled']);

        return response()->json([
            'message' => 'Appointment cancelled and daily slot released.',
            'appointment' => $appointment->fresh(['service', 'medicalAidRequest']),
        ]);
    }
}
