import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  CreditCard,
  Database,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { LoginView } from './components/LoginView';
import {
  dbCheckInMember,
  dbCheckOutLog,
  dbDeleteMember,
  dbDeleteTrainer,
  dbInsertMember,
  dbInsertTrainer,
  dbRemoveExpiredMembers,
  dbUpdateMember,
  type InsertMemberPayload,
  type InsertTrainerPayload,
  loadInitialDB,
  makeAudit,
  resetDB,
  saveDB,
} from './db/dbmsEngine';
import {
  checkInInSupabase,
  checkOutInSupabase,
  createMemberBookingInSupabase,
  createTrainerBookingInSupabase,
  deleteExpiredMembersInSupabase,
  deleteMemberInSupabase,
  deleteTrainerInSupabase,
  fetchSupabaseSnapshot,
  insertMemberInSupabase,
  insertTrainerInSupabase,
  renewMemberInSupabase,
  seedInitialDataToSupabase,
  type SupabaseSyncStatus,
  toggleTrainerStatusInSupabase,
  updateBookingStatusInSupabase,
} from './lib/gymSupabaseApi';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { DbmsEnginePage } from './pages/DbmsEnginePage';
import { MemberPortalPage } from './pages/MemberPortalPage';
import { MembersPage } from './pages/MembersPage';
import { PlansBillingPage } from './pages/PlansBillingPage';
import { SettingsPage } from './pages/SettingsPage';
import { TrainerAccessPage } from './pages/TrainerAccessPage';
import { TrainersPage } from './pages/TrainersPage';
import type {
  GymDatabase,
  GymSettings,
  MemberBookingRecord,
  PlanType,
  TrainerBookingRecord,
  UserSession,
} from './types/gym';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error';
}

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members Directory', icon: Users },
  { id: 'attendance', label: 'Attendance & Gate', icon: Clock },
  { id: 'trainers', label: 'Trainers & Shifts', icon: Dumbbell },
  { id: 'plans', label: 'Plans & Billing', icon: CreditCard },
  { id: 'dbms', label: 'DBMS Engine', icon: Database },
  { id: 'settings', label: 'Profile & Config', icon: Settings },
];

const TRAINER_NAV = [
  { id: 'trainer_access', label: 'Members Data Table', icon: Users },
  { id: 'attendance', label: 'Floor Check-In / Out', icon: Clock },
];

const MEMBER_NAV = [
  { id: 'member_portal', label: 'My Profile & Timings', icon: User },
  { id: 'plans', label: '6M & 1Y Plans', icon: CreditCard },
];

