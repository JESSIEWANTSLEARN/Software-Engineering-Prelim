<?php

use App\Models\Appointment;
use App\Models\HealthService;
use App\Models\MedicalAidRequest;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\HealthServiceSeeder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

test('HIGH-1: unauthenticated /api/* requests without Accept JSON header return 401 instead of 500', function (): void {
    $this->get('/api/resident/dashboard')
        ->assertUnauthorized()
        ->assertJsonPath('message', 'Unauthenticated.');

    $this->get('/api/staff/queue')
        ->assertUnauthorized()
        ->assertJsonPath('message', 'Unauthenticated.');

    $this->get('/api/admin/overview')
        ->assertUnauthorized()
        ->assertJsonPath('message', 'Unauthenticated.');
});

test('HIGH-2: staff cannot reopen cancelled appointments, but can revert completed and no_show to confirmed', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $ctScan = HealthService::query()->where('service_name', 'CT Scan')->firstOrFail();
    $ctScan->update(['daily_capacity' => 1]);

    $date = Carbon::today()->addDays(2)->toDateString();
    $residentA = User::factory()->create();
    $residentB = User::factory()->create();
    $staff = User::factory()->healthStaff()->create();

    $apptA = $this->actingAs($residentA)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated()
        ->json('appointment.appointment_id');

    $this->actingAs($residentA)
        ->patchJson("/api/appointments/{$apptA}/cancel")
        ->assertOk();

    $apptB = $this->actingAs($residentB)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated()
        ->json('appointment.appointment_id');

    // Transitioning OUT of cancelled must be rejected (prevents overbooking 2/1)
    foreach (['confirmed', 'completed', 'no_show'] as $targetStatus) {
        $this->actingAs($staff)
            ->patchJson("/api/staff/appointments/{$apptA}/status", ['status' => $targetStatus])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    expect(
        Appointment::query()
            ->where('service_id', $ctScan->service_id)
            ->where('appointment_date', $date)
            ->where('status', '!=', 'cancelled')
            ->count()
    )->toBe(1);

    // Reverting completed -> confirmed and no_show -> confirmed stays allowed
    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$apptB}/status", ['status' => 'completed'])
        ->assertOk()
        ->assertJsonPath('appointment.status', 'completed');

    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$apptB}/status", ['status' => 'confirmed'])
        ->assertOk()
        ->assertJsonPath('appointment.status', 'confirmed');

    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$apptB}/status", ['status' => 'no_show'])
        ->assertOk()
        ->assertJsonPath('appointment.status', 'no_show');

    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$apptB}/status", ['status' => 'confirmed'])
        ->assertOk()
        ->assertJsonPath('appointment.status', 'confirmed');
});

test('HIGH-3: reference_code is derived from appointment_id across services with no collisions', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $ultrasound = HealthService::query()->where('service_name', 'Ultrasound')->firstOrFail();
    $date = Carbon::today()->addDays(3)->toDateString();
    $year = substr($date, 0, 4);

    $residentA = User::factory()->create();
    $residentB = User::factory()->create();

    $first = $this->actingAs($residentA)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $second = $this->actingAs($residentB)
        ->postJson('/api/appointments', [
            'service_id' => $ultrasound->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $firstId = (int) $first->json('appointment.appointment_id');
    $secondId = (int) $second->json('appointment.appointment_id');

    expect($first->json('appointment.reference_code'))->toBe(sprintf('HAIN-%s-%04d', $year, $firstId))
        ->and($second->json('appointment.reference_code'))->toBe(sprintf('HAIN-%s-%04d', $year, $secondId))
        ->and($first->json('appointment.reference_code'))->not->toBe($second->json('appointment.reference_code'));
});

test('HIGH-4: booking window accepts today through today+6 months and rejects past or out-of-range dates', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $resident = User::factory()->create();

    $yesterday = Carbon::today()->subDay()->toDateString();
    $today = Carbon::today()->toDateString();
    $maxDate = Carbon::today()->addMonths(6)->toDateString();
    $tooFar = Carbon::today()->addMonths(6)->addDay()->toDateString();

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $yesterday,
            'urgency_level' => 'routine',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('appointment_date');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => '9999-12-31',
            'urgency_level' => 'routine',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('appointment_date');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $tooFar,
            'urgency_level' => 'routine',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('appointment_date');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $today,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $maxDate,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();
});

