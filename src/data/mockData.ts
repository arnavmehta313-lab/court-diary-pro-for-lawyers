import { Case, NotificationSettings, CommLog, CourtType, CaseCategory } from '../types';

export const COURT_TYPES: CourtType[] = [
  'Civil Court',
  'District Court',
  'Sessions Court',
  'High Court',
  'Consumer Court',
  'Family Court',
  'Labour Court',
  'Revenue Court',
  'Tribunal'
];

export const CASE_CATEGORIES: CaseCategory[] = [
  'Civil Suit',
  'Criminal Case',
  'Arbitration',
  'Execution Petition',
  'Appeal',
  'Revision',
  'Writ Petition',
  'Consumer Complaint',
  'Rent Matter',
  'Family Matter',
  'Recovery Suit',
  'MACT',
  'Miscellaneous Application',
  'Other'
];

export const HEARING_STAGES = [
  'Filing',
  'Appearance',
  'Written Statement',
  'Evidence',
  'Cross Examination',
  'Arguments',
  'Orders',
  'Judgment',
  'Execution',
  'Compliance',
  'Adjourned',
  'Settlement Talks',
  'Disposed'
];

// Today is June 12, 2026
export const INITIAL_CASES: Case[] = [
  {
    id: 'case-1',
    title: 'Ramesh Sharma Vs Amit Verma & Ors.',
    caseNumber: 'OS 423/2024',
    year: 2024,
    courtName: 'District Court - Senior Civil Division',
    courtType: 'District Court',
    category: 'Civil Suit',
    clients: [
      {
        id: 'cl-1',
        name: 'Ramesh Sharma',
        mobile: '9876543210',
        altMobile: '9876543211',
        email: 'ramesh.sharma@email.com',
        address: 'Flat 405, Vardhaman Heights, MG Road, Sector 4'
      }
    ],
    advocateNotes: 'Partition suit regarding ancestor property in suburban area. Key documents include grandfather\'s registered Will and municipal tax records.',
    status: 'Active',
    judgeName: 'Justice S. K. Gupta',
    previousDate: '2026-05-10',
    nextDate: '2026-06-12', // Today!
    stage: 'Evidence',
    remarks: 'Plaintiff\'s evidence to be continued. Present witness No. 1 and 2.',
    internalNotes: 'Witness standard affidavit is pre-filed. Ensure original sale deeds are present in court.',
    hearingHistory: [
      {
        id: 'h1',
        previousDate: '2026-03-12',
        nextDate: '2026-05-10',
        stage: 'Appearance',
        remarks: 'Defendants served. Appearance filed.',
        internalNotes: 'Payment received for interim stage.'
      },
      {
        id: 'h2',
        previousDate: '2026-05-10',
        nextDate: '2026-06-12',
        stage: 'Evidence',
        remarks: 'Part-heard plaintiff evidence.',
        internalNotes: 'Make sure to highlight boundaries in the map document.'
      }
    ],
    documents: [
      {
        id: 'doc-1',
        name: 'Plaint_And_Will.pdf',
        type: 'application/pdf',
        uploadedAt: '2026-01-15 14:30',
        size: '1.8 MB'
      },
      {
        id: 'doc-2',
        name: 'Tax_Receipts_1998_to_2024.pdf',
        type: 'application/pdf',
        uploadedAt: '2026-02-10 11:15',
        size: '4.5 MB'
      }
    ]
  },
  {
    id: 'case-2',
    title: 'State of Maharashtra Vs Vijay Mallya',
    caseNumber: 'SCC 502/2025',
    year: 2025,
    courtName: 'Sessions Court - Room No. 4',
    courtType: 'Sessions Court',
    category: 'Criminal Case',
    clients: [
      {
        id: 'cl-2',
        name: 'Vijay Mallya',
        mobile: '9988776655',
        altMobile: '9988776644',
        email: 'mallyavijay@email.co.uk',
        address: 'Kingfisher Villa, Mandwa Beach, Alibaug'
      }
    ],
    advocateNotes: 'Check cheque bouncing issue. Negotiate for immediate partial payment settlement.',
    status: 'Active',
    judgeName: 'Justice M. R. Patil',
    previousDate: '2026-04-20',
    nextDate: '2026-06-12', // Today!
    stage: 'Cross Examination',
    remarks: 'Cross-examination of complainant\'s bank representative.',
    internalNotes: 'Prepare questions regarding account freeze date and insufficient fund memo timing.',
    hearingHistory: [
      {
        id: 'h3',
        previousDate: '2026-03-01',
        nextDate: '2026-04-20',
        stage: 'Written Statement',
        remarks: 'Statement of accused recorded under Section 313.',
        internalNotes: 'Need defense balance statements.'
      }
    ],
    documents: []
  },
  {
    id: 'case-3',
    title: 'Priya Patel Vs Rohan Patel',
    caseNumber: 'FC 88/2025',
    year: 2025,
    courtName: 'Family Court No. 2',
    courtType: 'Family Court',
    category: 'Family Matter',
    clients: [
      {
        id: 'cl-3',
        name: 'Priya Patel',
        mobile: '8877665544',
        altMobile: '',
        email: 'priya.patel@email.com',
        address: 'Block B-22, Silver Spring, Off Link Road'
      }
    ],
    advocateNotes: 'Maintenance petition with permanent alimony claims. Standard living index to be filed.',
    status: 'Active',
    judgeName: 'Judge Smt. Vandana Shah',
    previousDate: '2026-05-15',
    nextDate: '2026-06-13', // Tomorrow!
    stage: 'Settlement Talks',
    remarks: 'Mediation sitting schedule at 11:30 AM before Chief Counsellor.',
    internalNotes: 'Client is willing to settle if alimony and child visitation rights are resolved reasonably.',
    hearingHistory: [
      {
        id: 'h4',
        previousDate: '2026-04-10',
        nextDate: '2026-05-15',
        stage: 'Evidence',
        remarks: 'Wife affidavit in evidence filed with income disclosure.',
        internalNotes: 'Husband trying to hide business revenues. Must subpoena tax records.'
      }
    ],
    documents: [
      {
        id: 'doc-3',
        name: 'Marriage_Certificate.png',
        type: 'image/png',
        uploadedAt: '2025-12-05 10:20',
        size: '620 KB'
      }
    ]
  },
  {
    id: 'case-4',
    title: 'Acme Corp. Vs TechSolutions Ltd.',
    caseNumber: 'ARB 12/2026',
    year: 2026,
    courtName: 'High Court of Bombay - Arbitration Panel',
    courtType: 'High Court',
    category: 'Arbitration',
    clients: [
      {
        id: 'cl-41',
        name: 'Siddharth Mehta (CEO, Acme Corp)',
        mobile: '9555123456',
        altMobile: '9555123457',
        email: 'ceo@acmecorp.com',
        address: 'Empire Block-A, BKC, Bandra'
      },
      {
        id: 'cl-42',
        name: 'Anjali Desai (Legal Counsel)',
        mobile: '9555654321',
        altMobile: '',
        email: 'legal@acmecorp.com',
        address: 'Empire Block-A, BKC, Bandra'
      }
    ],
    advocateNotes: 'Contractual dispute over delayed software implementation and lost milestone revenues.',
    status: 'Active',
    judgeName: 'Sole Arbitrator Justice (Retd.) R. V. Raveendran',
    previousDate: '2026-05-20',
    nextDate: '2026-06-17', // Upcoming
    stage: 'Arguments',
    remarks: 'Interim measures under Sec 9 application. Rejoinder arguments by Peterson.',
    internalNotes: 'File details of cloud hosting server bills as immediate damages proof.',
    hearingHistory: [],
    documents: [
      {
        id: 'doc-4',
        name: 'Master Service Agreement.pdf',
        type: 'application/pdf',
        uploadedAt: '2026-03-01 09:30',
        size: '3.4 MB'
      }
    ]
  },
  {
    id: 'case-5',
    title: 'Kishore Kumar Vs National Insurance Co.',
    caseNumber: 'CCC 991/2024',
    year: 2024,
    courtName: 'State Consumer Disputes Forum',
    courtType: 'Consumer Court',
    category: 'Consumer Complaint',
    clients: [
      {
        id: 'cl-5',
        name: 'Kishore Kumar',
        mobile: '7766554433',
        altMobile: '',
        email: 'kumar.kishore@email.com',
        address: 'Sector 15, Vashi, Navi Mumbai'
      }
    ],
    advocateNotes: 'Claim under health policy rejected on false premium dues claims. Bank statement shows immediate successful deduction.',
    status: 'Active',
    judgeName: 'President Mr. Justice Ashok Bhan',
    previousDate: '2026-05-02',
    nextDate: '2026-06-25', // Far upcoming
    stage: 'Orders',
    remarks: 'For orders on admissibility of bank online screenshot receipts.',
    internalNotes: 'Check consumer forum precedent regarding online transaction failures.',
    hearingHistory: [],
    documents: []
  },
  {
    id: 'case-6',
    title: 'Ananya Builders Vs Municipal Corporation',
    caseNumber: 'WP 1205/2023',
    year: 2023,
    courtName: 'High Court - Division Bench II',
    courtType: 'High Court',
    category: 'Writ Petition',
    clients: [
      {
        id: 'cl-6',
        name: 'Deepak Shah (Director)',
        mobile: '9123456789',
        altMobile: '',
        email: 'dshah@ananyabuilders.com',
        address: 'Regency Plaza, Thane West'
      }
    ],
    advocateNotes: 'Writ challenging cancellation of construction NOC. Landmark case, requires detailed oral submissions.',
    status: 'Stayed',
    previousDate: '2026-01-10',
    nextDate: '2026-10-15',
    stage: 'Compliance',
    remarks: 'Interim stay extended. Municipal Corporation directed to file detailed reply affidavit in 4 weeks.',
    internalNotes: 'Examine if municipal bylaws allow supplementary layouts.',
    hearingHistory: [
      {
        id: 'h5',
        previousDate: '2025-11-20',
        nextDate: '2026-01-10',
        stage: 'Arguments',
        remarks: 'Notice issued. Interim relief granted staying the demolition order.',
        internalNotes: 'Showed urgent irreparable loss.'
      }
    ],
    documents: []
  },
  {
    id: 'case-7',
    title: 'Satish Gokhale Vs S.N. Agro Ltd.',
    caseNumber: 'EP 15/2022',
    year: 2022,
    courtName: 'Civil Court Junior Division',
    courtType: 'Civil Court',
    category: 'Execution Petition',
    clients: [
      {
        id: 'cl-7',
        name: 'Satish Gokhale',
        mobile: '9822334455',
        altMobile: '',
        email: 'satish.gokhale@gmail.com',
        address: 'Deccan Gymkhana, Pune'
      }
    ],
    advocateNotes: 'Execution of money decree passed in 2021. Attachment of bank accounts list filed.',
    status: 'Disposed',
    previousDate: '2026-04-10',
    nextDate: '2026-05-30',
    stage: 'Judgment',
    remarks: 'Full execution satisfaction reported. Decree-holder received complete decretal amount of ₹8,50,000.',
    internalNotes: 'No further action required. Case file archived in Box No. A-14.',
    hearingHistory: [
      {
        id: 'h6',
        previousDate: '2026-03-01',
        nextDate: '2026-04-10',
        stage: 'Execution',
        remarks: 'Warrants of attachment of movables issued.',
        internalNotes: 'Police security was requested.'
      }
    ],
    documents: [
      {
        id: 'doc-7',
        name: 'Final_Satisfaction_Decree.pdf',
        type: 'application/pdf',
        uploadedAt: '2026-05-30 16:00',
        size: '1.2 MB'
      }
    ]
  },
  {
    id: 'case-8',
    title: 'Ajay Kadam Vs Shiv Prasad',
    caseNumber: 'RC 180/2024',
    year: 2024,
    courtName: 'Small Causes Court No. 1',
    courtType: 'Civil Court',
    category: 'Rent Matter',
    clients: [
      {
        id: 'cl-8',
        name: 'Ajay Kadam',
        mobile: '8899889988',
        altMobile: '8899889987',
        email: 'ajay_rent@gmail.com',
        address: 'Shivaji Park, Dadar'
      }
    ],
    advocateNotes: 'Eviction suit on ground of bona fide requirement and nonpayment of agreed rent.',
    status: 'Active',
    previousDate: '2026-04-15',
    nextDate: '2026-06-10', // Overdue update (next Date has passed without update!)
    stage: 'Evidence',
    remarks: 'Cross-examination of Defendant scheduled. Adjourned on request.',
    internalNotes: 'Defendant has been dragging hearings. Request cost on next date.',
    hearingHistory: [],
    documents: []
  }
];

