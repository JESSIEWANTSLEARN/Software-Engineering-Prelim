<?php

use App\Services\PriorityIndexService;

test('TC-02: computes priority score 60 for senior citizen with day-0 animal bite', function (): void {
    $service = new PriorityIndexService;

    expect($service->calculate('animal_bite_day0', 'senior_citizen'))->toBe(60)
        ->and($service->calculate('animal_bite_day0', 'pwd'))->toBe(60)
        ->and($service->calculate('animal_bite_day0', 'pregnant'))->toBe(60)
        ->and($service->calculate('urgent_referral', 'regular'))->toBe(25)
        ->and($service->calculate('urgent_referral', 'senior_citizen'))->toBe(45)
        ->and($service->calculate('routine', 'regular'))->toBe(10);
});

test('rejects unknown urgency level or sector type', function (): void {
    $service = new PriorityIndexService;

    expect(fn () => $service->calculate('invalid', 'regular'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => $service->calculate('routine', 'invalid'))->toThrow(InvalidArgumentException::class);
});
