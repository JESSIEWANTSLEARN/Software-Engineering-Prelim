# Project Agent Guidelines — Cabuyao HAIN Center (CSP109 Group 11)

- **Product & Technical Blueprint:** Always follow `PROJECT_SPEC.md` (4-table 3NF schema, Priority-Index formula `P_score = W_urgency + W_sector`, 7 HAIN Center services, and TC-01 through TC-06).
- **Modern Web Guidance (Frontend):** For all HTML, CSS, React UI, forms, tables, accessibility, and client-side JS changes in `app-scheduler-frontend/`, activate and follow `.agents/skills/modern-web-guidance/SKILL.md` (sourced from `GoogleChrome/modern-web-guidance`).
- **Browser Support Policy:** Baseline Widely available features without fallbacks; follow guide fallbacks for Newly/Limited availability features (progressive enhancement with `@supports` / `:is()` where needed).
- **Backend Quality Gates (`app-scheduler-backend/`):** Keep Laravel Pint (`pint --test`), Larastan Level 7 (`phpstan analyse`), and Pest 5 (`php artisan test`) green before finishing changes.
