<?php

use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\User;
use Database\Seeders\HealthServiceSeeder;
use Illuminate\Support\Carbon;

test('TC-01: blocks booking when CT Scan 10/10 daily capacity cap is reached', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $ctScan = HealthService::query()->where('service_name', 'CT Scan')->firstOrFail();
    $date = '2026-12-05';

    // Fill all 10 daily slots for CT Scan
    for ($i = 1; $i <= 10; $i++) {
        $resident = User::factory()->create();
        $this->actingAs($resident)
            ->postJson('/api/appointments', [
                'service_id' => $ctScan->service_id,
                'appointment_date' => $date,
                'urgency_level' => 'routine',
            ])
            ->assertCreated();
    }

    // 11th resident attempt must be rejected with exact capacity message
    $overflowResident = User::factory()->create();
    $this->actingAs($overflowResident)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'urgent_referral',
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Daily capacity reached for selected date');

    expect(Appointment::query()->where('service_id', $ctScan->service_id)->whereDate('appointment_date', $date)->count())
        ->toBe(10);
});

test('TC-02: Senior Citizen with Day-0 Animal Bite receives P_score 60 and ranks above routine regular patient (P_score 10)', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $antiRabies = HealthService::query()->where('service_name', 'Anti-Rabies Vaccination')->firstOrFail();
    $date = '2026-12-06';

    $regular = User::factory()->sector('regular')->create(['full_name' => 'Regular Patient']);
    $senior = User::factory()->sector('senior_citizen')->create(['full_name' => 'Senior Patient']);
    $staff = User::factory()->healthStaff()->create();

    // Regular resident books first (P_score = 10)
    $this->actingAs($regular)
        ->postJson('/api/appointments', [
            'service_id' => $antiRabies->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated()
        ->assertJsonPath('appointment.priority_score', 10);

    // Senior citizen books second with Day-0 Animal Bite (P_score = 40 + 20 = 60)
    $this->actingAs($senior)
        ->postJson('/api/appointments', [
            'service_id' => $antiRabies->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'animal_bite_day0',
        ])
        ->assertCreated()
        ->assertJsonPath('appointment.priority_score', 60);

    // Staff daily queue must rank Senior (60) first, Regular (10) second
    $this->actingAs($staff)
        ->getJson("/api/staff/queue?date={$date}")
        ->assertOk()
        ->assertJsonPath('queue.0.patient.full_name', 'Senior Patient')
        ->assertJsonPath('queue.0.priority_score', 60)
        ->assertJsonPath('queue.1.patient.full_name', 'Regular Patient')
        ->assertJsonPath('queue.1.priority_score', 10);
});

test('TC-03: FIFO tie-breaker orders 8:05 AM booking ahead of 8:12 AM booking for equal P_score 10', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $date = '2026-12-07';

    $firstPatient = User::factory()->sector('regular')->create(['full_name' => 'Early 8:05 Patient']);
    $secondPatient = User::factory()->sector('regular')->create(['full_name' => 'Later 8:12 Patient']);
    $staff = User::factory()->healthStaff()->create();

    Carbon::setTestNow(Carbon::parse('2026-12-07 08:05:00'));
    $this->actingAs($firstPatient)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    Carbon::setTestNow(Carbon::parse('2026-12-07 08:12:00'));
    $this->actingAs($secondPatient)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    Carbon::setTestNow();

    $this->actingAs($staff)
        ->getJson("/api/staff/queue?date={$date}")
        ->assertOk()
        ->assertJsonPath('queue.0.patient.full_name', 'Early 8:05 Patient')
        ->assertJsonPath('queue.1.patient.full_name', 'Later 8:12 Patient');
});

