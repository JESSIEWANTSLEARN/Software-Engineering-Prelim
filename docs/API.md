# API Contract — Community Health Scheduler (Cabuyao HAIN Center)

Base URL (via Vite dev proxy): `/api` → Laravel 13 backend (`http://127.0.0.1:8000/api`)
Authentication: Laravel session cookies (`SameSite=Lax`, regenerated on login/register).

---

## Authentication Endpoints
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Registers a new `resident` with `barangay` and `sector_type` (`regular`, `senior_citizen`, `pwd`, `pregnant`), opens session. |
| `POST` | `/api/auth/login` | Public | Authenticates any role (`resident`, `health_staff`, `admin`) via email & password. |
| `POST` | `/api/auth/logout` | Authenticated | Invalidates session and clears cookie. |
| `GET` | `/api/auth/me` | Authenticated | Returns current authenticated user profile + `sector_weight` (`20` or `0`). |

## Public Service Catalog
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/services?date=YYYY-MM-DD` | Public | Lists active HAIN Center services with `daily_capacity`, `booked_count`, `remaining_slots`, and `requirements_note`. |

## Resident Endpoints (`role:resident`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/resident/dashboard` | Returns resident sector weight, active appointment count, and appointments with `service` and `medical_aid_request` (`missing_requirements`). |
| `POST` | `/api/appointments` | Books a slot inside a DB transaction. Enforces `Remaining Slots > 0` (`422 "Daily capacity reached for selected date"` for **TC-01**), computes `priority_score = W_urgency + W_sector` (**TC-02**), generates unique `HAIN-YYYY-XXXX` reference code, and auto-creates `medical_aid_requests` when booking medical aid. |
| `PATCH` | `/api/appointments/{appointment_id}/cancel` | Cancels the resident's own `confirmed` appointment and frees the daily slot. |

## Health Staff & Admin Queue Endpoints (`role:health_staff,admin`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/staff/queue?date=YYYY-MM-DD` | Daily non-cancelled queue sorted by `priority_score DESC, created_at ASC` (**TC-02**, **TC-03**). |
| `PATCH` | `/api/staff/appointments/{appointment_id}/status` | Updates disposition (`confirmed`, `completed`, `no_show`, `cancelled`). |
| `PATCH` | `/api/staff/medical-aid/{aid_id}` | Updates 3-item checklist (`has_valid_id`, `has_barangay_indigency`, `has_medical_abstract`), `staff_remarks`, and `aid_status` (`pending_review`, `verified_approved`, `incomplete_docs`) (**TC-04**). |

## Admin Capacity & Reporting Endpoints (`role:admin`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/overview` | Returns all health services, daily capacity totals, user counts by role, and appointment counts by status. |
| `POST` | `/api/admin/services` | Creates a new health service with daily capacity cap and requirements note. |
| `PATCH` | `/api/admin/services/{service_id}` | Updates a health service's capacity, category, requirements note, or active flag. |
| `GET` | `/api/admin/reports/utilization?from=YYYY-MM-DD&to=YYYY-MM-DD` | Returns range totals (`total_booked`, `completed`, `no_show`, `confirmed`, `cancelled`) and per-service breakdown (**TC-06**). |
