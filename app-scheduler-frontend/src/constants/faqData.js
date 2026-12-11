export const FAQ_CATEGORIES = [
  // =====================================================
  // 1. GETTING STARTED
  // =====================================================
  {
    id: 'getting-started',
    label: 'Getting Started',
    icon: 'user-round',

    questions: [
      {
        question: 'What is the Cabuyao HAIN Center Appointment System?',
        answer:
          'It is a web-based appointment scheduling system that allows Cabuyao residents to check daily service availability, book appointments, and monitor their appointment and medical assistance document statuses.',
      },
      {
        question: 'Who can create an account?',
        answer:
          'Residents of Cabuyao can register for a resident account to access the appointment scheduling portal. Health Center Staff and System Administrators use their assigned accounts.',
      },
      {
        question: 'What health services are available?',
        answer:
          'The system covers seven health services: Digital X-Ray, Ultrasound, CT Scan, Mammogram, Anti-Rabies Vaccination, Routine Immunization, and Medical & Financial Assistance Desk.',
      },
    ],
  },

  // =====================================================
  // 2. APPOINTMENTS AND AVAILABILITY
  // =====================================================
  {
    id: 'appointments',
    label: 'Appointments',
    icon: 'calendar-days',

    questions: [
      {
        question: 'How do I book an appointment?',
        answer:
          'Sign in to your resident account, select your desired health service and appointment date, review the remaining slots, and submit your booking.',
      },
      {
        question: 'How can I check the remaining daily slots?',
        answer:
          'Your Resident Dashboard displays the remaining slots and total daily capacity for each health service. You can also change the selected date to check availability on another day.',
      },
      {
        question: 'What happens when daily capacity is reached?',
        answer:
          'The system prevents additional bookings for that service and date. You will receive a message indicating that daily capacity has been reached. Select another available date instead.',
      },
      {
        question: 'How far in advance can I book?',
        answer:
          'The current system accepts appointment dates from today up to six months in advance.',
      },
      {
        question: 'Will I receive a booking confirmation?',
        answer:
          'After a successful booking, the system generates a unique HAIN reference code. You can view your appointment details and access your printable booking slip through your resident dashboard.',
      },
      {
        question: 'Can I cancel an appointment?',
        answer:
          'Yes. Residents can cancel eligible active appointments through their dashboard. A successful cancellation releases the corresponding daily slot.',
      },
      {
        question: 'Does my appointment have a specific appointment time?',
        answer:
          'The current system schedules appointments by date and organizes patients through a priority-sorted queue. It does not assign a guaranteed individual clock-time appointment.',
      },
    ],
  },

  // =====================================================
  // 3. PRIORITY INDEX
  // =====================================================
  {
    id: 'priority',
    label: 'Priority Queue',
    icon: 'shield-check',

    questions: [
      {
        question: 'What is the Priority Index?',
        answer:
          'The Priority Index is a deterministic scoring mechanism that helps organize the daily health service queue. It considers clinical urgency and vulnerable-sector classification when calculating a patient priority score.',
      },
      {
        question: 'How is my priority score calculated?',
        answer:
          'The system uses P_score = W_urgency + W_sector. Day-0 Animal Bite cases receive +40, Urgent Physician Referrals receive +25, and Routine Diagnostic or Follow-Up cases receive +10. Senior Citizens aged 60 and above, Persons with Disabilities, and Pregnant Patients receive an additional +20. Regular residents receive +0.',
      },
      {
        question: 'Does having a higher priority score mean I will receive immediate treatment?',
        answer:
          'No. A higher priority score determines your position in the system-managed daily queue. It does not guarantee immediate treatment or replace clinical assessment and emergency medical care.',
      },
      {
        question: 'How does the system handle patients with identical priority scores?',
        answer:
          'When two or more patients have the same priority score, the system uses a First-In, First-Out (FIFO) tie-breaker. The earlier booking is placed ahead of later bookings.',
      },
      {
        question: 'Can I select Day-0 Animal Bite urgency for any service?',
        answer:
          'No. The Day-0 Animal Bite urgency classification is applicable only when booking Anti-Rabies Vaccination.',
      },
    ],
  },

  // =====================================================
  // 4. MEDICAL ASSISTANCE AND REQUIREMENTS
  // =====================================================
  {
    id: 'requirements',
    label: 'Requirements',
    icon: 'file-check',

    questions: [
      {
        question: 'What documents are needed for Medical and Financial Assistance?',
        answer:
          'The system tracks three requirements: a Valid ID, Barangay Indigency Certificate, and Medical Abstract or Prescription.',
      },
      {
        question: 'Can I upload my documents through the website?',
        answer:
          'No. The current version uses physical document verification. Residents must present their documents to Health Center Staff, who update the requirement checklist through the staff portal.',
      },
      {
        question: 'How can I check the status of my requirements?',
        answer:
          'Open the Scheduled Appointments and Document Status section of your Resident Dashboard. You can view the checklist and its current status.',
      },
      {
        question: 'What do the medical assistance statuses mean?',
        answer:
          'Pending Review means your documents are awaiting staff verification. Verified & Approved means the requirements have been verified and approved. Incomplete Docs means one or more required documents are missing.',
      },
      {
        question: 'Do all health services have the same document requirements?',
        answer:
          'No. Each health service has its own required documents. Review the Required Documents section of the selected service card before booking and traveling to the facility.',
      },
    ],
  },

  // =====================================================
  // 5. ACCOUNT AND SYSTEM INFORMATION
  // =====================================================
  {
    id: 'account-system',
    label: 'Account & System',
    icon: 'circle-help',

    questions: [
      {
        question: 'Does the system send SMS or email notifications?',
        answer:
          'The current project version does not include SMS or email gateway notifications. Appointment information and document status updates are available through the resident dashboard and printable booking slips.',
      },
      {
        question: 'Can I use the system for life-threatening emergencies?',
        answer:
          'No. Life-threatening emergency cases requiring immediate emergency room admission must bypass online scheduling and seek emergency medical care.',
      },
      {
        question: 'Is the system connected to hospital medical records or diagnostic machines?',
        answer:
          'No. The current system operates as a standalone web application and does not integrate with external Electronic Medical Record (EMR) databases or diagnostic imaging systems.',
      },
      {
        question: 'What should I do if I encounter a problem with my account or booking?',
        answer:
          'Check your account information and appointment details first. For concerns that cannot be resolved through the portal, approach the appropriate HAIN Center personnel through the facility’s official channels.',
      },
    ],
  },
]