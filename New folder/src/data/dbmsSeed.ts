import type {
  AttendanceRecord,
  BloodGroup,
  GymSettings,
  MemberBookingRecord,
  MemberRecord,
  PaymentRecord,
  PlanType,
  TrainerBookingRecord,
  TrainerRecord,
  TriggerLogRecord,
} from '../types/gym';

export interface PlanDefinition {
  code: PlanType;
  label: string;
  shortLabel: string;
  months: number;
  fee: number;
  perks: string[];
}

export const PLAN_CATALOG: Record<PlanType, PlanDefinition> = {
  '6_MONTHS': {
    code: '6_MONTHS',
    label: '6-Month Commitment',
    shortLabel: '6 Months',
    months: 6,
    fee: 240,
    perks: [
      'Full Strength & Cardio Floor Access',
      'Biometric Check-In / Check-Out Tracking',
      '2 Personal Trainer Assessments',
      'Blood Group & Medical Safety Profile',
    ],
  },
  '1_YEAR': {
    code: '1_YEAR',
    label: '1-Year Elite Pass',
    shortLabel: '1 Year',
    months: 12,
    fee: 420,
    perks: [
      'Unlimited 24/7 All-Zone Access',
      'Priority Trainer Assignment & Weekly Check-ins',
      'Recovery Zone & Nutrition Blueprint',
      'Zero Freeze Fee + Guest Passes',
    ],
  },
};

export const BLOOD_GROUPS: BloodGroup[] = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];

export const GYM_ZONES = ['Strength Floor', 'Cardio Deck', 'CrossFit Box', 'Recovery Zone'];

export const INITIAL_SETTINGS: GymSettings = {
  gymName: 'FITNESS HOME',
  branchCode: 'FH-CLUB-01',
  adminName: 'Vikram Rathore',
  adminRole: 'Club Director & Administrator',
  adminEmail: 'admin@fitnesshome.io',
  phone: '+1 (760) 234-8890',
  address: '2740 Gateway Rd, Carlsbad, San Diego, CA',
  maxFloorCapacity: 45,
  strictTriggersEnabled: true,
};

export const INITIAL_TRAINERS: TrainerRecord[] = [
  {
    trainer_id: 'TRN-201',
    full_name: 'Marcus Vance',
    specialty: 'Strength & Powerlifting',
    phone: '+1 (555) 401-1120',
    email: 'm.vance@fitnesshome.io',
    blood_group: 'O+',
    shift_start: '06:00',
    shift_end: '14:00',
    max_capacity: 6,
    monthly_salary: 4200,
    status: 'On Duty',
  },
  {
    trainer_id: 'TRN-202',
    full_name: 'Elena Rostova',
    specialty: 'HIIT & Metabolic Conditioning',
    phone: '+1 (555) 401-2245',
    email: 'e.rostova@fitnesshome.io',
    blood_group: 'A+',
    shift_start: '07:00',
    shift_end: '15:00',
    max_capacity: 6,
    monthly_salary: 4100,
    status: 'On Duty',
  },
  {
    trainer_id: 'TRN-203',
    full_name: 'Devon Brooks',
    specialty: 'Olympic Lifting & Mobility',
    phone: '+1 (555) 401-3389',
    email: 'd.brooks@fitnesshome.io',
    blood_group: 'B+',
    shift_start: '13:00',
    shift_end: '21:00',
    max_capacity: 5,
    monthly_salary: 3950,
    status: 'On Duty',
  },
  {
    trainer_id: 'TRN-204',
    full_name: 'Priya Nair',
    specialty: 'Functional Rehab & Core',
    phone: '+1 (555) 401-4490',
    email: 'p.nair@fitnesshome.io',
    blood_group: 'AB+',
    shift_start: '14:00',
    shift_end: '22:00',
    max_capacity: 5,
    monthly_salary: 4000,
    status: 'Off Shift',
  },
];

