<?php

namespace App\Models;

use App\Casts\DateStringCast;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $appointment_id
 * @property string $reference_code
 * @property int $patient_id
 * @property int $service_id
 * @property CarbonImmutable $appointment_date
 * @property string $urgency_level
 * @property int $priority_score
 * @property string|null $patient_notes
 * @property string $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'reference_code',
    'patient_id',
    'service_id',
    'appointment_date',
    'urgency_level',
    'priority_score',
    'patient_notes',
    'status',
])]
class Appointment extends Model
{
    /** @var array<int, string> */
    public const array URGENCY_LEVELS = ['routine', 'urgent_referral', 'animal_bite_day0'];

    /** @var array<int, string> */
    public const array STATUSES = ['confirmed', 'completed', 'no_show', 'cancelled'];

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'appointment_id';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'appointment_date' => DateStringCast::class,
            'priority_score' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id', 'user_id');
    }

    /**
     * @return BelongsTo<HealthService, $this>
     */
    public function service(): BelongsTo
    {
        return $this->belongsTo(HealthService::class, 'service_id', 'service_id');
    }

    /**
     * @return HasOne<MedicalAidRequest, $this>
     */
    public function medicalAidRequest(): HasOne
    {
        return $this->hasOne(MedicalAidRequest::class, 'appointment_id', 'appointment_id');
    }
}
