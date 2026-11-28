# API Contract — Community Health Scheduler (Cabuyao HAIN Center)

Base URL (via Vite dev proxy): `/api` → Laravel 13 backend (`http://127.0.0.1:8000/api`)
Authentication: Laravel session cookies (`SameSite=Lax`, regenerated on login/register; `/api/*` enables session middleware in `bootstrap/app.php` without CSRF token middleware).
Route model binding: Path parameters `{appointment}`, `{medicalAidRequest}`, and `{service}` match `routes/api.php` and resolve via model primary keys (`appointment_id`, `aid_id`, `service_id`).

---

## Health & Root Endpoints
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Returns basic API status JSON (`service`, `status`, `sprint`). |
| `GET` | `/up` | Public | Laravel framework health-check endpoint (`bootstrap/app.php`). |

## Authentication Endpoints
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Registers a new `resident` (`full_name`, `email`, `contact_number`, `password`, `password_confirmation`, `barangay`, `sector_type`: `regular` \| `senior_citizen` \| `pwd` \| `pregnant`), opens session, returns `201 Created` with `{ message, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticates any role (`resident`, `health_staff`, `admin`) via `email`, `password`, and optional `remember` boolean; returns `422` on invalid credentials. |
| `POST` | `/api/auth/logout` | Authenticated | Invalidates session and clears cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user profile + `sector_weight` (`20` or `0`); returns `401` when unauthenticated. |

## Public Service Catalog
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/services?date=YYYY-MM-DD` | Public | Lists active HAIN Center services (`date` optional, defaults to today) as `{ date, services }` with `service_id`, `service_name`, `service_category`, `daily_capacity`, `booked_count`, `remaining_slots`, `requirements_note`, and `is_active`. |

## Resident Endpoints (`role:resident`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/resident/dashboard` | Returns `{ role, sector_type, sector_weight, active_appointments_count, appointments }` (`active_appointments_count` counts `confirmed` appointments; each appointment includes `service` and `medical_aid_request` with `missing_requirements`). |
| `POST` | `/api/appointments` | Accepts `{ service_id, appointment_date, urgency_level, patient_notes? (max 255), assistance_type? }` inside a DB transaction. Rejects inactive services (`422 "Selected health service is currently inactive."`), enforces `Remaining Slots > 0` (`422 "Daily capacity reached for selected date"` for **TC-01**), computes `priority_score = W_urgency + W_sector` (**TC-02**), generates unique `HAIN-YYYY-XXXX` reference code, and auto-creates `medical_aid_requests` whenever `service_category === 'medical_aid'` or `assistance_type` is supplied (defaulting `assistance_type` to `diagnostic_fee_waiver`). Returns `201 Created`. |
| `PATCH` | `/api/appointments/{appointment}/cancel` | Cancels the resident's own `confirmed` appointment (`appointment_id`) and frees the daily slot. Returns `403` if not the appointment owner and `422` if `status !== 'confirmed'`. |

## Health Staff & Admin Queue Endpoints (`role:health_staff,admin`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/staff/queue?date=YYYY-MM-DD` | Daily non-cancelled queue (`date` optional, defaults to today) returned as `{ date, total_in_queue, queue }` sorted by `priority_score DESC, created_at ASC` (**TC-02**, **TC-03**) with `patient`, `service`, and `medical_aid_request`. |
| `PATCH` | `/api/staff/appointments/{appointment}/status` | Updates disposition (`confirmed`, `completed`, `no_show`, `cancelled`) for `appointment_id`. |
| `PATCH` | `/api/staff/medical-aid/{medicalAidRequest}` | Updates 3-item checklist for `aid_id` (**TC-04**). **All 4 fields are required** on every PATCH: `has_valid_id`, `has_barangay_indigency`, `has_medical_abstract` (booleans), and `aid_status` (`pending_review`, `verified_approved`, `incomplete_docs`); `staff_remarks` is optional/nullable (`max:255`). |

## Admin Capacity & Reporting Endpoints (`role:admin`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/overview` | Returns `{ summary, services }`: all health services, active/total service counts, active daily capacity total, user counts by role, and appointment counts by status. |
| `POST` | `/api/admin/services` | Creates a new health service (`service_name` unique max 100, `service_category`, `daily_capacity` 1–500, `requirements_note` max 1000, optional `is_active` boolean). Returns `201 Created`. |
| `PATCH` | `/api/admin/services/{service}` | Partially updates a health service (`service_id`): `service_name` (unique max 100), `service_category`, `daily_capacity` (1–500), `requirements_note` (max 1000), or `is_active`. |
| `GET` | `/api/admin/reports/utilization?from=YYYY-MM-DD&to=YYYY-MM-DD` | Returns `{ from, to, generated_at, totals, by_service }` (**TC-06**). `from` and `to` are optional (default to start/end of current month; `to` must be `after_or_equal:from`). `totals` and each `by_service` row include `total_booked` (`status != 'cancelled'`), `confirmed`, `completed`, `no_show`, and `cancelled`. |
