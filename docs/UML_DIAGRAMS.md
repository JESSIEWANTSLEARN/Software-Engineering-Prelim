# UML Architecture & Behavioral Diagrams (CSP109 Aligned)

Aligned with the implemented Laravel 13 + React 19 codebase (`app-scheduler-backend/` and `app-scheduler-frontend/`).

## 1. Use Case Overview

```mermaid
flowchart LR
    Resident((Resident / Patient))
    Staff((Health Center Staff))
    Admin((System Administrator))

    subgraph HAIN["Cabuyao HAIN Center Scheduling System"]
        UC1a["Register Resident Account (Barangay + Sector)"]
        UC1b["Login & Logout"]
        UC2["View Live Remaining Daily Slots"]
        UC3["Book Priority-Indexed Appointment"]
        UC4["Print Booking Slip / Cancel Slot"]
        UC5["Track Medical Aid Document Checklist"]
        UC6["View Priority-Sorted Daily Queue"]
        UC7["Update Disposition (Confirmed / Completed / No-Show / Cancelled)"]
        UC8["Verify 3-Item Medical Aid Checklist"]
        UC9["Manage Services & Daily Capacity Caps"]
        UC10["Generate Printable Utilization Reports"]
    end

    Resident --> UC1a
    Resident --> UC1b
    Resident --> UC2
    Resident --> UC3
    Resident --> UC4
    Resident --> UC5

    Staff --> UC1b
    Staff --> UC6
    Staff --> UC7
    Staff --> UC8

    Admin --> UC1b
    Admin --> UC6
    Admin --> UC7
    Admin --> UC8
    Admin --> UC9
    Admin --> UC10
```

## 2. Sequence Diagram — Priority Appointment Booking (TC-01, TC-02)

```mermaid
sequenceDiagram
    actor Resident
    participant UI as React ResidentDashboard
    participant API as AppointmentController
    participant Svc as AppointmentBookingService
    participant Prio as PriorityIndexService
    participant DB as MySQL / SQLite (4 Tables)

    Resident->>UI: Select service, date, urgency, optional notes & assistanceType
    UI->>API: POST /api/appointments (with X-XSRF-TOKEN)
    API->>API: Validate booking window (today..+6 months, Asia/Manila)
    alt Date outside booking window
        API-->>UI: 422 Validation Error
        UI-->>Resident: Display date error
    else Valid booking window
        API->>Svc: book(patient, service, date, urgency, notes, assistanceType)
        Svc->>DB: Begin 3-attempt transaction & lock health_service (FOR UPDATE)
        alt Service Inactive (!is_active)
            Svc-->>API: throw InvalidArgumentException
            API-->>UI: 422 "Selected health service is currently inactive."
            UI-->>Resident: Display booking error banner
        else animal_bite_day0 on non-Anti-Rabies service
            Svc-->>API: throw ValidationException
            API-->>UI: 422 "Day-0 Animal Bite urgency is only applicable to Anti-Rabies Vaccination."
            UI-->>Resident: Display booking error banner
        else Duplicate active booking (same patient, service, date)
            Svc-->>API: throw ValidationException
            API-->>UI: 422 "You already have an active appointment for this service on the selected date."
            UI-->>Resident: Display booking error banner
        else Eligible to book
            Svc->>DB: Count active bookings (status != 'cancelled')
            alt Remaining Slots <= 0
                Svc-->>API: throw DailyCapacityReachedException
                API-->>UI: 422 "Daily capacity reached for selected date"
                UI-->>Resident: Display capacity error banner
            else Remaining Slots > 0
                Svc->>Prio: calculate(urgency_level, sector_type)
                Prio-->>Svc: P_score = W_urgency + W_sector
                Svc->>DB: INSERT appointment & derive HAIN-YYYY-XXXX from appointment_id
                opt service_category == 'medical_aid' or assistanceType != null
                    Svc->>DB: INSERT medical_aid_request (pending_review)
                end
                DB-->>Svc: Saved Appointment
                Svc-->>API: Appointment with relations
                API-->>UI: 201 Created
                UI-->>Resident: Open Printable Booking Slip modal
            end
        end
    end
```

## 3. Activity Diagram — Daily Queue Processing & Medical Aid Verification