test('MED-1: csrf-cookie sets XSRF-TOKEN cookie and PreventRequestForgery enforces X-XSRF-TOKEN on mutating API calls', function (): void {
    $bootstrap = $this->get('/api/auth/csrf-cookie')
        ->assertNoContent()
        ->assertCookie('XSRF-TOKEN');

    $xsrfCookie = collect($bootstrap->headers->getCookies())
        ->first(static fn ($cookie): bool => $cookie->getName() === 'XSRF-TOKEN');

    expect($xsrfCookie)->not->toBeNull()
        ->and($xsrfCookie?->isHttpOnly())->toBeFalse();

    // Activate CSRF enforcement in test environment by overriding runningUnitTests()
    $this->app->bind(PreventRequestForgery::class, static function ($app): PreventRequestForgery {
        return new class($app, $app->make('encrypter')) extends PreventRequestForgery
        {
            protected function runningUnitTests(): bool
            {
                return false;
            }
        };
    });

    $resident = User::factory()->create();
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();

    // Missing CSRF token must be rejected with 419
    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => Carbon::today()->addDay()->toDateString(),
            'urgency_level' => 'routine',
        ])
        ->assertStatus(419);

    // Fetching csrf-cookie and echoing decrypted/cookie XSRF-TOKEN header succeeds
    $freshBootstrap = $this->actingAs($resident)->get('/api/auth/csrf-cookie')->assertNoContent();
    $rawCookie = collect($freshBootstrap->headers->getCookies())
        ->first(static fn ($cookie): bool => $cookie->getName() === 'XSRF-TOKEN');

    $this->actingAs($resident)
        ->withHeader('X-XSRF-TOKEN', (string) $rawCookie?->getValue())
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => Carbon::today()->addDay()->toDateString(),
            'urgency_level' => 'routine',
        ])
        ->assertCreated();
});

test('MED-2: login and register endpoints enforce rate limiting with 429', function (): void {
    User::factory()->create(['email' => 'throttle-user@example.com']);

    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/auth/login', [
            'email' => 'throttle-user@example.com',
            'password' => 'WrongPass123!',
        ])->assertUnprocessable();
    }

    $this->postJson('/api/auth/login', [
        'email' => 'throttle-user@example.com',
        'password' => 'WrongPass123!',
    ])->assertTooManyRequests();

    for ($i = 0; $i < 10; $i++) {
        $this->postJson('/api/auth/register', [
            'full_name' => "Rate User {$i}",
            'email' => "rate-{$i}@example.com",
            'contact_number' => '09171234567',
            'password' => 'short',
            'password_confirmation' => 'short',
            'barangay' => 'Sala',
            'sector_type' => 'regular',
        ])->assertUnprocessable();
    }

    $this->postJson('/api/auth/register', [
        'full_name' => 'Rate User 11',
        'email' => 'rate-11@example.com',
        'contact_number' => '09171234567',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'barangay' => 'Sala',
        'sector_type' => 'regular',
    ])->assertTooManyRequests();
});

test('MED-3: resident cannot duplicate an active booking for same service and date, but can rebook after cancel', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $ctScan = HealthService::query()->where('service_name', 'CT Scan')->firstOrFail();
    $resident = User::factory()->create();
    $date = Carbon::today()->addDays(4)->toDateString();

    $firstId = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated()
        ->json('appointment.appointment_id');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'urgent_referral',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('service_id');

    $this->actingAs($resident)
        ->patchJson("/api/appointments/{$firstId}/cancel")
        ->assertOk();

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $ctScan->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'urgent_referral',
        ])
        ->assertCreated();
});