export const INITIAL_MEMBERS: MemberRecord[] = [
  {
    member_id: 'MEM-1001',
    full_name: 'Aarav Sharma',
    email: 'aarav.sharma@mail.com',
    phone: '+1 (555) 812-3001',
    address: '418 Oakridge Ave, Apt 4B, Metro North',
    blood_group: 'O+',
    emergency_contact: 'Meera Sharma (+1 555-812-9001)',
    plan_type: '1_YEAR',
    plan_fee: 420,
    join_date: '2026-06-15',
    expiry_date: '2027-06-15',
    assigned_trainer_id: 'TRN-201',
    status: 'Active',
    created_at: '2026-06-15T08:12:00Z',
  },
  {
    member_id: 'MEM-1002',
    full_name: 'Sophia Martinez',
    email: 'sophia.m@mail.com',
    phone: '+1 (555) 812-3002',
    address: '92 Harbor View Rd, Suite 12, Westside',
    blood_group: 'A+',
    emergency_contact: 'Carlos Martinez (+1 555-812-9002)',
    plan_type: '6_MONTHS',
    plan_fee: 240,
    join_date: '2026-08-10',
    expiry_date: '2027-02-10',
    assigned_trainer_id: 'TRN-202',
    status: 'Active',
    created_at: '2026-08-10T09:40:00Z',
  },
  {
    member_id: 'MEM-1003',
    full_name: 'Liam O’Connor',
    email: 'liam.oconnor@mail.com',
    phone: '+1 (555) 812-3003',
    address: '1504 Pinecrest Terrace, Midtown',
    blood_group: 'B+',
    emergency_contact: 'Claire O’Connor (+1 555-812-9003)',
    plan_type: '1_YEAR',
    plan_fee: 420,
    join_date: '2026-03-01',
    expiry_date: '2027-03-01',
    assigned_trainer_id: 'TRN-201',
    status: 'Active',
    created_at: '2026-03-01T10:15:00Z',
  },
  {
    member_id: 'MEM-1004',
    full_name: 'Nadia Chen',
    email: 'nadia.chen@mail.com',
    phone: '+1 (555) 812-3004',
    address: '277 Crescent St, Floor 3, Downtown',
    blood_group: 'AB-',
    emergency_contact: 'Wei Chen (+1 555-812-9004)',
    plan_type: '6_MONTHS',
    plan_fee: 240,
    join_date: '2026-06-20',
    expiry_date: '2026-12-20',
    assigned_trainer_id: 'TRN-203',
    status: 'Expiring Soon',
    created_at: '2026-06-20T14:22:00Z',
  },
  {
    member_id: 'MEM-1005',
    full_name: 'Rohan Kapoor',
    email: 'rohan.k@mail.com',
    phone: '+1 (555) 812-3005',
    address: '891 Maplewood Lane, East Park',
    blood_group: 'O-',
    emergency_contact: 'Ananya Kapoor (+1 555-812-9005)',
    plan_type: '1_YEAR',
    plan_fee: 420,
    join_date: '2026-09-01',
    expiry_date: '2027-09-01',
    assigned_trainer_id: 'TRN-202',
    status: 'Active',
    created_at: '2026-09-01T07:50:00Z',
  },
  {
    member_id: 'MEM-1006',
    full_name: 'Zara Al-Mansoor',
    email: 'zara.m@mail.com',
    phone: '+1 (555) 812-3006',
    address: '630 Skyline Blvd, Apt 19A, Central',
    blood_group: 'A-',
    emergency_contact: 'Tariq Al-Mansoor (+1 555-812-9006)',
    plan_type: '6_MONTHS',
    plan_fee: 240,
    join_date: '2026-04-12',
    expiry_date: '2026-10-12',
    assigned_trainer_id: 'TRN-204',
    status: 'Expired',
    created_at: '2026-04-12T16:10:00Z',
  },
  {
    member_id: 'MEM-1007',
    full_name: 'Ethan Reynolds',
    email: 'ethan.r@mail.com',
    phone: '+1 (555) 812-3007',
    address: '124 Birchwood Ct, South Hills',
    blood_group: 'B-',
    emergency_contact: 'Grace Reynolds (+1 555-812-9007)',
    plan_type: '1_YEAR',
    plan_fee: 420,
    join_date: '2026-10-05',
    expiry_date: '2027-10-05',
    assigned_trainer_id: 'TRN-203',
    status: 'Active',
    created_at: '2026-10-05T11:30:00Z',
  },
  {
    member_id: 'MEM-1008',
    full_name: 'Maya Patel',
    email: 'maya.patel@mail.com',
    phone: '+1 (555) 812-3008',
    address: '305 Sterling Way, Unit 8, Riverfront',
    blood_group: 'AB+',
    emergency_contact: 'Kiran Patel (+1 555-812-9008)',
    plan_type: '6_MONTHS',
    plan_fee: 240,
    join_date: '2026-11-18',
    expiry_date: '2027-05-18',
    assigned_trainer_id: 'TRN-202',
    status: 'Active',
    created_at: '2026-11-18T17:05:00Z',
  },
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  {
    log_id: 'ATT-5001',
    member_id: 'MEM-1001',
    date: '2026-12-06',
    check_in_time: '06:18',
    check_out_time: '07:45',
    duration_minutes: 87,
    zone: 'Strength Floor',
    status: 'Completed',
  },
  {
    log_id: 'ATT-5002',
    member_id: 'MEM-1002',
    date: '2026-12-06',
    check_in_time: '07:10',
    check_out_time: '08:20',
    duration_minutes: 70,
    zone: 'Cardio Deck',
    status: 'Completed',
  },
  {
    log_id: 'ATT-5003',
    member_id: 'MEM-1005',
    date: '2026-12-06',
    check_in_time: '16:40',
    check_out_time: null,
    duration_minutes: null,
    zone: 'CrossFit Box',
    status: 'Inside',
  },
  {
    log_id: 'ATT-5004',
    member_id: 'MEM-1007',
    date: '2026-12-06',
    check_in_time: '17:05',
    check_out_time: null,
    duration_minutes: null,
    zone: 'Strength Floor',
    status: 'Inside',
  },
  {
    log_id: 'ATT-5005',
    member_id: 'MEM-1008',
    date: '2026-12-06',
    check_in_time: '17:22',
    check_out_time: null,
    duration_minutes: null,
    zone: 'Cardio Deck',
    status: 'Inside',
  },
  {
    log_id: 'ATT-5006',
    member_id: 'MEM-1003',
    date: '2026-12-05',
    check_in_time: '18:00',
    check_out_time: '19:35',
    duration_minutes: 95,
    zone: 'Strength Floor',
    status: 'Completed',
  },
  {
    log_id: 'ATT-5007',
    member_id: 'MEM-1001',
    date: '2026-12-05',
    check_in_time: '06:25',
    check_out_time: '07:50',
    duration_minutes: 85,
    zone: 'Strength Floor',
    status: 'Completed',
  },
  {
    log_id: 'ATT-5008',
    member_id: 'MEM-1004',
    date: '2026-12-05',
    check_in_time: '17:15',
    check_out_time: '18:10',
    duration_minutes: 55,
    zone: 'Recovery Zone',
    status: 'Completed',
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    payment_id: 'PAY-9001',
    member_id: 'MEM-1001',
    plan_type: '1_YEAR',
    amount: 420,
    payment_date: '2026-06-15',
    method: 'Card',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9002',
    member_id: 'MEM-1002',
    plan_type: '6_MONTHS',
    amount: 240,
    payment_date: '2026-08-10',
    method: 'UPI',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9003',
    member_id: 'MEM-1003',
    plan_type: '1_YEAR',
    amount: 420,
    payment_date: '2026-03-01',
    method: 'NetBanking',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9004',
    member_id: 'MEM-1004',
    plan_type: '6_MONTHS',
    amount: 240,
    payment_date: '2026-06-20',
    method: 'Card',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9005',
    member_id: 'MEM-1005',
    plan_type: '1_YEAR',
    amount: 420,
    payment_date: '2026-09-01',
    method: 'UPI',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9006',
    member_id: 'MEM-1006',
    plan_type: '6_MONTHS',
    amount: 240,
    payment_date: '2026-04-12',
    method: 'Cash',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9007',
    member_id: 'MEM-1007',
    plan_type: '1_YEAR',
    amount: 420,
    payment_date: '2026-10-05',
    method: 'Card',
    status: 'Paid',
  },
  {
    payment_id: 'PAY-9008',
    member_id: 'MEM-1008',
    plan_type: '6_MONTHS',
    amount: 240,
    payment_date: '2026-11-18',
    method: 'UPI',
    status: 'Paid',
  },
];

