<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $service_id
 * @property string $service_name
 * @property string $service_category
 * @property int $daily_capacity
 * @property string $requirements_note
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'service_name',
    'service_category',
    'daily_capacity',
    'requirements_note',
    'is_active',
])]
class HealthService extends Model
{
    /** @var array<int, string> */
    public const array CATEGORIES = ['diagnostics', 'vaccination', 'medical_aid'];

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'service_id';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'daily_capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Appointment, $this>
     */
    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class, 'service_id', 'service_id');
    }
}