test('MED-4: medical aid checklist rejects contradictory statuses and edits on cancelled appointments', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $medicalAid = HealthService::query()->where('service_category', 'medical_aid')->firstOrFail();
    $resident = User::factory()->create();
    $staff = User::factory()->healthStaff()->create();

    $booking = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $medicalAid->service_id,
            'appointment_date' => Carbon::today()->addDays(5)->toDateString(),
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $apptId = $booking->json('appointment.appointment_id');
    $aidId = $booking->json('appointment.medical_aid_request.aid_id');

    // Default assistance_type preserved (LOW-3)
    expect($booking->json('appointment.medical_aid_request.assistance_type'))->toBe('diagnostic_fee_waiver');

    // Cannot approve when documents are missing
    $this->actingAs($staff)
        ->patchJson("/api/staff/medical-aid/{$aidId}", [
            'has_valid_id' => true,
            'has_barangay_indigency' => false,
            'has_medical_abstract' => true,
            'aid_status' => 'verified_approved',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('aid_status');

    // Cannot mark incomplete_docs when all 3 documents are checked
    $this->actingAs($staff)
        ->patchJson("/api/staff/medical-aid/{$aidId}", [
            'has_valid_id' => true,
            'has_barangay_indigency' => true,
            'has_medical_abstract' => true,
            'aid_status' => 'incomplete_docs',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('aid_status');

    // Approving with all 3 checked succeeds
    $this->actingAs($staff)
        ->patchJson("/api/staff/medical-aid/{$aidId}", [
            'has_valid_id' => true,
            'has_barangay_indigency' => true,
            'has_medical_abstract' => true,
            'staff_remarks' => 'All documents verified.',
            'aid_status' => 'verified_approved',
        ])
        ->assertOk()
        ->assertJsonPath('medical_aid_request.aid_status', 'verified_approved')
        ->assertJsonPath('medical_aid_request.missing_requirements', []);

    // Cannot update checklist once parent appointment is cancelled
    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$apptId}/status", ['status' => 'cancelled'])
        ->assertOk();

    $this->actingAs($staff)
        ->patchJson("/api/staff/medical-aid/{$aidId}", [
            'has_valid_id' => false,
            'has_barangay_indigency' => false,
            'has_medical_abstract' => false,
            'aid_status' => 'pending_review',
        ])
        ->assertUnprocessable();
});

test('MED-5: resident cancel enforces ownership (403), confirmed status (422), and blocks past appointments (422)', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $staff = User::factory()->healthStaff()->create();

    $futureApptId = $this->actingAs($owner)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => Carbon::today()->addDays(2)->toDateString(),
            'urgency_level' => 'routine',
        ])
        ->assertCreated()
        ->json('appointment.appointment_id');

    // Another resident gets 403
    $this->actingAs($other)
        ->patchJson("/api/appointments/{$futureApptId}/cancel")
        ->assertForbidden();

    // Completed appointment cannot be cancelled (422)
    $this->actingAs($staff)
        ->patchJson("/api/staff/appointments/{$futureApptId}/status", ['status' => 'completed'])
        ->assertOk();

    $this->actingAs($owner)
        ->patchJson("/api/appointments/{$futureApptId}/cancel")
        ->assertUnprocessable();

    // Past confirmed appointment cannot be cancelled (422)
    $pastAppt = Appointment::query()->create([
        'reference_code' => 'HAIN-2026-9901',
        'patient_id' => $owner->user_id,
        'service_id' => $xray->service_id,
        'appointment_date' => Carbon::today()->subDay()->toDateString(),
        'urgency_level' => 'routine',
        'priority_score' => 10,
        'status' => 'confirmed',
    ]);

    $this->actingAs($owner)
        ->patchJson("/api/appointments/{$pastAppt->appointment_id}/cancel")
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Past appointments cannot be cancelled.');
});

