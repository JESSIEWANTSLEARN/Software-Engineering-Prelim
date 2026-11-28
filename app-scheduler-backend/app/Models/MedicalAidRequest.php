<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $aid_id
 * @property int $appointment_id
 * @property string $assistance_type
 * @property bool $has_valid_id
 * @property bool $has_barangay_indigency
 * @property bool $has_medical_abstract
 * @property string|null $staff_remarks
 * @property string $aid_status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read array<int, string> $missing_requirements
 */
#[Fillable([
    'appointment_id',
    'assistance_type',
    'has_valid_id',
    'has_barangay_indigency',
    'has_medical_abstract',
    'staff_remarks',
    'aid_status',
])]
class MedicalAidRequest extends Model
{
    /** @var array<int, string> */
    public const array ASSISTANCE_TYPES = [
        'diagnostic_fee_waiver',
        'medicine_assistance',
        'hospital_bill_aid',
    ];

    /** @var array<int, string> */
    public const array STATUSES = [
        'pending_review',
        'verified_approved',
        'incomplete_docs',
    ];

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'aid_id';

    /** @var list<string> */
    protected $appends = [
        'missing_requirements',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'has_valid_id' => 'boolean',
            'has_barangay_indigency' => 'boolean',
            'has_medical_abstract' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Appointment, $this>
     */
    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class, 'appointment_id', 'appointment_id');
    }

    /**
     * Human-readable list of unchecked physical documents.
     *
     * @return array<int, string>
     */
    public function getMissingRequirementsAttribute(): array
    {
        $missing = [];

        if (! $this->has_valid_id) {
            $missing[] = 'Valid ID';
        }
        if (! $this->has_barangay_indigency) {
            $missing[] = 'Barangay Indigency Certificate';
        }
        if (! $this->has_medical_abstract) {
            $missing[] = 'Medical Abstract / Prescription';
        }

        return $missing;
    }
}
