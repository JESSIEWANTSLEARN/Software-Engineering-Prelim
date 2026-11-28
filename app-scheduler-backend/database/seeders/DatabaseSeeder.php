<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            HealthServiceSeeder::class,
        ]);

        $demoUsers = [
            [
                'full_name' => 'HAIN System Administrator',
                'email' => 'admin@cabuyao-hain.local',
                'contact_number' => '09170000001',
                'password_hash' => Hash::make('Password123!'),
                'barangay' => 'Barangay Uno (Poblacion)',
                'sector_type' => 'regular',
                'role' => 'admin',
            ],
            [
                'full_name' => 'Nurse Maria Clara Santos',
                'email' => 'staff@cabuyao-hain.local',
                'contact_number' => '09170000002',
                'password_hash' => Hash::make('Password123!'),
                'barangay' => 'Banay-Banay',
                'sector_type' => 'regular',
                'role' => 'health_staff',
            ],
            [
                'full_name' => 'Juan Dela Cruz',
                'email' => 'resident@cabuyao-hain.local',
                'contact_number' => '09170000003',
                'password_hash' => Hash::make('Password123!'),
                'barangay' => 'Banay-Banay',
                'sector_type' => 'regular',
                'role' => 'resident',
            ],
            [
                'full_name' => 'Roberto Mendoza',
                'email' => 'senior@cabuyao-hain.local',
                'contact_number' => '09170000004',
                'password_hash' => Hash::make('Password123!'),
                'barangay' => 'Sala',
                'sector_type' => 'senior_citizen',
                'role' => 'resident',
            ],
        ];

        foreach ($demoUsers as $user) {
            User::query()->updateOrCreate(
                ['email' => $user['email']],
                $user,
            );
        }
    }
}
