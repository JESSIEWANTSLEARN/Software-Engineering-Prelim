# Priority-Indexed Appointment Scheduling and Daily Capacity Management Web System for Community Health Services

- **Course:** CSP109 – Software Engineering 1 (University of Cabuyao, College of Computing Studies)
- **Group:** Group 11 (Group Leader: John Jessie Palarao | Lead Programmer: Jhon Paul C. Villasanta)
- **Target Facility:** City of Cabuyao I.H.E.L.P. / HAIN Center
- **Tech Stack:**
  - **Backend (`app-scheduler-backend/`):** Laravel 13 + MySQL (4-table 3NF schema)
  - **Frontend (`app-scheduler-frontend/`):** Vite + React
  - **Documentation & QA (`docs/`):** API contract (`docs/API.md`), Mermaid UML diagrams, and Test Case Verification (TC-01 to TC-06)

---

## 1. Roles & Scope

Three user roles with Role-Based Access Control (RBAC):
1. **`resident`** (Residents/Patients): View live remaining daily slots per service & date, book appointments remotely, receive unique reference codes (`HAIN-YYYY-XXXX`), print booking slips, track Medical Aid checklist status.
2. **`health_staff`** (Health Center Staff): View priority-sorted daily queue (`ORDER BY priority_score DESC, created_at ASC`), update appointment dispositions (`confirmed`, `completed`, `no_show`, `cancelled`), verify 3-item Medical Aid requirement checklists (`has_valid_id`, `has_barangay_indigency`, `has_medical_abstract`, `staff_remarks`, `aid_status`).
3. **`admin`** (System Administrators): Manage health services and adjustable `daily_capacity` caps, view & print Daily/Monthly Utilization Summary Reports (Total Booked, Completed, No-Show per service and date range).

### Explicit Limitations (Out of Scope)
- Standalone web app (no external EMR or PACS/DICOM integration).
- No SMS or email gateways (use in-app dashboard status updates + printable booking slips).
- Medical aid requirements are verified via staff checklist toggles during physical document presentation (no OCR file uploads).
- Life-threatening emergency trauma cases bypass online scheduling.

---

## 2. Core Scheduling & Mathematical Logic

### 2.1 Daily Slot Capacity Enforcement
Before confirming a new appointment on `appointment_date` for `service_id`:
```text
Remaining Slots = daily_capacity - Booked Count (active / non-cancelled)
```
- If `Remaining Slots > 0`: accept booking and assign a unique `reference_code` (e.g., `HAIN-2026-0018`).
- If `Remaining Slots == 0`: block submission and display `"Daily capacity reached for selected date"`.

### 2.2 Deterministic Priority-Index Scoring
At booking creation:
```text
P_score = W_urgency + W_sector
```
- **Clinical Urgency Weight (`W_urgency`):**
  - `animal_bite_day0` (Animal Bite / Day-0 Post-Exposure Prophylaxis): **+40**
  - `urgent_referral` (Urgent Physician Referral): **+25**
  - `routine` (Routine Diagnostic / Follow-Up Checkup): **+10**
- **Vulnerable Sector Weight (`W_sector`):**
  - `senior_citizen` (Age >= 60), `pwd`, or `pregnant`: **+20**
  - `regular`: **+0**
- **Queue Ordering (with FIFO tie-breaker):**
  `ORDER BY priority_score DESC, created_at ASC`

---

## 3. 4-Table 3NF MySQL Database Schema

