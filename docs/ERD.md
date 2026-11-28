# Entity-Relationship Diagram (4-Table 3NF Schema)

Aligned with the City of Cabuyao HAIN Center / CSP109 Concept Paper.

```mermaid
erDiagram
    users ||--o{ appointments : "books (patient_id)"
    health_services ||--o{ appointments : "provides (service_id)"
    appointments ||--o| medical_aid_requests : "tracks checklist (appointment_id)"

    users {
        bigint user_id PK
        varchar full_name
        varchar email UK
        varchar contact_number
        varchar password_hash
        varchar barangay
        enum sector_type "regular | senior_citizen | pwd | pregnant"
        enum role "resident | health_staff | admin"
        timestamp created_at
        timestamp updated_at
    }

    health_services {
        bigint service_id PK
        varchar service_name UK
        enum service_category "diagnostics | vaccination | medical_aid"
        int daily_capacity
        text requirements_note
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    appointments {
        bigint appointment_id PK
        varchar reference_code UK
        bigint patient_id FK
        bigint service_id FK
        date appointment_date
        enum urgency_level "routine | urgent_referral | animal_bite_day0"
        int priority_score
        varchar patient_notes
        enum status "confirmed | completed | no_show | cancelled"
        timestamp created_at
        timestamp updated_at
    }

    medical_aid_requests {
        bigint aid_id PK
        bigint appointment_id FK
        enum assistance_type "diagnostic_fee_waiver | medicine_assistance | hospital_bill_aid"
        boolean has_valid_id
        boolean has_barangay_indigency
        boolean has_medical_abstract
        varchar staff_remarks
        enum aid_status "pending_review | verified_approved | incomplete_docs"
        timestamp created_at
        timestamp updated_at
    }
```
