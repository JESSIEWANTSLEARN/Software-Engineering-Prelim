# UML Architecture & Behavioral Diagrams (CSP109 Aligned)

Aligned with the implemented Laravel 13 + React 19 codebase (`app-scheduler-backend/` and `app-scheduler-frontend/`).

## 1. Use Case Overview

```mermaid
flowchart LR
    Resident((Resident / Patient))
    Staff((Health Center Staff))
    Admin((System Administrator))

    subgraph HAIN["Cabuyao HAIN Center Scheduling System"]
        UC1["Register & Login (Barangay + Sector)"]
        UC2["View Live Remaining Daily Slots"]
        UC3["Book Priority-Indexed Appointment"]
        UC4["Print Booking Slip / Cancel Slot"]
        UC5["Track Medical Aid Document Checklist"]
        UC6["View Priority-Sorted Daily Queue"]
        UC7["Update Disposition (Completed / No-Show)"]
        UC8["Verify 3-Item Medical Aid Checklist"]
        UC9["Manage Services & Daily Capacity Caps"]
        UC10["Generate Printable Utilization Reports"]
    end

    Resident --> UC1
    Resident --> UC2
    Resident --> UC3
    Resident --> UC4
    Resident --> UC5

    Staff --> UC1
    Staff --> UC6
    Staff --> UC7
    Staff --> UC8

    Admin --> UC1
    Admin --> UC6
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

    Resident->>UI: Select service, date & urgency
    UI->>API: POST /api/appointments
    API->>Svc: book(patient, service, date, urgency)
    Svc->>DB: Lock health_service & count active bookings
    alt Remaining Slots <= 0
        Svc-->>API: throw DailyCapacityReachedException
        API-->>UI: 422 "Daily capacity reached for selected date"
        UI-->>Resident: Display capacity error banner
    else Remaining Slots > 0
        Svc->>Prio: calculate(urgency_level, sector_type)
        Prio-->>Svc: P_score = W_urgency + W_sector
        Svc->>DB: INSERT appointment (HAIN-YYYY-XXXX) [+ medical_aid_request]
        DB-->>Svc: Saved Appointment
        Svc-->>API: Appointment with relations
        API-->>UI: 201 Created
        UI-->>Resident: Open Printable Booking Slip modal
    end
```

## 3. Activity Diagram — Daily Queue Processing & Medical Aid Verification

```mermaid
flowchart TD
    Start([Start Daily Clinic Intake]) --> Load["Staff loads /api/staff/queue?date=YYYY-MM-DD"]
    Load --> Sort["DB sorts ORDER BY priority_score DESC, created_at ASC"]
    Sort --> CallNext["Call highest-priority patient"]
    CallNext --> Present{Patient Arrived?}
    Present -- No --> MarkNoShow["PATCH status = no_show"]
    Present -- Yes --> IsAid{Medical Aid Service?}
    IsAid -- Yes --> CheckDocs["Verify 3-item physical checklist (ID, Indigency, Abstract)"]
    CheckDocs --> CompleteDocs{All Docs Valid?}
    CompleteDocs -- No --> MarkIncomplete["PATCH aid_status = incomplete_docs + staff_remarks"]
    CompleteDocs -- Yes --> MarkVerified["PATCH aid_status = verified_approved"]
    MarkIncomplete --> End([Update Resident Dashboard & Utilization Logs])
    MarkVerified --> MarkDone["PATCH status = completed"]
    IsAid -- No --> MarkDone
    MarkDone --> End
    MarkNoShow --> End
```

## 4. Class Diagram — Laravel Domain Models & Services

```mermaid
classDiagram
    class User {
        +int user_id
        +string full_name
        +string email
        +string contact_number
        +string barangay
        +string sector_type
        +string role
        +hasAnyRole(roles) bool
    }

    class HealthService {
        +int service_id
        +string service_name
        +string service_category
        +int daily_capacity
        +string requirements_note
        +bool is_active
    }

    class Appointment {
        +int appointment_id
        +string reference_code
        +date appointment_date
        +string urgency_level
        +int priority_score
        +string status
    }

    class MedicalAidRequest {
        +int aid_id
        +string assistance_type
        +bool has_valid_id
        +bool has_barangay_indigency
        +bool has_medical_abstract
        +string aid_status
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