test('MED-6 & LOW-5: inverted report ranges return 422 and empty optional date query params fall back to defaults', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->healthStaff()->create();

    $today = Carbon::today()->toDateString();
    $monthStart = Carbon::today()->startOfMonth()->toDateString();
    $monthEnd = Carbon::today()->endOfMonth()->toDateString();

    // Empty ?date= falls back to today; invalid date fails 422
    $this->getJson('/api/services?date=')
        ->assertOk()
        ->assertJsonPath('date', $today);

    $this->getJson('/api/services?date=2026-02-30')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('date');

    $this->actingAs($staff)
        ->getJson('/api/staff/queue?date=')
        ->assertOk()
        ->assertJsonPath('date', $today);

    $this->actingAs($admin)
        ->getJson('/api/admin/reports/utilization?from=&to=')
        ->assertOk()
        ->assertJsonPath('from', $monthStart)
        ->assertJsonPath('to', $monthEnd);

    // Single-bound inverted ranges must return 422
    $nextYear = Carbon::today()->addYear()->toDateString();
    $lastYear = Carbon::today()->subYear()->toDateString();

    $this->actingAs($admin)
        ->getJson("/api/admin/reports/utilization?from={$nextYear}")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');

    $this->actingAs($admin)
        ->getJson("/api/admin/reports/utilization?to={$lastYear}")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');

    $this->actingAs($admin)
        ->getJson("/api/admin/reports/utilization?from={$nextYear}&to={$lastYear}")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('to');
});

test('MED-7 & LOW-7: register normalizes email before unique check, enforces PH phone regex and Password::defaults, and demo seeder passes', function (): void {
    $this->postJson('/api/auth/register', [
        'full_name' => 'Elena Villanueva',
        'email' => '  Elena@Example.com  ',
        'contact_number' => '+639181234567',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'barangay' => 'Sala',
        'sector_type' => 'regular',
    ])
        ->assertCreated()
        ->assertJsonPath('user.email', 'elena@example.com');

    // Uppercase duplicate returns 422 instead of 500 on SQLite
    $this->postJson('/api/auth/register', [
        'full_name' => 'Elena Duplicate',
        'email' => 'ELENA@EXAMPLE.COM',
        'contact_number' => '09181234567',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'barangay' => 'Sala',
        'sector_type' => 'regular',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    // Invalid phone number and short password return 422
    $this->postJson('/api/auth/register', [
        'full_name' => 'Bad Phone',
        'email' => 'badphone@example.com',
        'contact_number' => 'not-a-phone',
        'password' => 'short12',
        'password_confirmation' => 'short12',
        'barangay' => 'Sala',
        'sector_type' => 'regular',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['contact_number', 'password']);

    // Uppercase login succeeds
    $this->postJson('/api/auth/logout')->assertOk();
    $this->postJson('/api/auth/login', [
        'email' => 'ELENA@EXAMPLE.COM',
        'password' => 'Password123!',
    ])->assertOk();

    // Seeded demo accounts remain valid and can log in
    $this->seed(DatabaseSeeder::class);
    $this->postJson('/api/auth/logout')->assertOk();

    foreach (['admin@cabuyao-hain.local', 'staff@cabuyao-hain.local', 'resident@cabuyao-hain.local', 'senior@cabuyao-hain.local'] as $email) {
        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'Password123!',
        ])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
    }
});

test('MED-8: application timezone defaults to Asia/Manila so early morning PHT uses Manila calendar day', function (): void {
    expect(config('app.timezone'))->toBe('Asia/Manila');

    Carbon::setTestNow(Carbon::parse('2026-12-01 01:30:00', 'Asia/Manila'));

    $this->getJson('/api/services')
        ->assertOk()
        ->assertJsonPath('date', '2026-12-01');

    Carbon::setTestNow();
});

test('LOW-1 & LOW-2: appointment_date is stored as YYYY-MM-DD and staff queue breaks same-second ties by appointment_id', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $staff = User::factory()->healthStaff()->create();

    $patient1 = User::factory()->create(['full_name' => 'First Same Second']);
    $patient2 = User::factory()->create(['full_name' => 'Second Same Second']);
    $date = Carbon::today()->addDays(2)->toDateString();

    Carbon::setTestNow(Carbon::parse("{$date} 08:00:00", 'Asia/Manila'));

    $first = $this->actingAs($patient1)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $second = $this->actingAs($patient2)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    Carbon::setTestNow();

    $rawDate = DB::table('appointments')
        ->where('appointment_id', $first->json('appointment.appointment_id'))
        ->value('appointment_date');

    expect($rawDate)->toBe($date)
        ->and($first->json('appointment.appointment_date'))->toBe($date);

    $this->actingAs($staff)
        ->getJson("/api/staff/queue?date={$date}")
        ->assertOk()
        ->assertJsonPath('queue.0.appointment_id', $first->json('appointment.appointment_id'))
        ->assertJsonPath('queue.1.appointment_id', $second->json('appointment.appointment_id'));
});

