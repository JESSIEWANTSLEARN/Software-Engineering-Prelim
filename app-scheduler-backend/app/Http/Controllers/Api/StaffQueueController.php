<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\MedicalAidRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StaffQueueController extends Controller
{
    public function updateStatus(Request $request, Appointment $appointment): JsonResponse
    {
        /** @var array{status: string} $validated */
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(Appointment::STATUSES)],
        ]);

        $appointment->update([
            'status' => $validated['status'],
        ]);

        return response()->json([
            'message' => 'Appointment disposition updated.',
            'appointment' => $appointment->fresh([
                'patient:user_id,full_name,barangay,sector_type,contact_number',
                'service:service_id,service_name,service_category',
                'medicalAidRequest',
            ]),
        ]);
    }

    public function updateMedicalAid(Request $request, MedicalAidRequest $medicalAidRequest): JsonResponse
    {
        /** @var array{has_valid_id: bool, has_barangay_indigency: bool, has_medical_abstract: bool, staff_remarks?: string|null, aid_status: string} $validated */
        $validated = $request->validate([
            'has_valid_id' => ['required', 'boolean'],
            'has_barangay_indigency' => ['required', 'boolean'],
            'has_medical_abstract' => ['required', 'boolean'],
            'staff_remarks' => ['nullable', 'string', 'max:255'],
            'aid_status' => ['required', 'string', Rule::in(MedicalAidRequest::STATUSES)],
        ]);

        $medicalAidRequest->update([
            'has_valid_id' => $validated['has_valid_id'],
            'has_barangay_indigency' => $validated['has_barangay_indigency'],
            'has_medical_abstract' => $validated['has_medical_abstract'],
            'staff_remarks' => isset($validated['staff_remarks']) && trim($validated['staff_remarks']) !== ''
                ? trim($validated['staff_remarks'])
                : null,
            'aid_status' => $validated['aid_status'],
        ]);

        return response()->json([
            'message' => 'Medical aid requirement checklist updated.',
            'medical_aid_request' => $medicalAidRequest->fresh(),
        ]);
    }
}