```sql
CREATE DATABASE IF NOT EXISTS community_health_scheduler;
USE community_health_scheduler;

-- 1. Users (Residents/Patients, Health Staff, System Admin)
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    contact_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    barangay VARCHAR(80) NOT NULL,
    sector_type ENUM('regular', 'senior_citizen', 'pwd', 'pregnant') NOT NULL DEFAULT 'regular',
    role ENUM('resident', 'health_staff', 'admin') NOT NULL DEFAULT 'resident',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Health Services & Daily Slot Capacities (HAIN Center Aligned)
CREATE TABLE health_services (
    service_id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL UNIQUE,
    service_category ENUM('diagnostics', 'vaccination', 'medical_aid') NOT NULL,
    daily_capacity INT NOT NULL DEFAULT 30,
    requirements_note TEXT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1
);

INSERT INTO health_services (service_name, service_category, daily_capacity, requirements_note) VALUES
('Digital X-Ray', 'diagnostics', 25, 'Valid ID, Physician Request / Referral Slip'),
('Ultrasound', 'diagnostics', 20, 'Valid ID, Physician Request Form'),
('CT Scan', 'diagnostics', 10, 'Valid ID, Specialist Referral, Lab Clearance'),
('Mammogram', 'diagnostics', 15, 'Valid ID, Physician Request'),
('Anti-Rabies Vaccination', 'vaccination', 40, 'Valid ID, Animal Bite Record Card (for follow-up doses)'),
('Routine Immunization', 'vaccination', 35, 'Valid ID / Immunization Record Book'),
('Medical & Financial Assistance Desk', 'medical_aid', 30, 'Valid ID, Barangay Indigency Certificate, Medical Abstract / Prescription');

-- 3. Priority-Indexed Appointments
CREATE TABLE appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    reference_code VARCHAR(20) NOT NULL UNIQUE,
    patient_id INT NOT NULL,
    service_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    urgency_level ENUM('routine', 'urgent_referral', 'animal_bite_day0') NOT NULL DEFAULT 'routine',
    priority_score INT NOT NULL DEFAULT 10,
    patient_notes VARCHAR(255) NULL,
    status ENUM('confirmed', 'completed', 'no_show', 'cancelled') NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES users (user_id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES health_services (service_id)
);

-- 4. Medical Assistance Requirement Checklist Tracking
CREATE TABLE medical_aid_requests (
    aid_id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_id INT NOT NULL,
    assistance_type ENUM('diagnostic_fee_waiver', 'medicine_assistance', 'hospital_bill_aid') NOT NULL,
    has_valid_id TINYINT(1) NOT NULL DEFAULT 0,
    has_barangay_indigency TINYINT(1) NOT NULL DEFAULT 0,
    has_medical_abstract TINYINT(1) NOT NULL DEFAULT 0,
    staff_remarks VARCHAR(255) NULL,
    aid_status ENUM('pending_review', 'verified_approved', 'incomplete_docs') NOT NULL DEFAULT 'pending_review',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (appointment_id) REFERENCES appointments (appointment_id) ON DELETE CASCADE
);
```

---

## 4. 5-Week Agile Sprint Roadmap

- **Sprint 1 (Database, Auth & Role Routing):**
  - Deploy 4-table MySQL migrations & seed the 7 HAIN health services (plus demo admin/staff/resident accounts).
  - Build registration/login with `barangay` and `sector_type` selection.
  - Configure role-based routing & access control (`resident`, `health_staff`, `admin`).
- **Sprint 2 (Services & Live Slot Counter):**
  - Build Admin service & daily capacity editor.
  - Build Resident Service Board displaying `Remaining Slots = daily_capacity - booked_count` per selected date and required documents.
- **Sprint 3 (Priority Booking & Staff Queue):**
  - Implement `P_score` calculation and capacity overflow validation.
  - Generate unique `reference_code` (`HAIN-YYYY-XXXX`) printable booking slips.
  - Build Staff Daily Queue ordered by `priority_score DESC, created_at ASC`.
- **Sprint 4 (Medical Aid Checklist & Reports):**
  - Build Staff disposition updates (`Confirmed`, `Completed`, `No-Show`) and 3-item Medical Aid checklist verifier.
  - Build Admin printable utilization summary table (`Booked`, `Completed`, `No-Show` by date range).
- **Sprint 5 (Testing & UML Alignment):**
  - Execute functional & edge-case test suite (TC-01 through TC-06).
  - Align Use Case, Class, Sequence, Activity, and ER diagrams in `docs/` with final implementation.

---

## 5. Verification Test Case Matrix (TC-01 to TC-06)

| Test ID | Module | Scenario & Input | Expected Result |
| --- | --- | --- | --- |
| **TC-01** | Daily Capacity Cap | Resident attempts to book CT Scan on a date where 10/10 slots are already confirmed. | System blocks submission, displays `"Daily capacity reached for selected date"`, prevents overbooking. |
| **TC-02** | Priority-Index Calculation | Senior Citizen (+20) books Anti-Rabies Vaccination with Day-0 Animal Bite urgency (+40). | Computes `P_score = 60` and places patient above routine regular patients (`P_score = 10`). |
| **TC-03** | FIFO Tie-Breaker | Two regular patients with identical `P_score = 10` book Digital X-Ray at 8:05 AM and 8:12 AM. | Staff queue orders 8:05 AM booking ahead of 8:12 AM booking via `created_at ASC`. |
| **TC-04** | Medical Aid Checklist | Staff checks Valid ID and Barangay Indigency, leaves Medical Abstract unchecked, sets status to `incomplete_docs`. | `medical_aid_requests` updates status and displays missing requirement feedback on resident's dashboard. |
| **TC-05** | Role Access Control | Logged-in resident attempts to access the `health_staff` queue URL directly. | System denies access and redirects to resident dashboard. |
| **TC-06** | Utilization Summary | Admin filters utilization report by date range after 5 appointments are marked `completed` and 1 `no_show`. | Report displays **Total Booked: 6, Completed: 5, No-Show: 1**. |