test('LOW-3: animal_bite_day0 is restricted to Anti-Rabies Vaccination and rejected on other services', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $immunization = HealthService::query()->where('service_name', 'Routine Immunization')->firstOrFail();
    $antiRabies = HealthService::query()->where('service_name', 'Anti-Rabies Vaccination')->firstOrFail();

    $resident = User::factory()->create();
    $date = Carbon::today()->addDays(2)->toDateString();

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'animal_bite_day0',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('urgency_level');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $immunization->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'animal_bite_day0',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('urgency_level');

    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $antiRabies->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'animal_bite_day0',
        ])
        ->assertCreated()
        ->assertJsonPath('appointment.priority_score', 40);
});

test('LOW-4: admin utilization report aggregates multi-day ranges via SQL and excludes out-of-range dates', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $ultrasound = HealthService::query()->where('service_name', 'Ultrasound')->firstOrFail();
    $admin = User::factory()->admin()->create();
    $staff = User::factory()->healthStaff()->create();

    $day1 = Carbon::today()->addDays(2)->toDateString();
    $day2 = Carbon::today()->addDays(3)->toDateString();
    $outsideDay = Carbon::today()->addDays(10)->toDateString();

    $r1 = User::factory()->create();
    $r2 = User::factory()->create();
    $r3 = User::factory()->create();
    $r4 = User::factory()->create();

    $a1 = $this->actingAs($r1)->postJson('/api/appointments', [
        'service_id' => $xray->service_id,
        'appointment_date' => $day1,
        'urgency_level' => 'routine',
    ])->assertCreated()->json('appointment.appointment_id');

    $a2 = $this->actingAs($r2)->postJson('/api/appointments', [
        'service_id' => $xray->service_id,
        'appointment_date' => $day2,
        'urgency_level' => 'routine',
    ])->assertCreated()->json('appointment.appointment_id');

    $a3 = $this->actingAs($r3)->postJson('/api/appointments', [
        'service_id' => $ultrasound->service_id,
        'appointment_date' => $day2,
        'urgency_level' => 'urgent_referral',
    ])->assertCreated()->json('appointment.appointment_id');

    // Out-of-range booking should not be counted
    $this->actingAs($r4)->postJson('/api/appointments', [
        'service_id' => $ultrasound->service_id,
        'appointment_date' => $outsideDay,
        'urgency_level' => 'routine',
    ])->assertCreated();

    $this->actingAs($staff)->patchJson("/api/staff/appointments/{$a1}/status", ['status' => 'completed'])->assertOk();
    $this->actingAs($staff)->patchJson("/api/staff/appointments/{$a2}/status", ['status' => 'cancelled'])->assertOk();
    $this->actingAs($staff)->patchJson("/api/staff/appointments/{$a3}/status", ['status' => 'no_show'])->assertOk();

    $response = $this->actingAs($admin)
        ->getJson("/api/admin/reports/utilization?from={$day1}&to={$day2}")
        ->assertOk()
        ->assertJsonPath('totals.total_booked', 2)
        ->assertJsonPath('totals.completed', 1)
        ->assertJsonPath('totals.no_show', 1)
        ->assertJsonPath('totals.confirmed', 0)
        ->assertJsonPath('totals.cancelled', 1);

    $xrayRow = collect($response->json('by_service'))->firstWhere('service_id', $xray->service_id);
    $ultraRow = collect($response->json('by_service'))->firstWhere('service_id', $ultrasound->service_id);

    expect($xrayRow['total_booked'])->toBe(1)
        ->and($xrayRow['completed'])->toBe(1)
        ->and($xrayRow['cancelled'])->toBe(1)
        ->and($ultraRow['total_booked'])->toBe(1)
        ->and($ultraRow['no_show'])->toBe(1);
});