export const INITIAL_MEMBER_BOOKINGS: MemberBookingRecord[] = [];
export const INITIAL_TRAINER_BOOKINGS: TrainerBookingRecord[] = [];

export const INITIAL_TRIGGER_LOGS: TriggerLogRecord[] = [
  {
    audit_id: 'AUD-001',
    timestamp: '2026-12-06 17:22:04',
    trigger_name: 'trg_attendance_checkin_guard',
    event_type: 'BEFORE INSERT',
    table_name: 'attendance_logs',
    outcome: 'COMMITTED',
    detail: 'MEM-1008 (Maya Patel) verified Active (6_MONTHS). Floor count 3/45.',
  },
  {
    audit_id: 'AUD-002',
    timestamp: '2026-12-06 17:05:11',
    trigger_name: 'trg_attendance_checkin_guard',
    event_type: 'BEFORE INSERT',
    table_name: 'attendance_logs',
    outcome: 'COMMITTED',
    detail: 'MEM-1007 (Ethan Reynolds) checked into Strength Floor.',
  },
  {
    audit_id: 'AUD-003',
    timestamp: '2026-12-06 16:41:09',
    trigger_name: 'ast_prevent_expired_entry',
    event_type: 'ASSERTION CHECK',
    table_name: 'attendance_logs',
    outcome: 'ROLLED BACK',
    detail: 'SQLSTATE 45000: Blocked check-in for MEM-1006 (Zara Al-Mansoor) — Membership expired 2026-10-12.',
  },
  {
    audit_id: 'AUD-004',
    timestamp: '2026-12-06 08:20:32',
    trigger_name: 'trg_calc_session_duration',
    event_type: 'BEFORE UPDATE',
    table_name: 'attendance_logs',
    outcome: 'COMMITTED',
    detail: 'ATT-5002 closed at 08:20. Computed duration = 70 mins.',
  },
  {
    audit_id: 'AUD-005',
    timestamp: '2026-11-18 17:05:00',
    trigger_name: 'trg_auto_create_invoice',
    event_type: 'AFTER INSERT',
    table_name: 'payments',
    outcome: 'COMMITTED',
    detail: 'Generated PAY-9008 ($240) for MEM-1008 on 6_MONTHS plan.',
  },
];