export const INITIAL_NOTIFICATIONS: CommLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-06-11 09:30',
    channel: 'SMS',
    recipientName: 'Ramesh Sharma',
    recipientContact: '9876543210',
    message: 'Dear Ramesh Sharma, your case OS 423/2024 is listed before District Court - Senior Civil Division on 2026-06-12. Please contact your advocate if required.',
    status: 'Sent'
  },
  {
    id: 'log-2',
    timestamp: '2026-06-11 09:32',
    channel: 'WhatsApp',
    recipientName: 'Ramesh Sharma',
    recipientContact: '9876543210',
    message: 'Reminder: Your matter Ramesh Sharma Vs Amit Verma & Ors. is scheduled on 2026-06-12 before District Court - Senior Civil Division.',
    status: 'Sent'
  },
  {
    id: 'log-3',
    timestamp: '2026-06-11 09:40',
    channel: 'Email',
    recipientName: 'Ramesh Sharma',
    recipientContact: 'ramesh.sharma@email.com',
    message: 'Subject: Upcoming Court Hearing Reminder - Ramesh Sharma Vs Amit Verma & Ors. (OS 423/2024). Listed before District Court - Senior Civil Division on 2026-06-12.',
    status: 'Sent'
  },
  {
    id: 'log-4',
    timestamp: '2026-06-11 09:42',
    channel: 'WhatsApp',
    recipientName: 'Vijay Mallya',
    recipientContact: '9988776655',
    message: 'Reminder: Your matter State of Maharashtra Vs Vijay Mallya is scheduled on 2026-06-12 before Sessions Court - Room No. 4.',
    status: 'Sent'
  }
];

export const DEFAULT_SETTINGS: NotificationSettings = {
  reminderDays: {
    sevenDays: false,
    threeDays: false,
    oneDay: false,
    onDate: false
  },
  enabledChannels: {
    sms: true,
    whatsapp: true,
    email: true
  },
  advocateName: 'Advocate Workspace',
  advocateEmail: 'advocate@example.com',
  advocateMobile: '9820098200',
  emailRemindersEnabled: false
};