test('LOW-6: unauthenticated POST /api/auth/logout returns 401', function (): void {
    $this->postJson('/api/auth/logout')->assertUnauthorized();
});

test('migration enforces UNIQUE constraint on medical_aid_requests.appointment_id', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $medicalAid = HealthService::query()->where('service_category', 'medical_aid')->firstOrFail();
    $resident = User::factory()->create();

    $booking = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $medicalAid->service_id,
            'appointment_date' => Carbon::today()->addDays(2)->toDateString(),
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $appointmentId = (int) $booking->json('appointment.appointment_id');

    expect(fn () => MedicalAidRequest::query()->create([
        'appointment_id' => $appointmentId,
        'assistance_type' => 'medicine_assistance',
        'has_valid_id' => false,
        'has_barangay_indigency' => false,
        'has_medical_abstract' => false,
        'aid_status' => 'pending_review',
    ]))->toThrow(UniqueConstraintViolationException::class);
});

test('RBAC covers all mutating and protected endpoints across unauthenticated, resident, health_staff, and admin', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $medicalAid = HealthService::query()->where('service_category', 'medical_aid')->firstOrFail();

    $resident = User::factory()->create();
    $staff = User::factory()->healthStaff()->create();
    $admin = User::factory()->admin()->create();
    $date = Carbon::today()->addDays(3)->toDateString();

    $booking = $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $medicalAid->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $apptId = $booking->json('appointment.appointment_id');
    $aidId = $booking->json('appointment.medical_aid_request.aid_id');

    // Reset session to guest
    $this->postJson('/api/auth/logout')->assertOk();

    // Unauthenticated -> 401 on all protected/mutating routes
    $this->postJson('/api/appointments', [])->assertUnauthorized();
    $this->patchJson("/api/appointments/{$apptId}/cancel")->assertUnauthorized();
    $this->patchJson("/api/staff/appointments/{$apptId}/status", ['status' => 'completed'])->assertUnauthorized();
    $this->patchJson("/api/staff/medical-aid/{$aidId}", [])->assertUnauthorized();
    $this->postJson('/api/admin/services', [])->assertUnauthorized();
    $this->patchJson("/api/admin/services/{$medicalAid->service_id}", [])->assertUnauthorized();
    $this->getJson('/api/admin/reports/utilization')->assertUnauthorized();

    // Resident -> 403 on staff and admin mutating/report routes
    $this->actingAs($resident)->patchJson("/api/staff/appointments/{$apptId}/status", ['status' => 'completed'])->assertForbidden();
    $this->actingAs($resident)->patchJson("/api/staff/medical-aid/{$aidId}", [
        'has_valid_id' => true,
        'has_barangay_indigency' => false,
        'has_medical_abstract' => false,
        'aid_status' => 'incomplete_docs',
    ])->assertForbidden();
    $this->actingAs($resident)->postJson('/api/admin/services', [])->assertForbidden();
    $this->actingAs($resident)->patchJson("/api/admin/services/{$medicalAid->service_id}", [])->assertForbidden();
    $this->actingAs($resident)->getJson('/api/admin/reports/utilization')->assertForbidden();

    // Health Staff -> 403 on resident booking/cancel and admin routes
    $this->actingAs($staff)->postJson('/api/appointments', [])->assertForbidden();
    $this->actingAs($staff)->patchJson("/api/appointments/{$apptId}/cancel")->assertForbidden();
    $this->actingAs($staff)->postJson('/api/admin/services', [])->assertForbidden();
    $this->actingAs($staff)->patchJson("/api/admin/services/{$medicalAid->service_id}", [])->assertForbidden();
    $this->actingAs($staff)->getJson('/api/admin/reports/utilization')->assertForbidden();

    // Admin -> 403 on resident routes, allowed on staff mutating routes
    $this->actingAs($admin)->postJson('/api/appointments', [])->assertForbidden();
    $this->actingAs($admin)->patchJson("/api/appointments/{$apptId}/cancel")->assertForbidden();
    $this->actingAs($admin)->patchJson("/api/staff/appointments/{$apptId}/status", ['status' => 'completed'])->assertOk();
    $this->actingAs($admin)->patchJson("/api/staff/medical-aid/{$aidId}", [
        'has_valid_id' => true,
        'has_barangay_indigency' => true,
        'has_medical_abstract' => true,
        'aid_status' => 'verified_approved',
    ])->assertOk();
});

