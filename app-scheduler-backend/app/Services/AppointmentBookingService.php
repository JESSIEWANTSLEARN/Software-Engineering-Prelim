<?php

namespace App\Services;

use App\Exceptions\DailyCapacityReachedException;
use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\MedicalAidRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class AppointmentBookingService
{
    public function __construct(
        private readonly PriorityIndexService $priorityIndexService,
    ) {}

    public function book(
        User $patient,
        HealthService $service,
        string $appointmentDate,
        string $urgencyLevel,
        ?string $patientNotes = null,
        ?string $assistanceType = null,
    ): Appointment {
        return DB::transaction(function () use (
            $patient,
            $service,
            $appointmentDate,
            $urgencyLevel,
            $patientNotes,
            $assistanceType,
        ): Appointment {
            $lockedService = HealthService::query()
                ->where('service_id', $service->service_id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $lockedService->is_active) {
                throw new InvalidArgumentException('Selected health service is currently inactive.');
            }

            if ($urgencyLevel === 'animal_bite_day0' && stripos($lockedService->service_name, 'anti-rabies') === false) {
                throw ValidationException::withMessages([
                    'urgency_level' => ['Day-0 Animal Bite urgency is only applicable to Anti-Rabies Vaccination.'],
                ]);
            }

            $hasDuplicate = Appointment::query()
                ->where('patient_id', $patient->user_id)
                ->where('service_id', $lockedService->service_id)
                ->where('appointment_date', $appointmentDate)
                ->where('status', '!=', 'cancelled')
                ->exists();

            if ($hasDuplicate) {
                throw ValidationException::withMessages([
                    'service_id' => ['You already have an active appointment for this service on the selected date.'],
                ]);
            }

            $bookedCount = Appointment::query()
                ->where('service_id', $lockedService->service_id)
                ->where('appointment_date', $appointmentDate)
                ->where('status', '!=', 'cancelled')
                ->count();

            if (($lockedService->daily_capacity - $bookedCount) <= 0) {
                throw new DailyCapacityReachedException('Daily capacity reached for selected date');
            }

            $priorityScore = $this->priorityIndexService->calculate($urgencyLevel, $patient->sector_type);
            $year = substr($appointmentDate, 0, 4);

            $appointment = Appointment::query()->create([
                'reference_code' => 'TMP-'.bin2hex(random_bytes(8)),
                'patient_id' => $patient->user_id,
                'service_id' => $lockedService->service_id,
                'appointment_date' => $appointmentDate,
                'urgency_level' => $urgencyLevel,
                'priority_score' => $priorityScore,
                'patient_notes' => $patientNotes !== null && trim($patientNotes) !== '' ? trim($patientNotes) : null,
                'status' => 'confirmed',
            ]);

            $appointment->update([
                'reference_code' => sprintf('HAIN-%s-%04d', $year, $appointment->appointment_id),
            ]);

            if ($lockedService->service_category === 'medical_aid' || $assistanceType !== null) {
                MedicalAidRequest::query()->create([
                    'appointment_id' => $appointment->appointment_id,
                    'assistance_type' => $assistanceType ?? 'diagnostic_fee_waiver',
                    'has_valid_id' => false,
                    'has_barangay_indigency' => false,
                    'has_medical_abstract' => false,
                    'aid_status' => 'pending_review',
                ]);
            }

            return $appointment->load([
                'service:service_id,service_name,service_category,daily_capacity,requirements_note',
                'patient:user_id,full_name,email,contact_number,barangay,sector_type',
                'medicalAidRequest',
            ]);
        }, 3);
    }
}
