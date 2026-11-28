# CSP109 Software Verification & Test Case Matrix (TC-01 to TC-06)

All 6 required CSP109 backend verification scenarios are automated with Pest 5 (`php artisan test`). Frontend UI behaviors (such as the React `ProtectedRoute` redirect in TC-05 and Resident dashboard rendering in TC-04) are verified manually, as no frontend test runner is currently configured in `app-scheduler-frontend/`.

| Test ID | Module | Test Scenario & Input | Expected Result | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | Daily Capacity Cap | Resident attempts to book **CT Scan** on a date where `10/10` slots are already confirmed. | System blocks submission (`422`), displays `"Daily capacity reached for selected date"`, and prevents overbooking. | Automated: `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-02** | Priority-Index Calculation | Senior Citizen (`+20`) books **Anti-Rabies Vaccination** with Day-0 Animal Bite urgency (`+40`). | Computes `P_score = 60` and places patient above routine regular patients (`P_score = 10`). | Automated: `tests/Unit/PriorityIndexServiceTest.php` & `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-03** | FIFO Tie-Breaker | Two regular patients with identical `P_score = 10` book **Digital X-Ray** at 8:05 AM and 8:12 AM. | Staff queue orders the 8:05 AM booking ahead of the 8:12 AM booking via `created_at ASC`. | Automated: `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-04** | Medical Aid Checklist | Staff checks Valid ID and Barangay Indigency, leaves Medical Abstract unchecked, sets status to `incomplete_docs`. | `medical_aid_requests` updates status and displays missing requirement feedback (`Medical Abstract / Prescription`) on the resident's dashboard. | Automated API: `tests/Feature/SprintTwoToFourVerificationTest.php`; Manual UI: `ResidentDashboard.jsx` | **PASSING** |
| **TC-05** | Role Access Control | Logged-in `resident` attempts to access the `health_staff` queue URL (`/staff` / `/api/staff/queue`) directly. | Backend returns `403 Forbidden`; React `ProtectedRoute` denies access and redirects to `/resident`. | Automated API (`403`): `tests/Feature/SprintOneAuthAndRbacTest.php`; Manual UI redirect: `ProtectedRoute.jsx` | **PASSING** |
| **TC-06** | Utilization Summary | Admin filters utilization report by date range after 5 appointments are marked `completed` and 1 `no_show`. | Report displays **Total Booked: 6, Completed: 5, No-Show: 1**. | Automated (single-day totals): `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |

---

## Coverage gaps (planned)

The following implemented features and edge cases do not yet have dedicated automated tests and are tracked for future test expansion:

- **Authentication edge cases**: invalid login `422` response, duplicate email & case-insensitive email normalization, password confirmation mismatch / `min:8`, `remember` flag, and unauthenticated `POST /api/auth/logout` behavior.
- **Mutating-endpoint RBAC**: `SprintOneAuthAndRbacTest.php` currently covers GET portal routes only; `POST /api/appointments`, `PATCH /api/appointments/{appointment}/cancel`, `PATCH /api/staff/appointments/{appointment}/status`, `PATCH /api/staff/medical-aid/{medicalAidRequest}`, `POST/PATCH /api/admin/services`, and `GET /api/admin/reports/utilization` need role-guard assertions.
- **Appointment cancellation edge cases**: non-owner cancellation (`403`) and cancelling `completed` / `no_show` / already `cancelled` appointments (`422`).
- **Booking edge cases**: booking an inactive service (`422`), default `assistance_type = 'diagnostic_fee_waiver'` when omitted on a `medical_aid` service, `HAIN-YYYY-XXXX` format & uniqueness collision handling, `pwd` / `pregnant` end-to-end API scoring, past-date rejection, and input validation errors (`date_format`, `urgency_level`, `patient_notes > 255`).
- **Public service catalog (`GET /api/services`)**: exclusion of inactive services (`is_active = false`), `?date=` slot counting with cancelled exclusions & `max(0, ...)` floor, and invalid `date` format (`422`).
- **Staff queue & Medical Aid checklist**: cancelled appointments excluded from `/api/staff/queue`, date filtering & invalid `date` (`422`), disposition updates to `confirmed`/`cancelled`/invalid (`422`), `verified_approved` clearing `missing_requirements`, and blank `staff_remarks` trimmed to `null`.
- **Admin Service CRUD & Overview**: duplicate `service_name` (`422`), renaming services (`Rule::unique->ignore`), `daily_capacity` bounds (`< 1` or `> 500` → `422`), deactivating services updating `/api/services` & `/api/admin/overview` totals, and `/api/admin/overview` KPI counts.
- **Utilization Report (`GET /api/admin/reports/utilization`)**: multi-day date-range boundary exclusion, `cancelled` excluded from `total_booked` and counted in `totals.cancelled`, `confirmed` counts, `by_service` breakdown assertions, omitted `from`/`to` month defaults, and `to < from` (`422`).
- **Frontend automated testing**: no automated tests exist for `ProtectedRoute` redirects (TC-05 UI), `ResidentDashboard` (TC-04 UI, category filter, live score preview, printable slip modal, cancel action), `StaffDashboard` (disposition buttons, checklist modal), `AdminDashboard` (service CRUD modal, print report), or `LoginPage`/`RegisterPage` validation hooks.

---

## Demo Accounts (Seeded via `DatabaseSeeder`)

Password for all demo accounts: `Password123!`

| Role | Email | Sector | Barangay |
| --- | --- | --- | --- |
| `admin` | `admin@cabuyao-hain.local` | `regular` | Barangay Uno (Poblacion) |
| `health_staff` | `staff@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `resident@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `senior@cabuyao-hain.local` | `senior_citizen` | Sala |
