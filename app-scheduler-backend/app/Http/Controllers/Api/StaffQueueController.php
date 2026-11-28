<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\MedicalAidRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class StaffQueueController extends Controller
{
    public function updateStatus(Request $request, Appointment $appointment): JsonResponse
    {
        /** @var array{status: string} $validated */
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(Appointment::STATUSES)],
        ]);

        return DB::transaction(function () use ($appointment, $validated): JsonResponse {
            $locked = Appointment::query()
                ->where('appointment_id', $appointment->appointment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status === 'cancelled' && $validated['status'] !== 'cancelled') {
                return response()->json([
                    'message' => 'Cancelled appointments cannot be reopened.',
                    'errors' => [
                        'status' => ['Cancelled appointments cannot be reopened.'],
                    ],
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $locked->update([
                'status' => $validated['status'],
            ]);

            return response()->json([
                'message' => 'Appointment disposition updated.',
                'appointment' => $locked->fresh([
                    'patient:user_id,full_name,barangay,sector_type,contact_number',
                    'service:service_id,service_name,service_category',
                    'medicalAidRequest',
                ]),
            ]);
        }, 3);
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

        $allDocumentsChecked = $validated['has_valid_id']
            && $validated['has_barangay_indigency']
            && $validated['has_medical_abstract'];

        if ($validated['aid_status'] === 'verified_approved' && ! $allDocumentsChecked) {
            return response()->json([
                'message' => 'All three required documents must be verified before approving medical aid.',
                'errors' => [
                    'aid_status' => ['All three required documents must be verified before approving medical aid.'],
                ],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        if ($validated['aid_status'] === 'incomplete_docs' && $allDocumentsChecked) {
            return response()->json([
                'message' => 'Cannot mark medical aid as incomplete when all required documents are checked.',
                'errors' => [
                    'aid_status' => ['Cannot mark medical aid as incomplete when all required documents are checked.'],
                ],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return DB::transaction(function () use ($medicalAidRequest, $validated): JsonResponse {
            $lockedAid = MedicalAidRequest::query()
                ->where('aid_id', $medicalAidRequest->aid_id)
                ->lockForUpdate()
                ->firstOrFail();

            $parentAppointment = Appointment::query()
                ->where('appointment_id', $lockedAid->appointment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($parentAppointment->status === 'cancelled') {
                return response()->json([
                    'message' => 'Cannot update medical aid checklist for a cancelled appointment.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $lockedAid->update([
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
                'medical_aid_request' => $lockedAid->fresh(),
            ]);
        }, 3);
    }
}
