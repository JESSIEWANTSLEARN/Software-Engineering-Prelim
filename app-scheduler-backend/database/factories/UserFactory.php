<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /** @var array<int, string> */
    private const array CABUYAO_BARANGAYS = [
        'Baclaran',
        'Banay-Banay',
        'Banlic',
        'Bigaa',
        'Butong',
        'Casile',
        'Diezmo',
        'Gulod',
        'Mamatid',
        'Marinig',
        'Niugan',
        'Pittland',
        'Pulo',
        'Sala',
        'San Isidro',
        'Barangay Uno (Poblacion)',
        'Barangay Dos (Poblacion)',
        'Barangay Tres (Poblacion)',
    ];

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'full_name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'contact_number' => '09'.fake()->numerify('#########'),
            'password_hash' => static::$password ??= Hash::make('Password123!'),
            'barangay' => fake()->randomElement(self::CABUYAO_BARANGAYS),
            'sector_type' => 'regular',
            'role' => 'resident',
            'remember_token' => Str::random(10),
        ];
    }

    public function healthStaff(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'health_staff',
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'admin',
        ]);
    }

    public function sector(string $sectorType): static
    {
        return $this->state(fn (array $attributes) => [
            'sector_type' => $sectorType,
        ]);
    }
}
