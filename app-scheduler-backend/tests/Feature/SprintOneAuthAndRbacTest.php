<?php

use App\Models\HealthService;
use App\Models\User;
use Database\Seeders\HealthServiceSeeder;

test('seeds all 7 HAIN Center health services with expected daily capacities', function (): void {
    $this->seed(HealthServiceSeeder::class);

    expect(HealthService::query()->count())->toBe(7);

    $ctScan = HealthService::query()->where('service_name', 'CT Scan')->first();
    $antiRabies = HealthService::query()->where('service_name', 'Anti-Rabies Vaccination')->first();

    expect($ctScan)->not->toBeNull()
        ->and($ctScan?->daily_capacity)->toBe(10)
        ->and($antiRabies?->daily_capacity)->toBe(40);
});

test('resident can register with barangay and sector_type and login/logout via session', function (): void {
    $response = $this->postJson('/api/auth/register', [
        'full_name' => 'Elena Villanueva',
        'email' => 'elena@example.com',
        'contact_number' => '09181234567',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
        'barangay' => 'Banay-Banay',
        'sector_type' => 'senior_citizen',
    ]);

    $response->assertCreated()
        ->assertJsonPath('user.full_name', 'Elena Villanueva')
        ->assertJsonPath('user.barangay', 'Banay-Banay')
        ->assertJsonPath('user.sector_type', 'senior_citizen')
        ->assertJsonPath('user.sector_weight', 20)
        ->assertJsonPath('user.role', 'resident');

    $this->getJson('/api/auth/me')
        ->assertOk()
        ->assertJsonPath('user.email', 'elena@example.com');

    $this->postJson('/api/auth/logout')->assertOk();

    $this->getJson('/api/auth/me')->assertUnauthorized();

    $this->postJson('/api/auth/login', [
        'email' => 'elena@example.com',
        'password' => 'Password123!',
    ])
        ->assertOk()
        ->assertJsonPath('user.role', 'resident');
});

test('TC-05: enforces role-based access control across resident, health_staff, and admin routes', function (): void {
    $resident = User::factory()->create(['role' => 'resident']);
    $staff = User::factory()->healthStaff()->create();
    $admin = User::factory()->admin()->create();

    // Unauthenticated users are rejected with 401
    $this->getJson('/api/staff/queue')->assertUnauthorized();
    $this->getJson('/api/admin/overview')->assertUnauthorized();

    // Logged-in resident can access resident dashboard, denied on staff and admin routes
    $this->actingAs($resident)->getJson('/api/resident/dashboard')->assertOk();
    $this->actingAs($resident)->getJson('/api/staff/queue')->assertForbidden();
    $this->actingAs($resident)->getJson('/api/admin/overview')->assertForbidden();

    // Logged-in health_staff can access staff queue, denied on admin overview and resident dashboard
    $this->actingAs($staff)->getJson('/api/staff/queue')->assertOk();
    $this->actingAs($staff)->getJson('/api/admin/overview')->assertForbidden();
    $this->actingAs($staff)->getJson('/api/resident/dashboard')->assertForbidden();

    // Logged-in admin can access admin overview and staff queue
    $this->actingAs($admin)->getJson('/api/admin/overview')->assertOk();
    $this->actingAs($admin)->getJson('/api/staff/queue')->assertOk();
});

test('returns active health services with remaining slot counts', function (): void {
    $this->seed(HealthServiceSeeder::class);

    $this->getJson('/api/services')
        ->assertOk()
        ->assertJsonCount(7, 'services')
        ->assertJsonPath('services.0.booked_count', 0);
});
