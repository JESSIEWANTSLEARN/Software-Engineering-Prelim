<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HealthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class AdminServiceController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        /** @var array{service_name: string, service_category: string, daily_capacity: int, requirements_note: string, is_active?: bool} $validated */
        $validated = $request->validate([
            'service_name' => ['required', 'string', 'max:100', 'unique:health_services,service_name'],
            'service_category' => ['required', 'string', Rule::in(HealthService::CATEGORIES)],
            'daily_capacity' => ['required', 'integer', 'min:1', 'max:500'],
            'requirements_note' => ['required', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $service = HealthService::query()->create([
            'service_name' => trim($validated['service_name']),
            'service_category' => $validated['service_category'],
            'daily_capacity' => $validated['daily_capacity'],
            'requirements_note' => trim($validated['requirements_note']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'Health service created.',
            'service' => $service,
        ], Response::HTTP_CREATED);
    }

    public function update(Request $request, HealthService $service): JsonResponse
    {
        /** @var array{service_name?: string, service_category?: string, daily_capacity?: int, requirements_note?: string, is_active?: bool} $validated */
        $validated = $request->validate([
            'service_name' => [
                'sometimes',
                'string',
                'max:100',
                Rule::unique('health_services', 'service_name')->ignore($service->service_id, 'service_id'),
            ],
            'service_category' => ['sometimes', 'string', Rule::in(HealthService::CATEGORIES)],
            'daily_capacity' => ['sometimes', 'integer', 'min:1', 'max:500'],
            'requirements_note' => ['sometimes', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['service_name'])) {
            $validated['service_name'] = trim($validated['service_name']);
        }
        if (isset($validated['requirements_note'])) {
            $validated['requirements_note'] = trim($validated['requirements_note']);
        }

        $service->update($validated);

        return response()->json([
            'message' => 'Health service updated.',
            'service' => $service->fresh(),
        ]);
    }
}
