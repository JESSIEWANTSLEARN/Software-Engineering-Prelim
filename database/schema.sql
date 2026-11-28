-- ============================================================================
-- Priority-Indexed Appointment Scheduling & Daily Capacity Management System
-- City of Cabuyao — HAIN Center (I.H.E.L.P. Community Health Services)
-- CSP109 – Software Engineering 1 | Group 11 | 4-Table 3NF MySQL 8.0 Schema
--
-- Note: Standalone SQL DDL provides DB-level CURRENT_TIMESTAMP defaults for
-- raw imports; Laravel migrations use Eloquent-managed nullable timestamps
-- ($table->timestamps()) plus Laravel's 7 framework tables.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS community_health_scheduler
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE community_health_scheduler;

-- 1. Users (Residents/Patients, Health Staff, System Admin)
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    contact_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    barangay VARCHAR(80) NOT NULL,
    sector_type ENUM('regular', 'senior_citizen', 'pwd', 'pregnant') NOT NULL DEFAULT 'regular',
    role ENUM('resident', 'health_staff', 'admin') NOT NULL DEFAULT 'resident',
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Health Services & Daily Slot Capacities (HAIN Center Aligned)
CREATE TABLE IF NOT EXISTS health_services (
    service_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL UNIQUE,
    service_category ENUM('diagnostics', 'vaccination', 'medical_aid') NOT NULL,
    daily_capacity INT UNSIGNED NOT NULL DEFAULT 30,
    requirements_note TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO health_services (service_name, service_category, daily_capacity, requirements_note, is_active)
VALUES
    ('Digital X-Ray', 'diagnostics', 25, 'Valid ID, Physician Request / Referral Slip', TRUE),
    ('Ultrasound', 'diagnostics', 20, 'Valid ID, Physician Request Form', TRUE),
    ('CT Scan', 'diagnostics', 10, 'Valid ID, Specialist Referral, Lab Clearance', TRUE),
    ('Mammogram', 'diagnostics', 15, 'Valid ID, Physician Request', TRUE),
    ('Anti-Rabies Vaccination', 'vaccination', 40, 'Valid ID, Animal Bite Record Card (for follow-up doses)', TRUE),
    ('Routine Immunization', 'vaccination', 35, 'Valid ID / Immunization Record Book', TRUE),
    ('Medical & Financial Assistance Desk', 'medical_aid', 30, 'Valid ID, Barangay Indigency Certificate, Medical Abstract / Prescription', TRUE)
AS new_svc
ON DUPLICATE KEY UPDATE
    service_category = new_svc.service_category,
    daily_capacity = new_svc.daily_capacity,
    requirements_note = new_svc.requirements_note,
    is_active = new_svc.is_active;

-- 3. Priority-Indexed Appointments
CREATE TABLE IF NOT EXISTS appointments (
    appointment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reference_code VARCHAR(20) NOT NULL UNIQUE,
    patient_id BIGINT UNSIGNED NOT NULL,
    service_id BIGINT UNSIGNED NOT NULL,
    appointment_date DATE NOT NULL,
    urgency_level ENUM('routine', 'urgent_referral', 'animal_bite_day0') NOT NULL DEFAULT 'routine',
    priority_score INT UNSIGNED NOT NULL DEFAULT 10,
    patient_notes VARCHAR(255) NULL,
    status ENUM('confirmed', 'completed', 'no_show', 'cancelled') NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_service_date_status (service_id, appointment_date, status),
    INDEX idx_daily_priority_queue (appointment_date, priority_score, created_at),
    CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT fk_appointments_service FOREIGN KEY (service_id) REFERENCES health_services (service_id)
) ENGINE=InnoDB;

-- 4. Medical Assistance Requirement Checklist Tracking
CREATE TABLE IF NOT EXISTS medical_aid_requests (
    aid_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    appointment_id BIGINT UNSIGNED NOT NULL,
    assistance_type ENUM('diagnostic_fee_waiver', 'medicine_assistance', 'hospital_bill_aid') NOT NULL,
    has_valid_id BOOLEAN NOT NULL DEFAULT FALSE,
    has_barangay_indigency BOOLEAN NOT NULL DEFAULT FALSE,
    has_medical_abstract BOOLEAN NOT NULL DEFAULT FALSE,
    staff_remarks VARCHAR(255) NULL,
    aid_status ENUM('pending_review', 'verified_approved', 'incomplete_docs') NOT NULL DEFAULT 'pending_review',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_medical_aid_appointment (appointment_id),
    CONSTRAINT fk_medical_aid_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (appointment_id) ON DELETE CASCADE
) ENGINE=InnoDB;
