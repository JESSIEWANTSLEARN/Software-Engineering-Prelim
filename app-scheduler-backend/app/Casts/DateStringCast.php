<?php

namespace App\Casts;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Contracts\Database\Eloquent\SerializesCastableAttributes;
use Illuminate\Database\Eloquent\Model;
use InvalidArgumentException;

/**
 * Stores DATE columns as exact YYYY-MM-DD strings across MySQL and SQLite
 * so direct equality and range predicates remain index-friendly, while
 * hydrating CarbonImmutable instances in PHP.
 *
 * @implements CastsAttributes<CarbonImmutable|null, CarbonInterface|string|null>
 */
class DateStringCast implements CastsAttributes, SerializesCastableAttributes
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?CarbonImmutable
    {
        if ($value === null || $value === '') {
            return null;
        }

        if ($value instanceof CarbonInterface) {
            return CarbonImmutable::instance($value)->startOfDay();
        }

        if (! is_string($value)) {
            throw new InvalidArgumentException("Invalid date value for {$key}.");
        }

        return CarbonImmutable::parse($value)->startOfDay();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if ($value instanceof CarbonInterface) {
            return $value->toDateString();
        }

        return CarbonImmutable::parse($value)->toDateString();
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function serialize(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        if (isset($attributes[$key]) && is_string($attributes[$key]) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $attributes[$key]) === 1) {
            return $attributes[$key];
        }

        if ($value instanceof CarbonInterface) {
            return $value->toDateString();
        }

        if (is_string($value)) {
            $timezone = config('app.timezone');

            return CarbonImmutable::parse($value)
                ->setTimezone(is_string($timezone) ? $timezone : 'Asia/Manila')
                ->toDateString();
        }

        return null;
    }
}
