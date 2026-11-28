# Entity-Relationship Diagram (4-Table 3NF Schema)

Aligned with the City of Cabuyao HAIN Center / CSP109 Concept Paper.

> **Schema notes:** This domain ERD models the 4 application tables (excluding Laravel's 7 framework tables: `sessions`, `password_reset_tokens`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`). All `bigint` PK/FK columns and `daily_capacity` / `priority_score` `int` columns are `UNSIGNED` in MySQL 8.0 (`database/schema.sql` and Laravel migrations).

```mermaid
erDiagram
    users ||--o{ appointments : "books (patient_id)"
    health_services ||--o{ appointments : "provides (service_id)"
    appointments ||--o| medical_aid_requests : "tracks checklist (appointment_id)"

    users {
        bigint user_id PK "unsigned"
        varchar full_name
        varchar email UK
        varchar contact_number
        varchar password_hash
        varchar barangay
        enum sector_type "regular | senior_citizen | pwd | pregnant"
        enum role "resident | health_staff | admin"
        varchar remember_token "nullable"
        timestamp created_at "nullable"
        timestamp updated_at "nullable"
    }

    health_services {
        bigint service_id PK "unsigned"
        varchar service_name UK
        enum service_category "diagnostics | vaccination | medical_aid"
        int daily_capacity "unsigned"
        text requirements_note
        boolean is_active
        timestamp created_at "nullable"
        timestamp updated_at "nullable"
    }

    appointments {
        bigint appointment_id PK "unsigned"
        varchar reference_code UK
        bigint patient_id FK "unsigned"
        bigint service_id FK "unsigned"
        date appointment_date
        enum urgency_level "routine | urgent_referral | animal_bite_day0"
        int priority_score "unsigned"
        varchar patient_notes "nullable"
        enum status "confirmed | completed | no_show | cancelled"
        timestamp created_at "nullable"
        timestamp updated_at "nullable"
    }

    medical_aid_requests {
        bigint aid_id PK "unsigned"
        bigint appointment_id FK, UK "unsigned; unique 1:0..1"
        enum assistance_type "diagnostic_fee_waiver | medicine_assistance | hospital_bill_aid"
        boolean has_valid_id
        boolean has_barangay_indigency
        boolean has_medical_abstract
        varchar staff_remarks "nullable"
        enum aid_status "pending_review | verified_approved | incomplete_docs"
        timestamp created_at "nullable"
        timestamp updated_at "nullable"
    }
```
