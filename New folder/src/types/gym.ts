export type PlanType = '6_MONTHS' | '1_YEAR';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type MemberStatus = 'Active' | 'Expiring Soon' | 'Expired';
export type TrainerStatus = 'On Duty' | 'Off Shift';
export type BookingStatus = 'Pending' | 'Approved' | 'Rejected';
export type UserRole = 'member' | 'trainer' | 'admin';

export interface GymSettings {
  gymName: string;
  branchCode: string;
  adminName: string;
  adminRole: string;
  adminEmail: string;
  phone: string;
  address: string;
  maxFloorCapacity: number;
  strictTriggersEnabled: boolean;
}

export interface TrainerRecord {
  trainer_id: string;
  full_name: string;
  specialty: string;
  phone: string;
  email: string;
  blood_group: BloodGroup;
  shift_start: string;
  shift_end: string;
  max_capacity: number;
  monthly_salary: number;
  status: TrainerStatus;
}

export interface MemberRecord {
  member_id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  blood_group: BloodGroup;
  emergency_contact: string;
  plan_type: PlanType;
  plan_fee: number;
  join_date: string;
  expiry_date: string;
  assigned_trainer_id: string | null;
  status: MemberStatus;
  created_at: string;
}

export interface AttendanceRecord {
  log_id: string;
  member_id: string;
  date: string;
  check_in_time: string;
  check_out_time: string | null;
  duration_minutes: number | null;
  zone: string;
  status: 'Inside' | 'Completed';
}

export interface PaymentRecord {
  payment_id: string;
  member_id: string;
  plan_type: PlanType;
  amount: number;
  payment_date: string;
  method: string;
  status: string;
}

export interface MemberBookingRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  blood_group: BloodGroup;
  emergency_contact: string;
  plan_type: PlanType;
  preferred_trainer_id: string | null;
  preferred_start_date: string;
  notes: string;
  status: BookingStatus;
  created_at: string;
}

export interface TrainerBookingRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  specialty: string;
  blood_group: BloodGroup;
  shift_start: string;
  shift_end: string;
  max_capacity: number;
  experience_notes: string;
  status: BookingStatus;
  created_at: string;
}

export interface TriggerLogRecord {
  audit_id: string;
  timestamp: string;
  trigger_name: string;
  event_type: string;
  table_name: string;
  outcome: 'COMMITTED' | 'ROLLED BACK';
  detail: string;
}

export interface GymDatabase {
  settings: GymSettings;
  trainers: TrainerRecord[];
  members: MemberRecord[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  memberBookings: MemberBookingRecord[];
  trainerBookings: TrainerBookingRecord[];
  triggerLogs: TriggerLogRecord[];
}

export interface UserSession {
  role: UserRole;
  id: string;
  name: string;
  email: string;
  adminToken?: string;
}
