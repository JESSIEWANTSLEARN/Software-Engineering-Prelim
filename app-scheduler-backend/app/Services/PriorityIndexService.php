<?php

namespace App\Services;

use InvalidArgumentException;

class PriorityIndexService
{
    /** @var array<string, int> */
    public const array URGENCY_WEIGHTS = [
        'animal_bite_day0' => 40,
        'urgent_referral' => 25,
        'routine' => 10,
    ];

    /** @var array<string, int> */
    public const array SECTOR_WEIGHTS = [
        'senior_citizen' => 20,
        'pwd' => 20,
        'pregnant' => 20,
        'regular' => 0,
    ];

    public function urgencyWeight(string $urgencyLevel): int
    {
        if (! array_key_exists($urgencyLevel, self::URGENCY_WEIGHTS)) {
            throw new InvalidArgumentException("Unsupported urgency level: {$urgencyLevel}");
        }

        return self::URGENCY_WEIGHTS[$urgencyLevel];
    }

    public function sectorWeight(string $sectorType): int
    {
        if (! array_key_exists($sectorType, self::SECTOR_WEIGHTS)) {
            throw new InvalidArgumentException("Unsupported sector type: {$sectorType}");
        }

        return self::SECTOR_WEIGHTS[$sectorType];
    }

    /**
     * Compute P_score = W_urgency + W_sector.
     */
    public function calculate(string $urgencyLevel, string $sectorType): int
    {
        return $this->urgencyWeight($urgencyLevel) + $this->sectorWeight($sectorType);
    }
}