test('booking inactive service returns 422, services ?date= tracks remaining slots, and admin CRUD enforces bounds', function (): void {
    $this->seed(HealthServiceSeeder::class);
    $admin = User::factory()->admin()->create();
    $resident = User::factory()->create();
    $xray = HealthService::query()->where('service_name', 'Digital X-Ray')->firstOrFail();
    $date = Carbon::today()->addDays(4)->toDateString();

    // Admin CRUD bounds: capacity < 1 or > 500 and duplicate name rejected
    $this->actingAs($admin)
        ->postJson('/api/admin/services', [
            'service_name' => 'Zero Cap Service',
            'service_category' => 'diagnostics',
            'daily_capacity' => 0,
            'requirements_note' => 'Valid ID',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('daily_capacity');

    $this->actingAs($admin)
        ->postJson('/api/admin/services', [
            'service_name' => 'Huge Cap Service',
            'service_category' => 'diagnostics',
            'daily_capacity' => 501,
            'requirements_note' => 'Valid ID',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('daily_capacity');

    $this->actingAs($admin)
        ->postJson('/api/admin/services', [
            'service_name' => 'Digital X-Ray',
            'service_category' => 'diagnostics',
            'daily_capacity' => 10,
            'requirements_note' => 'Valid ID',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('service_name');

    // Updating a service keeping its own name passes; setting duplicate name fails
    $this->actingAs($admin)
        ->patchJson("/api/admin/services/{$xray->service_id}", [
            'service_name' => 'Digital X-Ray',
            'daily_capacity' => 25,
        ])
        ->assertOk();

    $this->actingAs($admin)
        ->patchJson("/api/admin/services/{$xray->service_id}", [
            'service_name' => 'Ultrasound',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('service_name');

    // Services ?date= reflects live remaining slots
    $this->actingAs($resident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertCreated();

    $servicesResp = $this->getJson("/api/services?date={$date}")->assertOk();
    $xrayItem = collect($servicesResp->json('services'))->firstWhere('service_id', $xray->service_id);
    expect($xrayItem['booked_count'])->toBe(1)
        ->and($xrayItem['remaining_slots'])->toBe(24);

    // Deactivating a service hides it from /api/services and rejects new bookings (422)
    $this->actingAs($admin)
        ->patchJson("/api/admin/services/{$xray->service_id}", ['is_active' => false])
        ->assertOk();

    $afterDeactivate = $this->getJson("/api/services?date={$date}")->assertOk();
    expect(collect($afterDeactivate->json('services'))->firstWhere('service_id', $xray->service_id))->toBeNull();

    $otherResident = User::factory()->create();
    $this->actingAs($otherResident)
        ->postJson('/api/appointments', [
            'service_id' => $xray->service_id,
            'appointment_date' => $date,
            'urgency_level' => 'routine',
        ])
        ->assertUnprocessable()
        ->assertJsonPath('message', 'Selected health service is currently inactive.');
});
