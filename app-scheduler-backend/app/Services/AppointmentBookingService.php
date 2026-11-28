<?php

namespace App\Services;

use App\Exceptions\DailyCapacityReachedException;
use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\MedicalAidRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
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

            $bookedCount = Appointment::query()
                ->where('service_id', $lockedService->service_id)
                ->whereDate('appointment_date', $appointmentDate)
                ->where('status', '!=', 'cancelled')
                ->count();

            if (($lockedService->daily_capacity - $bookedCount) <= 0) {
                throw new DailyCapacityReachedException('Daily capacity reached for selected date');
            }

            $priorityScore = $this->priorityIndexService->calculate($urgencyLevel, $patient->sector_type);
            $referenceCode = $this->generateReferenceCode($appointmentDate);

            $appointment = Appointment::query()->create([
                'reference_code' => $referenceCode,
                'patient_id' => $patient->user_id,
                'service_id' => $lockedService->service_id,
                'appointment_date' => $appointmentDate,
                'urgency_level' => $urgencyLevel,
                'priority_score' => $priorityScore,
                'patient_notes' => $patientNotes !== null && trim($patientNotes) !== '' ? trim($patientNotes) : null,
                'status' => 'confirmed',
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
        });
    }

    private function generateReferenceCode(string $appointmentDate): string
    {
        $year = substr($appointmentDate, 0, 4);
        $prefix = "HAIN-{$year}-";
        $sequence = Appointment::query()
            ->where('reference_code', 'like', "{$prefix}%")
            ->count() + 1;

        while (true) {
            $candidate = sprintf('%s%04d', $prefix, $sequence);
            if (! Appointment::query()->where('reference_code', $candidate)->exists()) {
                return $candidate;
            }
            $sequence++;
        }
    }
}
