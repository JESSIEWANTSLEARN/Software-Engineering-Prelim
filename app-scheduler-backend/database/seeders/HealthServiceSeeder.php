<?php

namespace Database\Seeders;

use App\Models\HealthService;
use Illuminate\Database\Seeder;

class HealthServiceSeeder extends Seeder
{
    /**
     * Seed the 7 HAIN Center aligned health services and daily capacities.
     */
    public function run(): void
    {
        $services = [
            [
                'service_name' => 'Digital X-Ray',
                'service_category' => 'diagnostics',
                'daily_capacity' => 25,
                'requirements_note' => 'Valid ID, Physician Request / Referral Slip',
                'is_active' => true,
            ],
            [
                'service_name' => 'Ultrasound',
                'service_category' => 'diagnostics',
                'daily_capacity' => 20,
                'requirements_note' => 'Valid ID, Physician Request Form',
                'is_active' => true,
            ],
            [
                'service_name' => 'CT Scan',
                'service_category' => 'diagnostics',
                'daily_capacity' => 10,
                'requirements_note' => 'Valid ID, Specialist Referral, Lab Clearance',
                'is_active' => true,
            ],
            [
                'service_name' => 'Mammogram',
                'service_category' => 'diagnostics',
                'daily_capacity' => 15,
                'requirements_note' => 'Valid ID, Physician Request',
                'is_active' => true,
            ],
            [
                'service_name' => 'Anti-Rabies Vaccination',
                'service_category' => 'vaccination',
                'daily_capacity' => 40,
                'requirements_note' => 'Valid ID, Animal Bite Record Card (for follow-up doses)',
                'is_active' => true,
            ],
            [
                'service_name' => 'Routine Immunization',
                'service_category' => 'vaccination',
                'daily_capacity' => 35,
                'requirements_note' => 'Valid ID / Immunization Record Book',
                'is_active' => true,
            ],
            [
                'service_name' => 'Medical & Financial Assistance Desk',
                'service_category' => 'medical_aid',
                'daily_capacity' => 30,
                'requirements_note' => 'Valid ID, Barangay Indigency Certificate, Medical Abstract / Prescription',
                'is_active' => true,
            ],
        ];

        foreach ($services as $service) {
            HealthService::query()->updateOrCreate(
                ['service_name' => $service['service_name']],
                $service,
            );
        }
    }
}
