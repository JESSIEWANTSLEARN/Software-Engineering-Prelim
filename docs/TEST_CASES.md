# CSP109 Software Verification & Test Case Matrix (TC-01 to TC-06)

All 6 required CSP109 backend verification scenarios — plus 19 regression, concurrency, validation, CSRF, rate-limit, and RBAC tests — are automated with Pest 5 (`php artisan test`: **31 tests / 310 assertions passing**; starter `ExampleTest` placeholders removed). Frontend UI behaviors (such as the React `ProtectedRoute` redirect in TC-05 and Resident dashboard rendering in TC-04) are verified manually, as no frontend test runner is currently configured in `app-scheduler-frontend/`.

| Test ID | Module | Test Scenario & Input | Expected Result | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | Daily Capacity Cap | Resident attempts to book **CT Scan** on a date where `10/10` slots are already confirmed. | System blocks submission (`422`), displays `"Daily capacity reached for selected date"`, and prevents overbooking. | Automated: `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-02** | Priority-Index Calculation | Senior Citizen (`+20`) books **Anti-Rabies Vaccination** with Day-0 Animal Bite urgency (`+40`). | Computes `P_score = 60` and places patient above routine regular patients (`P_score = 10`). | Automated: `tests/Unit/PriorityIndexServiceTest.php` & `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-03** | FIFO Tie-Breaker | Two regular patients with identical `P_score = 10` book **Digital X-Ray** at 8:05 AM and 8:12 AM. | Staff queue orders the 8:05 AM booking ahead of the 8:12 AM booking via `created_at ASC, appointment_id ASC`. | Automated: `tests/Feature/SprintTwoToFourVerificationTest.php` & `tests/Feature/AuditFixesAndCoverageTest.php` | **PASSING** |
| **TC-04** | Medical Aid Checklist | Staff checks Valid ID and Barangay Indigency, leaves Medical Abstract unchecked, sets status to `incomplete_docs`. | `medical_aid_requests` updates status and displays missing requirement feedback (`Medical Abstract / Prescription`) on the resident's dashboard. | Automated API: `tests/Feature/SprintTwoToFourVerificationTest.php` & `tests/Feature/AuditFixesAndCoverageTest.php`; Manual UI: `ResidentDashboard.jsx` | **PASSING** |
| **TC-05** | Role Access Control | Logged-in `resident` attempts to access the `health_staff` queue URL (`/staff` / `/api/staff/queue`) directly. | Backend returns `403 Forbidden`; React `ProtectedRoute` denies access and redirects to `/resident`. | Automated API (`401`/`403` across all GET & mutating routes): `tests/Feature/SprintOneAuthAndRbacTest.php` & `tests/Feature/AuditFixesAndCoverageTest.php`; Manual UI redirect: `ProtectedRoute.jsx` | **PASSING** |
| **TC-06** | Utilization Summary | Admin filters utilization report by date range after 5 appointments are marked `completed` and 1 `no_show`. | Report displays **Total Booked: 6, Completed: 5, No-Show: 1**. | Automated (single-day totals + multi-day SQL range/exclusion): `tests/Feature/SprintTwoToFourVerificationTest.php` & `tests/Feature/AuditFixesAndCoverageTest.php` | **PASSING** |

### Additional Automated Backend Regression & Security Coverage (`tests/Feature/AuditFixesAndCoverageTest.php`)
The 19 Pest tests in `tests/Feature/AuditFixesAndCoverageTest.php` also verify:
- Unauthenticated `/api/*` requests without `Accept: application/json` return `401` JSON (no `500` redirect) and unauthenticated `POST /api/auth/logout` returns `401`.
- CSRF cookie bootstrap (`GET /api/auth/csrf-cookie` → `204` + `XSRF-TOKEN`) and `PreventRequestForgery` (`X-XSRF-TOKEN` / `419` enforcement on mutating API routes).
- Rate limiting on `POST /api/auth/login` (5/min `email|ip` → `429`) and `POST /api/auth/register` (10/min `ip` → `429`), email normalization before unique validation, PH mobile regex, `Password::defaults()`, and `Asia/Manila` default timezone.
- Booking window (`today..+6 months`), duplicate active booking guard (with rebook after cancel), `animal_bite_day0` Anti-Rabies restriction, inactive-service `422`, `appointment_id`-derived collision-free `reference_code`, and DB `UNIQUE` constraint on `medical_aid_requests.appointment_id`.
- Resident cancellation ownership (`403`), non-`confirmed` (`422`), and past-date (`422`) guards; staff `cancelled`-no-reopen guard (`422`) with `completed`/`no_show` → `confirmed` revert allowed; Medical Aid checklist consistency & cancelled-parent guards (`422`).
- Nullable optional `?date=` / `?from=` / `?to=` query params, single/dual inverted report range `422`, multi-day SQL utilization aggregation, `/api/services?date=` slot counts, admin service CRUD bounds, and RBAC across all mutating endpoints.

---

## Coverage gaps (planned)

- **Frontend automated testing**: no automated test runner (Vitest / React Testing Library / Playwright) is configured yet for `app-scheduler-frontend/`, leaving `ProtectedRoute` redirects (TC-05 UI), `ResidentDashboard` (TC-04 UI, category filter, live score preview, printable slip modal, cancel confirmation), `StaffDashboard` (disposition buttons, checklist modal), `AdminDashboard` (service CRUD modal, print report), `LoginPage`/`RegisterPage` validation hooks, and CSRF `419` retry handling verified manually.
- **Minor residual backend edge assertions**: invalid-login `422` payload check, `remember` flag persistence, `GET /api/admin/overview` KPI count assertions, and `pwd`/`pregnant` end-to-end API booking assertions (already unit-tested in `PriorityIndexServiceTest.php`).

---

## Demo Accounts (Seeded via `DatabaseSeeder`)

Password for all demo accounts: `Password123!`

| Role | Email | Sector | Barangay |
| --- | --- | --- | --- |
| `admin` | `admin@cabuyao-hain.local` | `regular` | Barangay Uno (Poblacion) |
| `health_staff` | `staff@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `resident@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `senior@cabuyao-hain.local` | `senior_citizen` | Sala |
