# CSP109 Software Verification & Test Case Matrix (TC-01 to TC-06)

All 6 required CSP109 test cases are implemented and verified automatically with Pest 5 (`php artisan test`).

| Test ID | Module | Test Scenario & Input | Expected Result | Automated Test | Status |
| --- | --- | --- | --- | --- | --- |
| **TC-01** | Daily Capacity Cap | Resident attempts to book **CT Scan** on a date where `10/10` slots are already confirmed. | System blocks submission (`422`), displays `"Daily capacity reached for selected date"`, and prevents overbooking. | `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-02** | Priority-Index Calculation | Senior Citizen (`+20`) books **Anti-Rabies Vaccination** with Day-0 Animal Bite urgency (`+40`). | Computes `P_score = 60` and places patient above routine regular patients (`P_score = 10`). | `tests/Unit/PriorityIndexServiceTest.php` & `SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-03** | FIFO Tie-Breaker | Two regular patients with identical `P_score = 10` book **Digital X-Ray** at 8:05 AM and 8:12 AM. | Staff queue orders the 8:05 AM booking ahead of the 8:12 AM booking via `created_at ASC`. | `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-04** | Medical Aid Checklist | Staff checks Valid ID and Barangay Indigency, leaves Medical Abstract unchecked, sets status to `incomplete_docs`. | `medical_aid_requests` updates status and displays missing requirement feedback (`Medical Abstract / Prescription`) on the resident's dashboard. | `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |
| **TC-05** | Role Access Control | Logged-in `resident` attempts to access the `health_staff` queue URL (`/staff` / `/api/staff/queue`) directly. | Backend returns `403 Forbidden`; React `ProtectedRoute` denies access and redirects to `/resident`. | `tests/Feature/SprintOneAuthAndRbacTest.php` + Frontend `ProtectedRoute` | **PASSING** |
| **TC-06** | Utilization Summary | Admin filters utilization report by date range after 5 appointments are marked `completed` and 1 `no_show`. | Report displays **Total Booked: 6, Completed: 5, No-Show: 1**. | `tests/Feature/SprintTwoToFourVerificationTest.php` | **PASSING** |

---

## Demo Accounts (Seeded via `DatabaseSeeder`)

Password for all demo accounts: `Password123!`

| Role | Email | Sector | Barangay |
| --- | --- | --- | --- |
| `admin` | `admin@cabuyao-hain.local` | `regular` | Barangay Uno (Poblacion) |
| `health_staff` | `staff@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `resident@cabuyao-hain.local` | `regular` | Banay-Banay |
| `resident` | `senior@cabuyao-hain.local` | `senior_citizen` | Sala |