```mermaid
flowchart TD
    Start([Start Daily Clinic Intake]) --> Load["Staff/Admin loads GET /api/staff/queue?date=YYYY-MM-DD"]
    Load --> Sort["DB sorts ORDER BY priority_score DESC, created_at ASC, appointment_id ASC"]
    Sort --> Select["Select queued appointment"]
    Select --> Action{Staff Action?}

    Action -- "Update Disposition" --> Disp["PATCH /api/staff/appointments/{appointment}/status (locked)"]
    Disp --> IsCancelled{Current status == cancelled?}
    IsCancelled -- "Yes (reopen attempt)" --> RejectReopen["422 Cancelled appointments cannot be reopened"]
    IsCancelled -- No --> DispVal{New Status}
    DispVal -- confirmed --> SetConfirmed["Revert / keep confirmed"]
    DispVal -- completed --> SetCompleted["Mark completed"]
    DispVal -- no_show --> SetNoShow["Mark no_show"]
    DispVal -- cancelled --> SetCancelled["Mark cancelled (frees slot)"]
    RejectReopen --> End([Refresh Queue, Resident Dashboard & Utilization Logs])
    SetConfirmed --> End
    SetCompleted --> End
    SetNoShow --> End
    SetCancelled --> End

    Action -- "Verify Medical Aid (if medical_aid_request exists)" --> CheckDocs["Verify 3-item physical checklist (ID, Indigency, Abstract) + optional staff_remarks"]
    CheckDocs --> AidGuard{"Parent cancelled OR contradictory status?"}
    AidGuard -- "Yes (cancelled / approved with missing docs / incomplete with all 3 checked)" --> RejectAid["422 Validation / Cancelled Guard"]
    AidGuard -- No --> AidChoice{Verification Status}
    AidChoice -- pending_review --> SavePending["PATCH /api/staff/medical-aid/{medicalAidRequest} = pending_review"]
    AidChoice -- incomplete_docs --> SaveIncomplete["PATCH /api/staff/medical-aid/{medicalAidRequest} = incomplete_docs"]
    AidChoice -- verified_approved --> SaveVerified["PATCH /api/staff/medical-aid/{medicalAidRequest} = verified_approved"]
    RejectAid --> End
    SavePending --> End
    SaveIncomplete --> End
    SaveVerified --> End
```

## 4. Class Diagram — Laravel Domain Models & Services

```mermaid
classDiagram
    class User {
        +int user_id
        +string full_name
        +string email
        +string contact_number
        +string password_hash
        +string barangay
        +string sector_type
        +string role
        +string remember_token
        +Carbon created_at
        +Carbon updated_at
        +getAuthPasswordName() string
        +appointments() HasMany
        +hasAnyRole(roles) bool
    }

    class HealthService {
        +int service_id
        +string service_name
        +string service_category
        +int daily_capacity
        +string requirements_note
        +bool is_active
        +Carbon created_at
        +Carbon updated_at
        +appointments() HasMany
    }

    class Appointment {
        +int appointment_id
        +string reference_code
        +int patient_id
        +int service_id
        +CarbonImmutable appointment_date
        +string urgency_level
        +int priority_score
        +string patient_notes
        +string status
        +Carbon created_at
        +Carbon updated_at
        +patient() BelongsTo
        +service() BelongsTo
        +medicalAidRequest() HasOne
    }

    class MedicalAidRequest {
        +int aid_id
        +int appointment_id
        +string assistance_type
        +bool has_valid_id
        +bool has_barangay_indigency
        +bool has_medical_abstract
        +string staff_remarks
        +string aid_status
        +Carbon created_at
        +Carbon updated_at
        +appointment() BelongsTo
        +getMissingRequirementsAttribute() array
    }

    class PriorityIndexService {
        +urgencyWeight(urgencyLevel) int
        +sectorWeight(sectorType) int
        +calculate(urgencyLevel, sectorType) int
    }

    class AppointmentBookingService {
        +book(patient, service, date, urgency, notes, assistanceType) Appointment
    }

    User "1" --> "0..*" Appointment : books
    HealthService "1" --> "0..*" Appointment : schedules
    Appointment "1" --> "0..1" MedicalAidRequest : tracks
    AppointmentBookingService --> PriorityIndexService : computes P_score
    AppointmentBookingService --> Appointment : creates
```