export const MONTHLY_REVENUE_SERIES = [
  { month: 'Jul', revenue: 3120, sixMonth: 1440, oneYear: 1680 },
  { month: 'Aug', revenue: 3540, sixMonth: 1440, oneYear: 2100 },
  { month: 'Sep', revenue: 3300, sixMonth: 1200, oneYear: 2100 },
  { month: 'Oct', revenue: 4380, sixMonth: 1680, oneYear: 2700 },
  { month: 'Nov', revenue: 4020, sixMonth: 1440, oneYear: 2580 },
  { month: 'Dec', revenue: 4860, sixMonth: 1920, oneYear: 2940 },
];

export const MEMBERSHIP_GROWTH_SERIES = [
  { month: 'Jul', active: 34, checkins: 410 },
  { month: 'Aug', active: 39, checkins: 465 },
  { month: 'Sep', active: 42, checkins: 498 },
  { month: 'Oct', active: 47, checkins: 540 },
  { month: 'Nov', active: 51, checkins: 592 },
  { month: 'Dec', active: 58, checkins: 648 },
];

export const SQL_DEFINITIONS = {
  triggers: [
    {
      name: 'trg_calc_membership_expiry',
      timing: 'BEFORE INSERT ON members',
      purpose: 'Enforces strictly 6_MONTHS or 1_YEAR plans, calculates exact expiry_date, and assigns plan_fee.',
      sql: `CREATE TRIGGER trg_calc_membership_expiry
BEFORE INSERT ON members
FOR EACH ROW
BEGIN
  IF NEW.plan_type = '6_MONTHS' THEN
    SET NEW.expiry_date = DATE_ADD(NEW.join_date, INTERVAL 6 MONTH);
    SET NEW.plan_fee = 240.00;
  ELSEIF NEW.plan_type = '1_YEAR' THEN
    SET NEW.expiry_date = DATE_ADD(NEW.join_date, INTERVAL 1 YEAR);
    SET NEW.plan_fee = 420.00;
  ELSE
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Assertion Failed: Plan must be 6_MONTHS or 1_YEAR';
  END IF;
END;`,
    },
    {
      name: 'trg_attendance_checkin_guard',
      timing: 'BEFORE INSERT ON attendance_logs',
      purpose: 'Prevents expired members, duplicate open check-ins, and floor capacity breaches.',
      sql: `CREATE TRIGGER trg_attendance_checkin_guard
BEFORE INSERT ON attendance_logs
FOR EACH ROW
BEGIN
  DECLARE v_expiry DATE;
  DECLARE v_open INT;
  SELECT expiry_date INTO v_expiry FROM members WHERE member_id = NEW.member_id;
  IF v_expiry < CURRENT_DATE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership expired. Renewal required.';
  END IF;
  SELECT COUNT(*) INTO v_open FROM attendance_logs
    WHERE member_id = NEW.member_id AND check_out_time IS NULL;
  IF v_open > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Member is already checked in.';
  END IF;
END;`,
    },
    {
      name: 'trg_calc_session_duration',
      timing: 'BEFORE UPDATE ON attendance_logs',
      purpose: 'Automatically calculates duration_minutes whenever check_out_time is stamped.',
      sql: `CREATE TRIGGER trg_calc_session_duration
BEFORE UPDATE ON attendance_logs
FOR EACH ROW
BEGIN
  IF NEW.check_out_time IS NOT NULL AND OLD.check_out_time IS NULL THEN
    SET NEW.duration_minutes = TIMESTAMPDIFF(MINUTE, NEW.check_in_time, NEW.check_out_time);
    SET NEW.status = 'Completed';
  END IF;
END;`,
    },
    {
      name: 'trg_auto_create_invoice',
      timing: 'AFTER INSERT ON members',
      purpose: 'Generates an atomic billing row in payments whenever a new member joins.',
      sql: `CREATE TRIGGER trg_auto_create_invoice
AFTER INSERT ON members
FOR EACH ROW
BEGIN
  INSERT INTO payments (member_id, plan_type, amount, payment_date, status)
  VALUES (NEW.member_id, NEW.plan_type, NEW.plan_fee, NEW.join_date, 'Paid');
END;`,
    },
  ],
  assertions: [
    {
      name: 'ast_valid_plan_duration',
      table: 'members',
      rule: "CHECK (plan_type IN ('6_MONTHS', '1_YEAR'))",
      description: 'Guarantees members can only enroll in 6-Month or 1-Year plans.',
    },
    {
      name: 'ast_valid_blood_group',
      table: 'members, trainers',
      rule: "CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-'))",
      description: 'Validates medical blood group format on every profile.',
    },
    {
      name: 'ast_prevent_expired_entry',
      table: 'attendance_logs',
      rule: 'ASSERTION (NOT EXISTS (SELECT 1 FROM attendance_logs a JOIN members m ON a.member_id=m.member_id WHERE a.check_out_time IS NULL AND m.expiry_date < CURRENT_DATE))',
      description: 'Blocks gate check-in if membership has expired.',
    },
    {
      name: 'ast_gym_floor_capacity',
      table: 'attendance_logs',
      rule: 'ASSERTION ((SELECT COUNT(*) FROM attendance_logs WHERE check_out_time IS NULL) <= max_floor_capacity)',
      description: 'Prevents overcrowding beyond safe gym floor capacity.',
    },
    {
      name: 'ast_checkout_after_checkin',
      table: 'attendance_logs',
      rule: 'CHECK (check_out_time IS NULL OR check_out_time > check_in_time)',
      description: 'Ensures exit timestamp always follows entry timestamp.',
    },
    {
      name: 'ast_trainer_max_load',
      table: 'members, trainers',
      rule: 'ASSERTION (NOT EXISTS (SELECT 1 FROM trainers t WHERE (SELECT COUNT(*) FROM members m WHERE m.assigned_trainer_id = t.trainer_id) > t.max_capacity))',
      description: 'Caps member-to-trainer ratio for coaching quality.',
    },
  ],
  views: [
    {
      id: 'v_active_members_directory',
      name: 'v_active_members_directory',
      description: 'Joins members with assigned trainers and visit counts for front-desk lookup.',
      sql: `CREATE VIEW v_active_members_directory AS
SELECT m.member_id, m.full_name, m.blood_group, m.plan_type,
       m.expiry_date, t.full_name AS trainer_name,
       COUNT(a.log_id) AS total_visits
FROM members m
LEFT JOIN trainers t ON m.assigned_trainer_id = t.trainer_id
LEFT JOIN attendance_logs a ON m.member_id = a.member_id
GROUP BY m.member_id;`,
    },
    {
      id: 'v_live_gym_occupancy',
      name: 'v_live_gym_occupancy',
      description: 'Real-time view of all members currently checked into the gym (check_out_time IS NULL).',
      sql: `CREATE VIEW v_live_gym_occupancy AS
SELECT a.log_id, m.member_id, m.full_name, m.blood_group,
       m.emergency_contact, a.zone, a.check_in_time
FROM attendance_logs a
JOIN members m ON a.member_id = m.member_id
WHERE a.check_out_time IS NULL;`,
    },
    {
      id: 'v_member_attendance_summary',
      name: 'v_member_attendance_summary',
      description: 'Aggregates every check-in/out log per member with total hours trained.',
      sql: `CREATE VIEW v_member_attendance_summary AS
SELECT m.member_id, m.full_name, m.plan_type,
       COUNT(a.log_id) AS sessions_logged,
       COALESCE(SUM(a.duration_minutes), 0) AS total_minutes,
       MAX(a.date) AS last_visit_date
FROM members m
LEFT JOIN attendance_logs a ON m.member_id = a.member_id
GROUP BY m.member_id;`,
    },
    {
      id: 'v_emergency_blood_roster',
      name: 'v_emergency_blood_roster',
      description: 'Medical safety view exposing blood groups, addresses, and emergency contacts.',
      sql: `CREATE VIEW v_emergency_blood_roster AS
SELECT member_id, full_name, blood_group, phone,
       emergency_contact, address
FROM members
ORDER BY blood_group, full_name;`,
    },
    {
      id: 'v_trainer_workload',
      name: 'v_trainer_workload',
      description: 'Tracks trainer roster utilization against max_capacity assertion limits.',
      sql: `CREATE VIEW v_trainer_workload AS
SELECT t.trainer_id, t.full_name, t.specialty, t.shift_start,
       t.shift_end, COUNT(m.member_id) AS assigned_members,
       t.max_capacity
FROM trainers t
LEFT JOIN members m ON t.trainer_id = m.assigned_trainer_id
GROUP BY t.trainer_id;`,
    },
  ],
};