test('TC-04: staff updates medical aid checklist to incomplete_docs and resident sees missing Medical Abstract', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $medicalAid = HealthService::query()->where('service_category', 'medical_aid')->firstOrFail();
    $resident = User::factory()->create();
    $staff = User::factory()->healthStaff()->create();

    $booking = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $medicalAid->service_id,
            'appointment_date' => '2026-12-08',
            'urgency_level' => 'routine',
            'assistance_type' => 'medicine_assistance',
        ])
        ->assertCreated();

    $aidId = $booking->json('appointment.medical_aid_request.aid_id');

    $this->actingAs($staff)
        ->patchJson("/api/staff/medical-aid/{$aidId}", [
            'has_valid_id' => true,
            'has_barangay_indigency' => true,
            'has_medical_abstract' => false,
            'staff_remarks' => 'Please present original Medical Abstract or prescription.',
            'aid_status' => 'incomplete_docs',
        ])
        ->assertOk()
        ->assertJsonPath('medical_aid_request.aid_status', 'incomplete_docs')
        ->assertJsonPath('medical_aid_request.missing_requirements', ['Medical Abstract / Prescription']);

    $this->actingAs($resident)
        ->getJson('/api/resident/dashboard')
        ->assertOk()
        ->assertJsonPath('appointments.0.medical_aid_request.aid_status', 'incomplete_docs')
        ->assertJsonPath('appointments.0.medical_aid_request.missing_requirements', ['Medical Abstract / Prescription']);
});

test('TC-06: admin utilization report accurately reports Total Booked 6, Completed 5, and No-Show 1', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $ultrasound = HealthService::query()->where('service_name', 'Ultrasound')->firstOrFail();
    $staff = User::factory()->healthStaff()->create();
    $admin = User::factory()->admin()->create();
    $date = '2026-12-09';

    $appointmentIds = [];
    for ($i = 0; $i < 6; $i++) {
        $resident = User::factory()->create();
        $res = $this->actingAs($resident)
            ->postJson('/api/appointments', [
                'service_id' => $ultrasound->service_id,
                'appointment_date' => $date,
                'urgency_level' => 'routine',
            ])
            ->assertCreated();
        $appointmentIds[] = $res->json('appointment.appointment_id');
    }

    // Mark 5 completed and 1 no_show
    for ($i = 0; $i < 5; $i++) {
        $this->actingAs($staff)
            ->patchJson("/api/staff/appointments/{$appointmentIds[$i]}/status", ['status' => 'completed'])
            ->assertOk();
    }
    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$appointmentIds[5]}/status", ['status' => 'no_show'])
        ->assertOk();

    $this->actingAs($admin)
        ->getJson("/api/admin/reports/utilization?from={$date}&to={$date}")
        ->assertOk()
        ->assertJsonPath('totals.total_booked', 6)
        ->assertJsonPath('totals.completed', 5)
        ->assertJsonPath('totals.no_show', 1);
});

test('admin can create/update health services and resident cancellation frees a daily slot', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $admin = User::factory()->admin()->create();
    $resident = User::factory()->create();

    $created = $this->actingAs($admin)
        ->postJson('/api/admin/services', [
            'service_name' => 'ECG Screening',
            'service_category' => 'diagnostics',
            'daily_capacity' => 1,
            'requirements_note' => 'Valid ID, Physician Request',
        ])
        ->assertCreated();

    $serviceId = $created->json('service.service_id');

    $this->actingAs($admin)
        ->patchJson("/api/admin/services/{$serviceId}", [
            'daily_capacity' => 1,
            'is_active' => true,
        ])
        ->assertOk();

    $booked = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $serviceId,
            'appointment_date' => '2026-12-10',
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $appointmentId = $booked->json('appointment.appointment_id');

    // Cancel frees the single slot so another resident can book
    $this->actingAs($resident)
        ->patchJson("/api/appointments/{$appointmentId}/cancel")
        ->assertOk()
        ->assertJsonPath('appointment.status', 'cancelled');

    $otherResident = User::factory()->create();
    $this->actingAs($otherResident)
        ->postJson('/api/appointments', [
            'service_id' => $serviceId,
            'appointment_date' => '2026-12-10',
            'urgency_level' => 'routine',
        ])
        ->assertCreated();
});
