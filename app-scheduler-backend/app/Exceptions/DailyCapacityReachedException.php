<?php

namespace App\Exceptions;

use RuntimeException;

class DailyCapacityReachedException extends RuntimeException
{
    public function __construct(string $message = 'Daily capacity reached for selected date')
    {
        parent::__construct($message);
    }
}
