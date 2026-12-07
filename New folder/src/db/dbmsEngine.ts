import {
  BLOOD_GROUPS,
  INITIAL_ATTENDANCE,
  INITIAL_MEMBER_BOOKINGS,
  INITIAL_MEMBERS,
  INITIAL_PAYMENTS,
  INITIAL_SETTINGS,
  INITIAL_TRAINER_BOOKINGS,
  INITIAL_TRAINERS,
  INITIAL_TRIGGER_LOGS,
  PLAN_CATALOG,
} from '../data/dbmsSeed';
import type {
  AttendanceRecord,
  BloodGroup,
  GymDatabase,
  MemberRecord,
  MemberStatus,
  PaymentRecord,
  PlanType,
  TrainerRecord,
  TriggerLogRecord,
} from '../types/gym';

const STORAGE_KEY = 'fitness_home_dbms_v2';

export function getTodayISO(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getCurrentHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function formatTimestampNow(): string {
  const now = new Date();
  const date = getTodayISO();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  return `${date} ${time}`;
}

export function addMonthsToISO(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1 + months, d);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function computeMemberStatus(expiryDate: string, referenceDate: string = getTodayISO()): MemberStatus {
  const exp = new Date(`${expiryDate}T00:00:00`);
  const ref = new Date(`${referenceDate}T00:00:00`);
  const diffDays = Math.ceil((exp.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Expired';
  if (diffDays <= 21) return 'Expiring Soon';
  return 'Active';
}

export function getDaysRemaining(expiryDate: string, referenceDate: string = getTodayISO()): number {
  const exp = new Date(`${expiryDate}T00:00:00`);
  const ref = new Date(`${referenceDate}T00:00:00`);
  return Math.ceil((exp.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatDuration(mins: number | null | undefined): string {
  if (mins == null) return 'In Session';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function refreshMemberStatuses(members: MemberRecord[]): MemberRecord[] {
  const today = getTodayISO();
  return members.map((m) => ({
    ...m,
    status: computeMemberStatus(m.expiry_date, today),
  }));
}

export function createSeedDB(): GymDatabase {
  return {
    settings: INITIAL_SETTINGS,
    trainers: INITIAL_TRAINERS,
    members: refreshMemberStatuses(INITIAL_MEMBERS),
    attendance: INITIAL_ATTENDANCE,
    payments: INITIAL_PAYMENTS,
    memberBookings: INITIAL_MEMBER_BOOKINGS,
    trainerBookings: INITIAL_TRAINER_BOOKINGS,
    triggerLogs: INITIAL_TRIGGER_LOGS,
  };
}

export function loadInitialDB(): GymDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GymDatabase>;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.trainers)) {
        return {
          settings: parsed.settings || INITIAL_SETTINGS,
          trainers: parsed.trainers,
          members: refreshMemberStatuses(parsed.members),
          attendance: Array.isArray(parsed.attendance) ? parsed.attendance : INITIAL_ATTENDANCE,
          payments: Array.isArray(parsed.payments) ? parsed.payments : INITIAL_PAYMENTS,
          memberBookings: Array.isArray(parsed.memberBookings) ? parsed.memberBookings : [],
          trainerBookings: Array.isArray(parsed.trainerBookings) ? parsed.trainerBookings : [],
          triggerLogs: Array.isArray(parsed.triggerLogs) ? parsed.triggerLogs : INITIAL_TRIGGER_LOGS,
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedDB();
}

export function saveDB(db: GymDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export function resetDB(): GymDatabase {
  const fresh = createSeedDB();
  saveDB(fresh);
  return fresh;
}

export function makeAudit(
  trigger_name: string,
  event_type: string,
  table_name: string,
  outcome: 'COMMITTED' | 'ROLLED BACK',
  detail: string
): TriggerLogRecord {
  return {
    audit_id: `AUD-${Math.floor(100 + Math.random() * 900)}-${Date.now().toString().slice(-3)}`,
    timestamp: formatTimestampNow(),
    trigger_name,
    event_type,
    table_name,
    outcome,
    detail,
  };
}

export interface InsertMemberPayload {
  full_name: string;
  email: string;
  phone: string;
  address: string;
  blood_group: string;
  emergency_contact?: string;
  plan_type: string;
  join_date?: string;
  assigned_trainer_id?: string | null;
  payment_method?: string;
}

export function dbInsertMember(
  db: GymDatabase,
  payload: InsertMemberPayload
): { ok: true; member: MemberRecord; payment: PaymentRecord; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const logs: TriggerLogRecord[] = [];

  if (!Object.prototype.hasOwnProperty.call(PLAN_CATALOG, payload.plan_type)) {
    const err = `SQLSTATE 45000 [ast_valid_plan_duration]: Invalid plan "${payload.plan_type}". Gym policy strictly allows 6_MONTHS or 1_YEAR memberships.`;
    logs.push(makeAudit('ast_valid_plan_duration', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
    return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
  }

  if (!BLOOD_GROUPS.includes(payload.blood_group as BloodGroup)) {
    const err = `SQLSTATE 23514 [ast_valid_blood_group]: Invalid blood group "${payload.blood_group}".`;
    logs.push(makeAudit('ast_valid_blood_group', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
    return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
  }

  if (!payload.address || payload.address.trim().length < 6) {
    const err = 'SQLSTATE 23514 [ast_valid_address_required]: Member address must be at least 6 characters.';
    logs.push(makeAudit('ast_valid_address_required', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
    return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
  }

  if (payload.assigned_trainer_id) {
    const trainer = db.trainers.find((t) => t.trainer_id === payload.assigned_trainer_id);
    if (trainer) {
      const currentLoad = db.members.filter((m) => m.assigned_trainer_id === trainer.trainer_id).length;
      if (currentLoad >= trainer.max_capacity) {
        const err = `SQLSTATE 45000 [ast_trainer_max_load]: Trainer ${trainer.full_name} is at max capacity (${currentLoad}/${trainer.max_capacity}).`;
        logs.push(makeAudit('ast_trainer_max_load', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
        return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
      }
    }
  }

  const plan = PLAN_CATALOG[payload.plan_type as PlanType];
  const joinDate = payload.join_date || getTodayISO();
  const expiryDate = addMonthsToISO(joinDate, plan.months);
  const nextNum =
    db.members.reduce((max, m) => Math.max(max, Number(m.member_id.split('-')[1]) || 1000), 1000) + 1;
  const member_id = `MEM-${nextNum}`;
  const status = computeMemberStatus(expiryDate, getTodayISO());

  const newMember: MemberRecord = {
    member_id,
    full_name: payload.full_name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    address: payload.address.trim(),
    blood_group: payload.blood_group as BloodGroup,
    emergency_contact: payload.emergency_contact?.trim() || 'On File',
    plan_type: plan.code,
    plan_fee: plan.fee,
    join_date: joinDate,
    expiry_date: expiryDate,
    assigned_trainer_id: payload.assigned_trainer_id || null,
    status,
    created_at: new Date().toISOString(),
  };

  logs.push(
    makeAudit(
      'trg_calc_membership_expiry',
      'BEFORE INSERT',
      'members',
      'COMMITTED',
      `${member_id} (${newMember.full_name}) enrolled on ${plan.shortLabel}. Expiry set to ${expiryDate}, Fee $${plan.fee}.`
    )
  );

  const payNum =
    db.payments.reduce((max, p) => Math.max(max, Number(p.payment_id.split('-')[1]) || 9000), 9000) + 1;
  const newPayment: PaymentRecord = {
    payment_id: `PAY-${payNum}`,
    member_id,
    plan_type: plan.code,
    amount: plan.fee,
    payment_date: joinDate,
    method: payload.payment_method || 'Card',
    status: 'Paid',
  };

  logs.push(
    makeAudit(
      'trg_auto_create_invoice',
      'AFTER INSERT',
      'payments',
      'COMMITTED',
      `Auto-generated invoice ${newPayment.payment_id} ($${plan.fee}) via ${newPayment.method} for ${member_id}.`
    )
  );

  const nextDb: GymDatabase = {
    ...db,
    members: [newMember, ...db.members],
    payments: [newPayment, ...db.payments],
    triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60),
  };

  return { ok: true, member: newMember, payment: newPayment, db: nextDb };
}

export function dbUpdateMember(
  db: GymDatabase,
  memberId: string,
  updates: {
    renewPlanType?: PlanType;
    plan_type?: string;
    blood_group?: string;
    payment_method?: string;
  }
): { ok: true; member: MemberRecord; payment?: PaymentRecord; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const target = db.members.find((m) => m.member_id === memberId);
  if (!target) return { ok: false, error: 'Member not found', db };

  const logs: TriggerLogRecord[] = [];
  if (updates.plan_type && !Object.prototype.hasOwnProperty.call(PLAN_CATALOG, updates.plan_type)) {
    const err = 'SQLSTATE 45000 [ast_valid_plan_duration]: Plan must be 6_MONTHS or 1_YEAR.';
    logs.push(makeAudit('ast_valid_plan_duration', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
    return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
  }

  if (updates.blood_group && !BLOOD_GROUPS.includes(updates.blood_group as BloodGroup)) {
    const err = 'SQLSTATE 23514 [ast_valid_blood_group]: Invalid blood group.';
    logs.push(makeAudit('ast_valid_blood_group', 'ASSERTION CHECK', 'members', 'ROLLED BACK', err));
    return { ok: false, error: err, db: { ...db, triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60) } };
  }

  let nextMember: MemberRecord = { ...target };
  let nextPayments = db.payments;
  let renewalPayment: PaymentRecord | undefined;

  if (updates.renewPlanType) {
    const plan = PLAN_CATALOG[updates.renewPlanType];
    const today = getTodayISO();
    const baseDate = target.status === 'Expired' || target.expiry_date < today ? today : target.expiry_date;
    const newExpiry = addMonthsToISO(baseDate, plan.months);
    nextMember = {
      ...nextMember,
      plan_type: plan.code,
      plan_fee: plan.fee,
      expiry_date: newExpiry,
      status: computeMemberStatus(newExpiry, today),
    };

    const payNum =
      db.payments.reduce((max, p) => Math.max(max, Number(p.payment_id.split('-')[1]) || 9000), 9000) + 1;
    renewalPayment = {
      payment_id: `PAY-${payNum}`,
      member_id: target.member_id,
      plan_type: plan.code,
      amount: plan.fee,
      payment_date: today,
      method: updates.payment_method || 'Card',
      status: 'Paid',
    };
    nextPayments = [renewalPayment, ...db.payments];
    logs.push(
      makeAudit(
        'trg_calc_membership_expiry',
        'BEFORE UPDATE',
        'members',
        'COMMITTED',
        `Renewed ${target.member_id} on ${plan.shortLabel}. New expiry ${newExpiry}; generated ${renewalPayment.payment_id}.`
      )
    );
  } else {
    logs.push(
      makeAudit(
        'trg_audit_member_update',
        'AFTER UPDATE',
        'members',
        'COMMITTED',
        `Updated profile attributes for ${target.member_id} (${nextMember.full_name}).`
      )
    );
  }

  const nextDb: GymDatabase = {
    ...db,
    members: db.members.map((m) => (m.member_id === memberId ? nextMember : m)),
    payments: nextPayments,
    triggerLogs: [...logs, ...db.triggerLogs].slice(0, 60),
  };

  return { ok: true, member: nextMember, payment: renewalPayment, db: nextDb };
}

export function dbDeleteMember(
  db: GymDatabase,
  memberId: string
): { ok: true; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const target = db.members.find((m) => m.member_id === memberId);
  if (!target) return { ok: false, error: 'Member not found', db };

  const log = makeAudit(
    'trg_cascade_member_archive',
    'AFTER DELETE',
    'members',
    'COMMITTED',
    `Admin removed ${memberId} (${target.full_name}, ${target.status}) and archived linked attendance logs.`
  );

  return {
    ok: true,
    db: {
      ...db,
      members: db.members.filter((m) => m.member_id !== memberId),
      attendance: db.attendance.filter((a) => a.member_id !== memberId),
      triggerLogs: [log, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export function dbRemoveExpiredMembers(
  db: GymDatabase
): { ok: true; removedIds: string[]; db: GymDatabase } {
  const expired = db.members.filter((m) => m.status === 'Expired');
  const expiredIds = expired.map((m) => m.member_id);
  if (expiredIds.length === 0) {
    return { ok: true, removedIds: [], db };
  }
  const expiredSet = new Set(expiredIds);
  const log = makeAudit(
    'trg_admin_purge_expired',
    'AFTER DELETE',
    'members',
    'COMMITTED',
    `Admin removed ${expiredIds.length} expired member(s): ${expiredIds.join(', ')}.`
  );
  return {
    ok: true,
    removedIds: expiredIds,
    db: {
      ...db,
      members: db.members.filter((m) => !expiredSet.has(m.member_id)),
      attendance: db.attendance.filter((a) => !expiredSet.has(a.member_id)),
      triggerLogs: [log, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export function dbCheckInMember(
  db: GymDatabase,
  { member_id, zone, check_in_time, date }: { member_id: string; zone?: string; check_in_time?: string; date?: string }
): { ok: true; log: AttendanceRecord; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const member = db.members.find((m) => m.member_id === member_id);
  if (!member) {
    const err = `SQLSTATE 23503 [fk_attendance_member]: Member ID "${member_id}" does not exist.`;
    return {
      ok: false,
      error: err,
      db: {
        ...db,
        triggerLogs: [makeAudit('fk_attendance_member', 'ASSERTION CHECK', 'attendance_logs', 'ROLLED BACK', err), ...db.triggerLogs].slice(0, 60),
      },
    };
  }

  if (member.status === 'Expired') {
    const err = `SQLSTATE 45000 [ast_prevent_expired_entry]: Check-in blocked for ${member.member_id} (${member.full_name}). Membership expired on ${member.expiry_date}.`;
    return {
      ok: false,
      error: err,
      db: {
        ...db,
        triggerLogs: [makeAudit('ast_prevent_expired_entry', 'ASSERTION CHECK', 'attendance_logs', 'ROLLED BACK', err), ...db.triggerLogs].slice(0, 60),
      },
    };
  }

  const alreadyInside = db.attendance.find((a) => a.member_id === member_id && a.check_out_time === null);
  if (alreadyInside) {
    const err = `SQLSTATE 45000 [ast_no_double_checkin]: ${member.full_name} is already checked in (${alreadyInside.log_id} at ${alreadyInside.check_in_time}). Check out first.`;
    return {
      ok: false,
      error: err,
      db: {
        ...db,
        triggerLogs: [makeAudit('trg_attendance_checkin_guard', 'BEFORE INSERT', 'attendance_logs', 'ROLLED BACK', err), ...db.triggerLogs].slice(0, 60),
      },
    };
  }

  const currentlyInsideCount = db.attendance.filter((a) => a.check_out_time === null).length;
  if (currentlyInsideCount >= db.settings.maxFloorCapacity) {
    const err = `SQLSTATE 45000 [ast_gym_floor_capacity]: Gym floor capacity reached (${currentlyInsideCount}/${db.settings.maxFloorCapacity}). Entry queued.`;
    return {
      ok: false,
      error: err,
      db: {
        ...db,
        triggerLogs: [makeAudit('ast_gym_floor_capacity', 'ASSERTION CHECK', 'attendance_logs', 'ROLLED BACK', err), ...db.triggerLogs].slice(0, 60),
      },
    };
  }

  const nextLogNum =
    db.attendance.reduce((max, a) => Math.max(max, Number(a.log_id.split('-')[1]) || 5000), 5000) + 1;

  const newLog: AttendanceRecord = {
    log_id: `ATT-${nextLogNum}`,
    member_id,
    date: date || getTodayISO(),
    check_in_time: check_in_time || getCurrentHHMM(),
    check_out_time: null,
    duration_minutes: null,
    zone: zone || 'Strength Floor',
    status: 'Inside',
  };

  const audit = makeAudit(
    'trg_attendance_checkin_guard',
    'BEFORE INSERT',
    'attendance_logs',
    'COMMITTED',
    `${newLog.log_id}: ${member.member_id} (${member.full_name}) checked in at ${newLog.check_in_time} (${newLog.zone}). Occupancy ${currentlyInsideCount + 1}/${db.settings.maxFloorCapacity}.`
  );

  return {
    ok: true,
    log: newLog,
    db: {
      ...db,
      attendance: [newLog, ...db.attendance],
      triggerLogs: [audit, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export function dbCheckOutLog(
  db: GymDatabase,
  logId: string,
  customExitTime?: string
): { ok: true; log: AttendanceRecord; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const entry = db.attendance.find((a) => a.log_id === logId);
  if (!entry || entry.check_out_time !== null) {
    return { ok: false, error: 'Open attendance record not found.', db };
  }

  const exitTime = customExitTime || getCurrentHHMM();
  const inMins = parseHHMMToMinutes(entry.check_in_time);
  let outMins = parseHHMMToMinutes(exitTime);

  if (outMins <= inMins) {
    if (customExitTime) {
      const err = `SQLSTATE 23514 [ast_checkout_after_checkin]: Check-out (${exitTime}) must be after Check-in (${entry.check_in_time}).`;
      return {
        ok: false,
        error: err,
        db: {
          ...db,
          triggerLogs: [makeAudit('ast_checkout_after_checkin', 'ASSERTION CHECK', 'attendance_logs', 'ROLLED BACK', err), ...db.triggerLogs].slice(0, 60),
        },
      };
    }
    const today = getTodayISO();
    if (entry.date < today) {
      outMins = outMins + 24 * 60;
    } else {
      outMins = inMins + 1;
    }
  }

  const duration_minutes = outMins - inMins;
  const computedExit = `${String(Math.floor(outMins / 60) % 24).padStart(2, '0')}:${String(outMins % 60).padStart(2, '0')}`;

  const updated: AttendanceRecord = {
    ...entry,
    check_out_time: computedExit,
    duration_minutes,
    status: 'Completed',
  };

  const member = db.members.find((m) => m.member_id === entry.member_id);
  const audit = makeAudit(
    'trg_calc_session_duration',
    'BEFORE UPDATE',
    'attendance_logs',
    'COMMITTED',
    `${logId} (${member?.full_name || entry.member_id}) checked out at ${computedExit}. Trigger computed ${duration_minutes} mins.`
  );

  return {
    ok: true,
    log: updated,
    db: {
      ...db,
      attendance: db.attendance.map((a) => (a.log_id === logId ? updated : a)),
      triggerLogs: [audit, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export interface InsertTrainerPayload {
  full_name: string;
  specialty: string;
  phone: string;
  email: string;
  blood_group: string;
  shift_start?: string;
  shift_end?: string;
  max_capacity?: number | string;
  monthly_salary?: number | string;
  status?: 'On Duty' | 'Off Shift';
}

export function dbInsertTrainer(
  db: GymDatabase,
  payload: InsertTrainerPayload
): { ok: true; trainer: TrainerRecord; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  if (!BLOOD_GROUPS.includes(payload.blood_group as BloodGroup)) {
    return { ok: false, error: 'Invalid blood group.', db };
  }
  const nextNum =
    db.trainers.reduce((max, t) => Math.max(max, Number(t.trainer_id.split('-')[1]) || 200), 200) + 1;
  const newTrainer: TrainerRecord = {
    trainer_id: `TRN-${nextNum}`,
    full_name: payload.full_name.trim(),
    specialty: payload.specialty.trim(),
    phone: payload.phone.trim(),
    email: payload.email.trim(),
    blood_group: payload.blood_group as BloodGroup,
    shift_start: payload.shift_start || '06:00',
    shift_end: payload.shift_end || '14:00',
    max_capacity: Number(payload.max_capacity) || 6,
    monthly_salary: Number(payload.monthly_salary) || 4000,
    status: payload.status || 'On Duty',
  };
  const audit = makeAudit(
    'trg_register_trainer',
    'AFTER INSERT',
    'trainers',
    'COMMITTED',
    `Admin added trainer ${newTrainer.trainer_id} (${newTrainer.full_name}) — Max load ${newTrainer.max_capacity}.`
  );
  return {
    ok: true,
    trainer: newTrainer,
    db: {
      ...db,
      trainers: [newTrainer, ...db.trainers],
      triggerLogs: [audit, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export function dbDeleteTrainer(
  db: GymDatabase,
  trainerId: string
): { ok: true; unassignedCount: number; db: GymDatabase } | { ok: false; error: string; db: GymDatabase } {
  const target = db.trainers.find((t) => t.trainer_id === trainerId);
  if (!target) return { ok: false, error: 'Trainer not found.', db };

  const unassignedCount = db.members.filter((m) => m.assigned_trainer_id === trainerId).length;
  const audit = makeAudit(
    'trg_cascade_trainer_departure',
    'AFTER DELETE',
    'trainers',
    'COMMITTED',
    `Admin removed trainer ${trainerId} (${target.full_name}). Unassigned ${unassignedCount} linked member(s) via ON DELETE SET NULL.`
  );

  return {
    ok: true,
    unassignedCount,
    db: {
      ...db,
      trainers: db.trainers.filter((t) => t.trainer_id !== trainerId),
      members: db.members.map((m) =>
        m.assigned_trainer_id === trainerId ? { ...m, assigned_trainer_id: null } : m
      ),
      triggerLogs: [audit, ...db.triggerLogs].slice(0, 60),
    },
  };
}

export function computeSqlViews(db: GymDatabase) {
  const trainerMap = Object.fromEntries(db.trainers.map((t) => [t.trainer_id, t]));
  const memberMap = Object.fromEntries(db.members.map((m) => [m.member_id, m]));

  const v_active_members_directory = db.members.map((m) => {
    const visits = db.attendance.filter((a) => a.member_id === m.member_id).length;
    return {
      member_id: m.member_id,
      full_name: m.full_name,
      blood_group: m.blood_group,
      plan_type: m.plan_type === '1_YEAR' ? '1 Year' : '6 Months',
      expiry_date: m.expiry_date,
      trainer_name: (m.assigned_trainer_id && trainerMap[m.assigned_trainer_id]?.full_name) || 'Unassigned',
      total_visits: visits,
      status: m.status,
    };
  });

  const v_live_gym_occupancy = db.attendance
    .filter((a) => a.check_out_time === null)
    .map((a) => {
      const m = memberMap[a.member_id];
      return {
        log_id: a.log_id,
        member_id: a.member_id,
        full_name: m?.full_name || 'Unknown',
        blood_group: m?.blood_group || '-',
        emergency_contact: m?.emergency_contact || '-',
        zone: a.zone,
        check_in_time: a.check_in_time,
      };
    });

  const v_member_attendance_summary = db.members.map((m) => {
    const logs = db.attendance.filter((a) => a.member_id === m.member_id);
    const totalMinutes = logs.reduce((acc, a) => acc + (a.duration_minutes || 0), 0);
    const lastVisit = logs[0] ? `${logs[0].date} (${logs[0].check_in_time})` : 'No visits yet';
    return {
      member_id: m.member_id,
      full_name: m.full_name,
      plan_type: m.plan_type === '1_YEAR' ? '1 Year' : '6 Months',
      sessions_logged: logs.length,
      total_time: formatDuration(totalMinutes),
      last_visit_date: lastVisit,
    };
  });

  const v_emergency_blood_roster = [...db.members]
    .sort((a, b) => a.blood_group.localeCompare(b.blood_group))
    .map((m) => ({
      member_id: m.member_id,
      full_name: m.full_name,
      blood_group: m.blood_group,
      phone: m.phone,
      emergency_contact: m.emergency_contact,
      address: m.address,
    }));

  const v_trainer_workload = db.trainers.map((t) => {
    const assigned = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
    return {
      trainer_id: t.trainer_id,
      full_name: t.full_name,
      specialty: t.specialty,
      shift: `${t.shift_start} – ${t.shift_end}`,
      assigned_members: `${assigned} / ${t.max_capacity}`,
      utilization: `${Math.round((assigned / t.max_capacity) * 100)}%`,
      status: t.status,
    };
  });

  return {
    v_active_members_directory,
    v_live_gym_occupancy,
    v_member_attendance_summary,
    v_emergency_blood_roster,
    v_trainer_workload,
  };
}
