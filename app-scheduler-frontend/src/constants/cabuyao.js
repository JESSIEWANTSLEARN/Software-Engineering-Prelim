export const CABUYAO_BARANGAYS = [
  'Baclaran',
  'Banay-Banay',
  'Banlic',
  'Bigaa',
  'Butong',
  'Casile',
  'Diezmo',
  'Gulod',
  'Mamatid',
  'Marinig',
  'Niugan',
  'Pittland',
  'Pulo',
  'Sala',
  'San Isidro',
  'Barangay Uno (Poblacion)',
  'Barangay Dos (Poblacion)',
  'Barangay Tres (Poblacion)',
]

export const SECTOR_OPTIONS = [
  {
    value: 'regular',
    label: 'Regular Resident',
    weight: '+0',
    points: 0,
    description: 'Standard community priority',
  },
  {
    value: 'senior_citizen',
    label: 'Senior Citizen (60+)',
    weight: '+20',
    points: 20,
    description: 'Vulnerable sector priority',
  },
  {
    value: 'pwd',
    label: 'Person with Disability',
    weight: '+20',
    points: 20,
    description: 'Vulnerable sector priority',
  },
  {
    value: 'pregnant',
    label: 'Pregnant Patient',
    weight: '+20',
    points: 20,
    description: 'Vulnerable sector priority',
  },
]

export const URGENCY_OPTIONS = [
  {
    value: 'routine',
    label: 'Routine Diagnostic / Follow-Up',
    weight: '+10',
    points: 10,
    description: 'Scheduled diagnostic, follow-up, or standard checkup',
  },
  {
    value: 'urgent_referral',
    label: 'Urgent Physician Referral',
    weight: '+25',
    points: 25,
    description: 'Doctor-referred priority diagnostic or medical aid case',
  },
  {
    value: 'animal_bite_day0',
    label: 'Animal Bite / Day-0 PEP',
    weight: '+40',
    points: 40,
    description: 'Clinically urgent Day-0 anti-rabies post-exposure prophylaxis',
  },
]

export const ASSISTANCE_OPTIONS = [
  { value: 'diagnostic_fee_waiver', label: 'Diagnostic Fee Waiver' },
  { value: 'medicine_assistance', label: 'Medicine Assistance' },
  { value: 'hospital_bill_aid', label: 'Hospital Bill Aid' },
]

export const SECTOR_LABELS = Object.fromEntries(SECTOR_OPTIONS.map((o) => [o.value, o.label]))

export const URGENCY_LABELS = Object.fromEntries(URGENCY_OPTIONS.map((o) => [o.value, o.label]))

export const ASSISTANCE_LABELS = Object.fromEntries(ASSISTANCE_OPTIONS.map((o) => [o.value, o.label]))

export const AID_STATUS_LABELS = {
  pending_review: 'Pending Review',
  verified_approved: 'Verified & Approved',
  incomplete_docs: 'Incomplete Docs',
}

export const APPOINTMENT_STATUS_LABELS = {
  confirmed: 'Confirmed',
  completed: 'Completed',
  no_show: 'No-Show',
  cancelled: 'Cancelled',
}

export const ROLE_HOME = {
  resident: '/resident',
  health_staff: '/staff',
  admin: '/admin',
}

export const ROLE_LABELS = {
  resident: 'Resident / Patient',
  health_staff: 'Health Center Staff',
  admin: 'System Administrator',
}

export const CATEGORY_LABELS = {
  diagnostics: 'Diagnostics',
  vaccination: 'Vaccination',
  medical_aid: 'Medical Aid',
}

export const DEMO_ACCOUNTS = [
  {
    label: 'Resident (Regular)',
    email: 'resident@cabuyao-hain.local',
    password: 'Password123!',
    meta: 'Banay-Banay · +0 weight',
  },
  {
    label: 'Resident (Senior 60+)',
    email: 'senior@cabuyao-hain.local',
    password: 'Password123!',
    meta: 'Sala · +20 priority',
  },
  {
    label: 'Health Center Staff',
    email: 'staff@cabuyao-hain.local',
    password: 'Password123!',
    meta: 'Priority Queue Portal',
  },
  {
    label: 'System Admin',
    email: 'admin@cabuyao-hain.local',
    password: 'Password123!',
    meta: 'Capacity & Reports',
  },
]