export default function App() {
  const [db, setDb] = useState<GymDatabase>(() => loadInitialDB());
  const [session, setSession] = useState<UserSession | null>(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseSyncStatus>({
    connected: false,
    schemaMissing: false,
    lastSyncedAt: null,
    error: null,
  });

  useEffect(() => {
    saveDB(db);
  }, [db]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [{ id, message, type }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const syncFromSupabase = useCallback(
    async (silent = false) => {
      const snap = await fetchSupabaseSnapshot();
      setSupabaseStatus(snap.status);
      if (snap.status.connected) {
        setDb((prev) => ({
          ...prev,
          trainers: snap.trainers.length > 0 ? snap.trainers : prev.trainers,
          members: snap.members.length > 0 ? snap.members : prev.members,
          attendance: snap.attendance.length > 0 ? snap.attendance : prev.attendance,
          payments: snap.payments.length > 0 ? snap.payments : prev.payments,
          memberBookings: snap.memberBookings,
          trainerBookings: snap.trainerBookings,
        }));
        if (!silent) notify('Synced live records from Supabase backend.');
      } else if (!silent) {
        notify(
          snap.status.schemaMissing
            ? 'Supabase tables not found yet — run supabase/schema.sql in Supabase SQL Editor.'
            : snap.status.error || 'Unable to sync from Supabase.',
          'error'
        );
      }
    },
    [notify]
  );

  useEffect(() => {
    void syncFromSupabase(true);
  }, [syncFromSupabase]);

  const handleSeedSupabase = async () => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can push seed data to Supabase.', 'error');
      return;
    }
    const res = await seedInitialDataToSupabase({
      trainers: db.trainers,
      members: db.members,
      attendance: db.attendance,
      payments: db.payments,
    });
    if (!res.ok) {
      notify(`Supabase seed failed: ${res.error}`, 'error');
      return;
    }
    await syncFromSupabase(true);
    notify('Club roster, trainers, attendance, and billing seeded to Supabase.');
  };

  const handleLogin = (nextSession: UserSession) => {
    setSession(nextSession);
    if (nextSession.role === 'trainer') {
      setActivePage('trainer_access');
    } else if (nextSession.role === 'member') {
      setActivePage('member_portal');
    } else {
      setActivePage('dashboard');
    }
    notify(`Signed in as ${nextSession.name} (${nextSession.role.toUpperCase()}).`);
  };

  const handleLogout = () => {
    setSession(null);
    setSidebarOpen(false);
  };

  const handleNavigate = (pageId: string) => {
    setActivePage(pageId);
    setSidebarOpen(false);
  };

  // Public Booking Handlers (Anyone can submit -> saved to Supabase member_bookings / trainer_bookings)
  const handleSubmitMemberBooking = async (
    payload: Omit<MemberBookingRecord, 'id' | 'status' | 'created_at'>
  ) => {
    const res = await createMemberBookingInSupabase(payload);
    if (res.ok && res.record) {
      setDb((prev) => ({
        ...prev,
        memberBookings: [res.record!, ...prev.memberBookings],
        triggerLogs: [
          makeAudit(
            'trg_supabase_member_booking',
            'AFTER INSERT',
            'member_bookings',
            'COMMITTED',
            `Saved member booking for ${payload.full_name} (${payload.plan_type}) to Supabase.`
          ),
          ...prev.triggerLogs,
        ].slice(0, 60),
      }));
      notify(`Member booking saved to Supabase for ${payload.full_name}.`);
      return {
        ok: true,
        syncedToSupabase: true,
        message: 'Your membership booking has been saved to Supabase! An administrator will review and activate your pass shortly.',
      };
    }

    // Fallback local queue if tables haven't been created in Supabase yet
    const localRecord: MemberBookingRecord = {
      ...payload,
      id: `LOCAL-MB-${Date.now()}`,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      memberBookings: [localRecord, ...prev.memberBookings],
    }));
    const note = res.schemaMissing
      ? 'Booking queued locally (run supabase/schema.sql in Supabase SQL Editor to enable live table writes).'
      : `Booking saved locally (${res.error || 'offline'}).`;
    notify(note, 'error');
    return {
      ok: true,
      syncedToSupabase: false,
      message: note,
    };
  };

  const handleSubmitTrainerBooking = async (
    payload: Omit<TrainerBookingRecord, 'id' | 'status' | 'created_at'>
  ) => {
    const res = await createTrainerBookingInSupabase(payload);
    if (res.ok && res.record) {
      setDb((prev) => ({
        ...prev,
        trainerBookings: [res.record!, ...prev.trainerBookings],
        triggerLogs: [
          makeAudit(
            'trg_supabase_trainer_booking',
            'AFTER INSERT',
            'trainer_bookings',
            'COMMITTED',
            `Saved trainer application for ${payload.full_name} (${payload.specialty}) to Supabase.`
          ),
          ...prev.triggerLogs,
        ].slice(0, 60),
      }));
      notify(`Trainer application saved to Supabase for ${payload.full_name}.`);
      return {
        ok: true,
        syncedToSupabase: true,
        message: 'Your trainer application has been saved to Supabase! An administrator will review your profile shortly.',
      };
    }

    const localRecord: TrainerBookingRecord = {
      ...payload,
      id: `LOCAL-TB-${Date.now()}`,
      status: 'Pending',
      created_at: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      trainerBookings: [localRecord, ...prev.trainerBookings],
    }));
    const note = res.schemaMissing
      ? 'Application queued locally (run supabase/schema.sql in Supabase SQL Editor to enable live table writes).'
      : `Application saved locally (${res.error || 'offline'}).`;
    notify(note, 'error');
    return {
      ok: true,
      syncedToSupabase: false,
      message: note,
    };
  };

  // Admin-Only Member Operations
  const handleAddMember = async (payload: InsertMemberPayload) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can add members.', 'error');
      return false;
    }
    const res = dbInsertMember(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return false;
    }
    const sbRes = await insertMemberInSupabase(res.member, res.payment);
    if (!sbRes.ok) {
      notify(`Saved locally, but Supabase sync reported: ${sbRes.error}`, 'error');
      return true;
    }
    setSupabaseStatus({ connected: true, schemaMissing: false, lastSyncedAt: new Date().toLocaleTimeString(), error: null });
    notify(`COMMITTED: ${res.member.member_id} (${res.member.full_name}) enrolled & invoiced $${res.payment.amount}.`);
    return true;
  };

  const handleRenewMember = async (memberId: string, planType: PlanType) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can renew memberships.', 'error');
      return;
    }
    const res = dbUpdateMember(db, memberId, { renewPlanType: planType });
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    const sbRes = await renewMemberInSupabase(res.member, res.payment);
    if (!sbRes.ok) {
      notify(`Renewed locally; Supabase reported: ${sbRes.error}`, 'error');
      return;
    }
    setSupabaseStatus({ connected: true, schemaMissing: false, lastSyncedAt: new Date().toLocaleTimeString(), error: null });
    notify(`RENEWED: ${memberId} extended to ${res.member.expiry_date}.`);
  };

  const handleDeleteMember = async (memberId: string) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can remove members.', 'error');
      return;
    }
    const res = dbDeleteMember(db, memberId);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    const sbRes = await deleteMemberInSupabase(memberId);
    if (!sbRes.ok) {
      notify(`Removed locally; Supabase reported: ${sbRes.error}`, 'error');
      return;
    }
    notify(`Removed member ${memberId}.`);
  };

  const handleRemoveExpiredMembers = async () => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can remove expired members.', 'error');
      return;
    }
    const res = dbRemoveExpiredMembers(db);
    if (res.removedIds.length === 0) {
      notify('No expired members found.');
      return;
    }
    setDb(res.db);
    const sbRes = await deleteExpiredMembersInSupabase(res.removedIds);
    if (!sbRes.ok) {
      notify(`Removed locally; Supabase reported: ${sbRes.error}`, 'error');
      return;
    }
    notify(`Removed ${res.removedIds.length} expired member(s) from the directory.`);
  };

  const handleApproveMemberBooking = async (booking: MemberBookingRecord) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can approve member bookings.', 'error');
      return;
    }
    const res = dbInsertMember(db, {
      full_name: booking.full_name,
      email: booking.email,
      phone: booking.phone,
      address: booking.address,
      blood_group: booking.blood_group,
      emergency_contact: booking.emergency_contact,
      plan_type: booking.plan_type,
      join_date: booking.preferred_start_date,
      assigned_trainer_id: booking.preferred_trainer_id,
      payment_method: 'Card',
    });
    if (!res.ok) {
      setDb(res.db);
      notify(res.error, 'error');
      return;
    }
    const nextDb: GymDatabase = {
      ...res.db,
      memberBookings: res.db.memberBookings.map((b) =>
        b.id === booking.id ? { ...b, status: 'Approved' } : b
      ),
    };
    setDb(nextDb);
    const sbMember = await insertMemberInSupabase(res.member, res.payment);
    const sbBooking = await updateBookingStatusInSupabase('member_bookings', booking.id, 'Approved');
    if (!sbMember.ok || !sbBooking.ok) {
      notify(`Approved locally; Supabase reported: ${sbMember.error || sbBooking.error}`, 'error');
      return;
    }
    notify(`Approved booking and enrolled ${res.member.full_name} (${res.member.member_id}).`);
  };

  const handleRejectMemberBooking = async (bookingId: string) => {
    if (session?.role !== 'admin') return;
    setDb((prev) => ({
      ...prev,
      memberBookings: prev.memberBookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'Rejected' } : b
      ),
    }));
    await updateBookingStatusInSupabase('member_bookings', bookingId, 'Rejected');
    notify('Member booking request rejected.');
  };

  // Admin-Only Trainer Operations
  const handleAddTrainer = async (payload: InsertTrainerPayload) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can add trainers.', 'error');
      return false;
    }
    const res = dbInsertTrainer(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return false;
    }
    const sbRes = await insertTrainerInSupabase(res.trainer);
    if (!sbRes.ok) {
      notify(`Added locally; Supabase reported: ${sbRes.error}`, 'error');
      return true;
    }
    setSupabaseStatus({ connected: true, schemaMissing: false, lastSyncedAt: new Date().toLocaleTimeString(), error: null });
    notify(`REGISTERED: ${res.trainer.trainer_id} (${res.trainer.full_name}).`);
    return true;
  };

  const handleDeleteTrainer = async (trainerId: string) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can remove trainers.', 'error');
      return;
    }
    const res = dbDeleteTrainer(db, trainerId);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setDb(res.db);
    const sbRes = await deleteTrainerInSupabase(trainerId);
    if (!sbRes.ok) {
      notify(`Removed locally; Supabase reported: ${sbRes.error}`, 'error');
      return;
    }
    notify(
      `Removed trainer ${trainerId}. ${
        res.unassignedCount > 0 ? `${res.unassignedCount} member(s) unassigned.` : ''
      }`
    );
  };

  const handleApproveTrainerBooking = async (booking: TrainerBookingRecord) => {
    if (session?.role !== 'admin') {
      notify('Only Administrator can approve trainer applications.', 'error');
      return;
    }
    const res = dbInsertTrainer(db, {
      full_name: booking.full_name,
      specialty: booking.specialty,
      phone: booking.phone,
      email: booking.email,
      blood_group: booking.blood_group,
      shift_start: booking.shift_start,
      shift_end: booking.shift_end,
      max_capacity: booking.max_capacity,
    });
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    const nextDb: GymDatabase = {
      ...res.db,
      trainerBookings: res.db.trainerBookings.map((b) =>
        b.id === booking.id ? { ...b, status: 'Approved' } : b
      ),
    };
    setDb(nextDb);
    const sbTrainer = await insertTrainerInSupabase(res.trainer);
    const sbBooking = await updateBookingStatusInSupabase('trainer_bookings', booking.id, 'Approved');
    if (!sbTrainer.ok || !sbBooking.ok) {
      notify(`Approved locally; Supabase reported: ${sbTrainer.error || sbBooking.error}`, 'error');
      return;
    }
    notify(`Approved trainer ${res.trainer.full_name} (${res.trainer.trainer_id}).`);
  };

  const handleRejectTrainerBooking = async (bookingId: string) => {
    if (session?.role !== 'admin') return;
    setDb((prev) => ({
      ...prev,
      trainerBookings: prev.trainerBookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'Rejected' } : b
      ),
    }));
    await updateBookingStatusInSupabase('trainer_bookings', bookingId, 'Rejected');
    notify('Trainer application rejected.');
  };

  const handleToggleTrainerStatus = async (trainerId: string) => {
    if (session?.role !== 'admin') return;
    const current = db.trainers.find((t) => t.trainer_id === trainerId);
    if (!current) return;
    const nextStatus = current.status === 'On Duty' ? 'Off Shift' : 'On Duty';
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.trainer_id === trainerId ? { ...t, status: nextStatus } : t
      ),
    }));
    await toggleTrainerStatusInSupabase(trainerId, nextStatus);
    notify(`Updated shift status for ${trainerId} to ${nextStatus}.`);
  };

  // Gate Check-In / Check-Out
  const handleCheckIn = async (payload: { member_id: string; zone: string; check_in_time?: string; date?: string }) => {
    const res = dbCheckInMember(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    await checkInInSupabase(res.log);
    notify(`CHECKED IN: ${res.log.member_id} at ${res.log.check_in_time} (${res.log.zone}).`);
  };

  const handleCheckOut = async (logId: string, customExitTime?: string) => {
    const res = dbCheckOutLog(db, logId, customExitTime);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    await checkOutInSupabase(res.log);
    notify(`CHECKED OUT: ${res.log.log_id} closed (${res.log.duration_minutes} mins recorded).`);
  };

  const handleRunViolationTest = (
    scenario: 'INVALID_PLAN' | 'EXPIRED_CHECKIN' | 'DOUBLE_CHECKIN' | 'INVALID_CHECKOUT'
  ) => {
    if (scenario === 'INVALID_PLAN') {
      const res = dbInsertMember(db, {
        full_name: 'Test Violation',
        email: 'test@mail.com',
        phone: '+1 555-000-0000',
        address: '100 Test Street, Metro',
        blood_group: 'O+',
        plan_type: '3_MONTHS',
      });
      setDb(res.db);
      if (!res.ok) notify(res.error, 'error');
    } else if (scenario === 'EXPIRED_CHECKIN') {
      const expiredMember = db.members.find((m) => m.status === 'Expired') || { member_id: 'MEM-1006' };
      const res = dbCheckInMember(db, { member_id: expiredMember.member_id, zone: 'Strength Floor' });
      setDb(res.db);
      if (!res.ok) notify(res.error, 'error');
    } else if (scenario === 'DOUBLE_CHECKIN') {
      const openLog = db.attendance.find((a) => a.check_out_time === null);
      if (!openLog) {
        notify('Check in a member first to test duplicate check-in assertion.', 'error');
        return;
      }
      const res = dbCheckInMember(db, { member_id: openLog.member_id, zone: 'Cardio Deck' });
      setDb(res.db);
      if (!res.ok) notify(res.error, 'error');
    } else if (scenario === 'INVALID_CHECKOUT') {
      const openLog = db.attendance.find((a) => a.check_out_time === null);
      if (!openLog) {
        notify('Need an active Inside log to test exit-before-entry assertion.', 'error');
        return;
      }
      const res = dbCheckOutLog(db, openLog.log_id, '00:01');
      setDb(res.db);
      if (!res.ok) notify(res.error, 'error');
    }
  };

  const handleSaveSettings = (nextSettings: GymSettings) => {
    setDb((prev) => ({ ...prev, settings: nextSettings }));
    notify('Gym & assertion configuration saved.');
  };

  const handleResetDb = () => {
    const fresh = resetDB();
    setDb(fresh);
    notify('Local database restored to initial sample records.');
  };

  if (!session) {
    return (
      <>
        {toasts.length > 0 && (
          <div className="toast-stack" role="status" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : ''}`}>
                <div style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>{t.message}</div>
                <button
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <LoginView
          db={db}
          supabaseConnected={supabaseStatus.connected}
          onLogin={handleLogin}
          onSubmitMemberBooking={handleSubmitMemberBooking}
          onSubmitTrainerBooking={handleSubmitTrainerBooking}
        />
      </>
    );
  }

  const isAdmin = session.role === 'admin';
  const insideCount = db.attendance.filter((a) => a.check_out_time === null).length;
  const pendingBookingsCount =
    db.memberBookings.filter((b) => b.status === 'Pending').length +
    db.trainerBookings.filter((b) => b.status === 'Pending').length;
  const navItems =
    session.role === 'trainer' ? TRAINER_NAV : session.role === 'member' ? MEMBER_NAV : ADMIN_NAV;
  const activeNavObj = navItems.find((n) => n.id === activePage) || navItems[0];

  const mobileQuickNav =
    session.role === 'admin'
      ? [
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'members', label: 'Members', icon: Users },
          { id: 'attendance', label: 'Gate', icon: Clock },
          { id: 'trainers', label: 'Trainers', icon: Dumbbell },
          { id: 'dbms', label: 'DBMS', icon: Database },
        ]
      : navItems;

  return (
    <div className="app-shell">
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : ''}`}>
              <div style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>{t.message}</div>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-lockup">
            <div className="brand-icon">
              <Dumbbell size={19} />
            </div>
            <div>
              <div className="brand-title">
                FITNESS <span>HOME</span>
              </div>
              <div className="brand-sub">Training &amp; Club Portal</div>
            </div>
          </div>
          <button
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">
            {session.role === 'admin'
              ? 'Administration'
              : session.role === 'trainer'
                ? 'Trainer Axis'
                : 'Member Portal'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const badgeVal =
              item.id === 'members'
                ? db.members.length
                : item.id === 'attendance'
                  ? insideCount
                  : item.id === 'trainers'
                    ? db.trainers.length
                    : item.id === 'dashboard' && pendingBookingsCount > 0
                      ? pendingBookingsCount
                      : null;
            return (
              <button
                key={item.id}
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {badgeVal !== null && <span className="nav-badge">{badgeVal}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-promo" style={{ padding: 0 }}>
          <img
            src="/images/hero-gym.jpg"
            alt="Fitness Home Training Floor"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.35,
            }}
          />
          <div style={{ position: 'relative', zIndex: 2, padding: 14 }}>
            <div className="promo-tag">{session.role.toUpperCase()} SESSION</div>
            <div className="promo-title">
              FITNESS <span>HOME</span>
            </div>
            <div className="promo-meta">
              {session.name} · Floor: {insideCount}/{db.settings.maxFloorCapacity}
            </div>
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: 10 }}
              onClick={handleLogout}
            >
              <LogOut size={13} />
              Switch Role / Sign Out
            </button>
          </div>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-kicker">
                {db.settings.gymName} · {session.role.toUpperCase()}
              </span>
              <span className="topbar-title">
                {activeNavObj.label.toUpperCase()} <span>CONSOLE</span>
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="dbms-status-pill">
              <ShieldCheck size={14} color="#22c55e" />
              <span>
                Signed in: <strong>{session.name}</strong>
              </span>
            </div>
            {isAdmin && (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleNavigate('attendance')}
                >
                  <Activity size={14} color="var(--accent-red)" />
                  Gate ({insideCount})
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleNavigate('settings')}
                  title="Open Profile & Config (Supabase Sync)"
                >
                  <Settings size={14} />
                  Config
                </button>
              </>
            )}
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </header>

        <main className="main-content">
          {session.role === 'member' && activePage === 'member_portal' && (
            <MemberPortalPage
              db={db}
              memberId={session.id}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
            />
          )}

          {session.role === 'trainer' && activePage === 'trainer_access' && (
            <TrainerAccessPage
              db={db}
              trainerId={session.id}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
            />
          )}

          {isAdmin && activePage === 'dashboard' && (
            <DashboardPage
              db={db}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onNavigate={handleNavigate}
            />
          )}

          {isAdmin && activePage === 'members' && (
            <MembersPage
              db={db}
              isAdmin={isAdmin}
              onAddMember={handleAddMember}
              onRenewMember={handleRenewMember}
              onDeleteMember={handleDeleteMember}
              onRemoveExpiredMembers={handleRemoveExpiredMembers}
              onApproveMemberBooking={handleApproveMemberBooking}
              onRejectMemberBooking={handleRejectMemberBooking}
            />
          )}

          {(isAdmin || session.role === 'trainer') && activePage === 'attendance' && (
            <AttendancePage db={db} onCheckIn={handleCheckIn} onCheckOut={handleCheckOut} />
          )}

          {isAdmin && activePage === 'trainers' && (
            <TrainersPage
              db={db}
              isAdmin={isAdmin}
              onAddTrainer={handleAddTrainer}
              onDeleteTrainer={handleDeleteTrainer}
              onToggleTrainerStatus={handleToggleTrainerStatus}
              onApproveTrainerBooking={handleApproveTrainerBooking}
              onRejectTrainerBooking={handleRejectTrainerBooking}
            />
          )}

          {(isAdmin || session.role === 'member') && activePage === 'plans' && (
            <PlansBillingPage
              db={db}
              isAdmin={isAdmin}
              onRenewMember={handleRenewMember}
              onDeleteMember={handleDeleteMember}
            />
          )}

          {isAdmin && activePage === 'dbms' && (
            <DbmsEnginePage db={db} onRunViolationTest={handleRunViolationTest} />
          )}

          {isAdmin && activePage === 'settings' && (
            <SettingsPage
              db={db}
              adminToken={session.adminToken}
              supabaseStatus={supabaseStatus}
              onSaveSettings={handleSaveSettings}
              onResetDb={handleResetDb}
              onSyncSupabase={() => syncFromSupabase(false)}
              onSeedSupabase={handleSeedSupabase}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <nav
        className="mobile-bottom-nav"
        style={{ gridTemplateColumns: `repeat(${mobileQuickNav.length}, 1fr)` }}
        aria-label="Mobile quick navigation"
      >
        {mobileQuickNav.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`mobile-nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigate(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
