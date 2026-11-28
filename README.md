# Priority-Indexed Appointment Scheduling and Daily Capacity Management Web System for Community Health Services

**University of Cabuyao (Pamantasan ng Cabuyao) — College of Computing Studies**
**Course:** CSP109 – Software Engineering 1 | **Group:** Group 11
**Group Leader:** John Jessie Palarao | **Lead Programmer:** Jhon Paul C. Villasanta
**Target Facility:** City of Cabuyao I.H.E.L.P. / **HAIN Center (Helping All In Need)**

---

## Overview

This web system replaces manual walk-in logbooks for Cabuyao community healthcare services (**Digital X-Ray, Ultrasound, CT Scan, Mammogram, Anti-Rabies Vaccination, Routine Immunization, and Medical & Financial Assistance**) with:

1. **Real-Time Remaining-Slot Visibility & Daily Capacity Enforcement** — prevents overbooking inside a transactional capacity check (`Remaining Slots = daily_capacity - active_booked`).
2. **Deterministic Priority-Index Engine (SO 2)** — ranks the daily clinic queue automatically by clinical urgency and vulnerable-sector status, with a strict FIFO tie-breaker (`ORDER BY priority_score DESC, created_at ASC, appointment_id ASC`).
3. **Role-Based Portals (RBAC)** — separate dashboards for **Residents/Patients**, **Health Center Staff**, and **System Administrators**.
4. **Medical Assistance Requirement Checklist Tracking** — staff verify physical documents (**Valid ID**, **Barangay Indigency Certificate**, **Medical Abstract / Prescription**) and residents immediately see missing-document feedback.
5. **Printable Booking Slips & Utilization Summary Reports** — unique `HAIN-YYYY-XXXX` booking slips for residents and filterable date-range utilization reports (`Total Booked`, `Completed`, `No-Show`, `Confirmed` in the UI; API also returns `Cancelled`) for administrators.

---

## Core Scheduling Logic

### 1. Daily Slot Capacity Cap
Before confirming a booking on `appointment_date` (within `today` to `today + 6 months`, `Asia/Manila`):

```text
Remaining Slots = daily_capacity - Booked Count (status != 'cancelled')
```

- If `Remaining Slots > 0`: booking is accepted with a unique `HAIN-YYYY-XXXX` reference code (derived from `appointment_id`).
- If `Remaining Slots == 0`: booking is rejected (`422`) with `"Daily capacity reached for selected date"`.

### 2. Deterministic Priority-Index Scoring
```text
P_score = W_urgency + W_sector
```

| Factor | Category | Weight |
| --- | --- | --- |
| **Clinical Urgency (`W_urgency`)** | Animal Bite / Day-0 PEP (`animal_bite_day0`, Anti-Rabies Vaccination only) | `+40` |
| | Urgent Physician Referral (`urgent_referral`) | `+25` |
| | Routine Diagnostic / Follow-Up (`routine`) | `+10` |
| **Vulnerable Sector (`W_sector`)** | Senior Citizen (60+), PWD, or Pregnant (`senior_citizen`, `pwd`, `pregnant`) | `+20` |
| | Regular Resident (`regular`) | `+0` |

Queue ordering: `ORDER BY priority_score DESC, created_at ASC, appointment_id ASC` (FIFO tie-breaker).

---

## Architecture & Tech Stack

| Layer | Technology | Directory |
| --- | --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Lucide Icons, Modern Web Guidance (`<dialog>`, `<progress>`, `:user-invalid`, `@container`) | `app-scheduler-frontend/` |
| **Backend API** | Laravel 13, PHP 8.4, Session Auth + CSRF (`PreventRequestForgery`) + Role Middleware (`EnsureUserHasRole`) | `app-scheduler-backend/` |
| **Database** | MySQL 8.0 (4-table 3NF schema; SQLite supported for zero-config automated tests) | `database/schema.sql` & `app-scheduler-backend/database/migrations/` |
| **Quality & Testing** | Pest 5 (Feature & Unit), Larastan / PHPStan (Level 7), Laravel Pint, ESLint | `app-scheduler-backend/tests/` |

### Repository Structure
```text
Software-Engineering-Prelim/
├── .agents/                  # Agent skills (modern-web-guidance)
├── app-scheduler-backend/    # Laravel 13 API, 4-table migrations, seeders, Pest 5 tests
├── app-scheduler-frontend/   # Vite 8 + React 19 portals (Resident, Staff, Admin)
├── database/
│   └── schema.sql            # Standalone MySQL 8.0 4-table 3NF schema + 7 HAIN services
├── docs/
│   ├── API.md                # Full REST API contract
│   ├── ERD.md                # 4-table 3NF Mermaid Entity-Relationship Diagram
│   ├── TEST_CASES.md         # CSP109 Verification Matrix (TC-01 to TC-06)
│   └── UML_DIAGRAMS.md       # Use Case, Sequence, Activity & Class diagrams
├── AGENTS.md                 # Project engineering & quality-gate guidelines
├── PROJECT_SPEC.md           # Concept paper & 5-week technical blueprint
└── README.md
```

