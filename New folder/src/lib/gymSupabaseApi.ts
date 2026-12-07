import { refreshMemberStatuses } from '../db/dbmsEngine';
import type {
  AttendanceRecord,
  BookingStatus,
  MemberBookingRecord,
  MemberRecord,
  PaymentRecord,
  TrainerBookingRecord,
  TrainerRecord,
  TrainerStatus,
} from '../types/gym';
import { supabase } from './supabase';

export interface SupabaseSyncStatus {
  connected: boolean;
  schemaMissing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

export interface SupabaseSnapshot {
  status: SupabaseSyncStatus;
  trainers: TrainerRecord[];
  members: MemberRecord[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
  memberBookings: MemberBookingRecord[];
  trainerBookings: TrainerBookingRecord[];
}

function isSchemaMissingError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    Boolean(err.message?.includes('Could not find the table')) ||
    Boolean(err.message?.includes('does not exist'))
  );
}

export async function fetchSupabaseSnapshot(): Promise<SupabaseSnapshot> {
  try {
    const [
      trainersRes,
      membersRes,
      attendanceRes,
      paymentsRes,
      memberBookingsRes,
      trainerBookingsRes,
    ] = await Promise.all([
      supabase.from('trainers').select('*').order('created_at', { ascending: false }),
      supabase.from('members').select('*').order('created_at', { ascending: false }),
      supabase.from('attendance_logs').select('*').order('created_at', { ascending: false }),
      supabase.from('payments').select('*').order('created_at', { ascending: false }),
      supabase.from('member_bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('trainer_bookings').select('*').order('created_at', { ascending: false }),
    ]);

    const firstError =
      trainersRes.error ||
      membersRes.error ||
      attendanceRes.error ||
      paymentsRes.error ||
      memberBookingsRes.error ||
      trainerBookingsRes.error;

    if (firstError) {
      return {
        status: {
          connected: false,
          schemaMissing: isSchemaMissingError(firstError),
          lastSyncedAt: null,
          error: firstError.message,
        },
        trainers: [],
        members: [],
        attendance: [],
        payments: [],
        memberBookings: [],
        trainerBookings: [],
      };
    }

    return {
      status: {
        connected: true,
        schemaMissing: false,
        lastSyncedAt: new Date().toLocaleTimeString(),
        error: null,
      },
      trainers: (trainersRes.data || []) as TrainerRecord[],
      members: refreshMemberStatuses((membersRes.data || []) as MemberRecord[]),
      attendance: (attendanceRes.data || []) as AttendanceRecord[],
      payments: (paymentsRes.data || []) as PaymentRecord[],
      memberBookings: (memberBookingsRes.data || []) as MemberBookingRecord[],
      trainerBookings: (trainerBookingsRes.data || []) as TrainerBookingRecord[],
    };
  } catch (err) {
    return {
      status: {
        connected: false,
        schemaMissing: false,
        lastSyncedAt: null,
        error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
      },
      trainers: [],
      members: [],
      attendance: [],
      payments: [],
      memberBookings: [],
      trainerBookings: [],
    };
  }
}

export async function createMemberBookingInSupabase(
  booking: Omit<MemberBookingRecord, 'id' | 'status' | 'created_at'>
): Promise<{ ok: boolean; record?: MemberBookingRecord; error?: string; schemaMissing?: boolean }> {
  const { data, error } = await supabase
    .from('member_bookings')
    .insert({
      full_name: booking.full_name,
      email: booking.email,
      phone: booking.phone,
      address: booking.address,
      blood_group: booking.blood_group,
      emergency_contact: booking.emergency_contact || 'On File',
      plan_type: booking.plan_type,
      preferred_trainer_id: booking.preferred_trainer_id || null,
      preferred_start_date: booking.preferred_start_date,
      notes: booking.notes || '',
      status: 'Pending',
    })
    .select()
    .single();

  if (error) {
    return {
      ok: false,
      error: error.message,
      schemaMissing: isSchemaMissingError(error),
    };
  }
  return { ok: true, record: data as MemberBookingRecord };
}

export async function createTrainerBookingInSupabase(
  booking: Omit<TrainerBookingRecord, 'id' | 'status' | 'created_at'>
): Promise<{ ok: boolean; record?: TrainerBookingRecord; error?: string; schemaMissing?: boolean }> {
  const { data, error } = await supabase
    .from('trainer_bookings')
    .insert({
      full_name: booking.full_name,
      email: booking.email,
      phone: booking.phone,
      specialty: booking.specialty,
      blood_group: booking.blood_group,
      shift_start: booking.shift_start,
      shift_end: booking.shift_end,
      max_capacity: booking.max_capacity,
      experience_notes: booking.experience_notes || '',
      status: 'Pending',
    })
    .select()
    .single();

  if (error) {
    return {
      ok: false,
      error: error.message,
      schemaMissing: isSchemaMissingError(error),
    };
  }
  return { ok: true, record: data as TrainerBookingRecord };
}

export async function updateBookingStatusInSupabase(
  table: 'member_bookings' | 'trainer_bookings',
  id: string,
  status: BookingStatus
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from(table).update({ status }).eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function insertMemberInSupabase(
  member: MemberRecord,
  payment: PaymentRecord
): Promise<{ ok: boolean; error?: string }> {
  const { error: mErr } = await supabase.from('members').insert({
    member_id: member.member_id,
    full_name: member.full_name,
    email: member.email,
    phone: member.phone,
    address: member.address,
    blood_group: member.blood_group,
    emergency_contact: member.emergency_contact,
    plan_type: member.plan_type,
    plan_fee: member.plan_fee,
    join_date: member.join_date,
    expiry_date: member.expiry_date,
    assigned_trainer_id: member.assigned_trainer_id || null,
    status: member.status,
  });
  if (mErr) return { ok: false, error: mErr.message };

  const { error: pErr } = await supabase.from('payments').insert({
    payment_id: payment.payment_id,
    member_id: payment.member_id,
    plan_type: payment.plan_type,
    amount: payment.amount,
    payment_date: payment.payment_date,
    method: payment.method,
    status: payment.status,
  });
  if (pErr) return { ok: false, error: pErr.message };
  return { ok: true };
}

export async function renewMemberInSupabase(
  member: MemberRecord,
  payment?: PaymentRecord
): Promise<{ ok: boolean; error?: string }> {
  const { error: mErr } = await supabase
    .from('members')
    .update({
      plan_type: member.plan_type,
      plan_fee: member.plan_fee,
      expiry_date: member.expiry_date,
      status: member.status,
    })
    .eq('member_id', member.member_id);
  if (mErr) return { ok: false, error: mErr.message };

  if (payment) {
    const { error: pErr } = await supabase.from('payments').insert({
      payment_id: payment.payment_id,
      member_id: payment.member_id,
      plan_type: payment.plan_type,
      amount: payment.amount,
      payment_date: payment.payment_date,
      method: payment.method,
      status: payment.status,
    });
    if (pErr) return { ok: false, error: pErr.message };
  }
  return { ok: true };
}

export async function deleteMemberInSupabase(memberId: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('members').delete().eq('member_id', memberId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteExpiredMembersInSupabase(
  memberIds: string[]
): Promise<{ ok: boolean; error?: string }> {
  if (memberIds.length === 0) return { ok: true };
  const { error } = await supabase.from('members').delete().in('member_id', memberIds);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function insertTrainerInSupabase(
  trainer: TrainerRecord
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('trainers').insert({
    trainer_id: trainer.trainer_id,
    full_name: trainer.full_name,
    specialty: trainer.specialty,
    phone: trainer.phone,
    email: trainer.email,
    blood_group: trainer.blood_group,
    shift_start: trainer.shift_start,
    shift_end: trainer.shift_end,
    max_capacity: trainer.max_capacity,
    monthly_salary: trainer.monthly_salary,
    status: trainer.status,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteTrainerInSupabase(trainerId: string): Promise<{ ok: boolean; error?: string }> {
  const { error: unassignErr } = await supabase
    .from('members')
    .update({ assigned_trainer_id: null })
    .eq('assigned_trainer_id', trainerId);
  if (unassignErr) return { ok: false, error: unassignErr.message };

  const { error } = await supabase.from('trainers').delete().eq('trainer_id', trainerId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function toggleTrainerStatusInSupabase(
  trainerId: string,
  status: TrainerStatus
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('trainers').update({ status }).eq('trainer_id', trainerId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function checkInInSupabase(log: AttendanceRecord): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('attendance_logs').insert({
    log_id: log.log_id,
    member_id: log.member_id,
    date: log.date,
    check_in_time: log.check_in_time,
    check_out_time: log.check_out_time,
    duration_minutes: log.duration_minutes,
    zone: log.zone,
    status: log.status,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function checkOutInSupabase(log: AttendanceRecord): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('attendance_logs')
    .update({
      check_out_time: log.check_out_time,
      duration_minutes: log.duration_minutes,
      status: log.status,
    })
    .eq('log_id', log.log_id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function seedInitialDataToSupabase(payload: {
  trainers: TrainerRecord[];
  members: MemberRecord[];
  attendance: AttendanceRecord[];
  payments: PaymentRecord[];
}): Promise<{ ok: boolean; error?: string }> {
  const tRes = await supabase.from('trainers').upsert(payload.trainers, { onConflict: 'trainer_id' });
  if (tRes.error) return { ok: false, error: tRes.error.message };

  const mRes = await supabase.from('members').upsert(payload.members, { onConflict: 'member_id' });
  if (mRes.error) return { ok: false, error: mRes.error.message };

  const aRes = await supabase.from('attendance_logs').upsert(payload.attendance, { onConflict: 'log_id' });
  if (aRes.error) return { ok: false, error: aRes.error.message };

  const pRes = await supabase.from('payments').upsert(payload.payments, { onConflict: 'payment_id' });
  if (pRes.error) return { ok: false, error: pRes.error.message };

  return { ok: true };
}