---

## Local Setup Guide (Windows / Visual Studio / VS Code / MySQL 8.0)

### Prerequisites
- **PHP 8.3 or 8.4** (with `pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`, `curl`, `fileinfo`, `zip` enabled)
- **Composer 2.x**
- **Node.js 20 or 22 LTS** + `npm`
- **MySQL 8.0** (MySQL Server 8.0 / MySQL Workbench / XAMPP)
- **Visual Studio 2022/2026** or **VS Code**

### Step 1: Create the MySQL 8.0 Database
Using MySQL CLI, MySQL Workbench, or phpMyAdmin:
```sql
CREATE DATABASE IF NOT EXISTS community_health_scheduler
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```
*(Optional: You can also inspect or run `database/schema.sql` directly for the standalone 4-table SQL DDL with DB-level `CURRENT_TIMESTAMP` defaults. Laravel migrations below create the 4 domain tables with Eloquent-managed timestamps plus Laravel's 7 framework tables: `sessions`, `password_reset_tokens`, `cache`, `cache_locks`, `jobs`, `job_batches`, and `failed_jobs`.)*

### Step 2: Configure & Migrate the Laravel 13 Backend
```powershell
cd app-scheduler-backend
composer install
copy .env.example .env
```
Edit `app-scheduler-backend/.env` with your local MySQL 8.0 credentials (`DB_DATABASE=community_health_scheduler`, `DB_USERNAME=root`, `DB_PASSWORD=your_mysql_password`). For zero-config local SQLite runs instead, set `DB_CONNECTION=sqlite`, **comment out or remove `DB_DATABASE=community_health_scheduler`** (so Laravel defaults to `database/database.sqlite`), and ensure `database/database.sqlite` exists (`New-Item -ItemType File -Force database\database.sqlite`). Then run:
```powershell
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```
The API server will run at `http://127.0.0.1:8000`.

### Step 3: Run the React 19 Frontend
Open a second terminal:
```powershell
cd app-scheduler-frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000` (or set `VITE_API_BASE_URL` for non-proxied deployments).

---

## Seeded Demo Accounts

All seeded accounts share the password **`Password123!`** (also available as 1-click Quick-Fill buttons on the Login screen):

| Role | Email | Sector / Weight | Portal URL |
| --- | --- | --- | --- |
| **System Admin** | `admin@cabuyao-hain.local` | Regular (`+0`) | `/admin` (also authorized on `/staff`) |
| **Health Center Staff** | `staff@cabuyao-hain.local` | Regular (`+0`) | `/staff` |
| **Resident (Regular)** | `resident@cabuyao-hain.local` | Regular (`+0`) | `/resident` |
| **Resident (Senior 60+)** | `senior@cabuyao-hain.local` | Senior Citizen (`+20`) | `/resident` |

---

## Automated Verification & Quality Gates

All **6 CSP109 Verification Test Cases** plus **19 backend regression/security/RBAC tests** (`tests/Feature/AuditFixesAndCoverageTest.php`) are verified in the Pest 5 suite (`php artisan test`), with frontend UI checks verified manually (no frontend test runner is configured):

| Test ID | Module | Verification | Status |
| --- | --- | --- | --- |
| **TC-01** | Daily Capacity Cap (10/10 CT Scan blocks 11th booking) | Automated (Pest 5) | Passing |
| **TC-02** | Priority-Index Calculation (Senior + Day-0 Animal Bite = `60` > Routine `10`) | Automated (Pest 5) | Passing |
| **TC-03** | FIFO Tie-Breaker (8:05 AM ordered ahead of 8:12 AM for equal `P = 10`) | Automated (Pest 5) | Passing |
| **TC-04** | Medical Aid 3-Item Checklist (`incomplete_docs` feedback on Resident dashboard) | Automated API (Pest 5) + Manual UI | Passing |
| **TC-05** | Role Access Control (`resident` blocked with `403` on API & redirected from `/staff`) | Automated API `403` (Pest 5) + Manual UI redirect (`ProtectedRoute`) | Passing |
| **TC-06** | Admin Utilization Summary (`Total Booked: 6, Completed: 5, No-Show: 1`) | Automated (Pest 5) | Passing |

### Run Verification Commands
```powershell
# Backend formatting, static analysis (Larastan Level 7), and Pest 5 suite (31 tests / 310 assertions)
cd app-scheduler-backend
vendor\bin\pint --test
vendor\bin\phpstan analyse
php artisan test

# Frontend linting and production bundle
cd ..\app-scheduler-frontend
npm run lint
npm run build
```

---

## Documentation Index
- [Project Concept & 5-Week Blueprint](PROJECT_SPEC.md)
- [REST API Contract](docs/API.md)
- [4-Table 3NF Entity-Relationship Diagram](docs/ERD.md)
- [UML Diagrams (Use Case, Sequence, Activity, Class)](docs/UML_DIAGRAMS.md)
- [Verification Test Case Matrix (TC-01 – TC-06)](docs/TEST_CASES.md)
- [Standalone MySQL 8.0 DDL Script](database/schema.sql)
