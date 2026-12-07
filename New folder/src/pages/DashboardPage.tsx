import { type FormEvent, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  Clock,
  CreditCard,
  Database,
  LogIn,
  UserCheck,
  Users,
} from 'lucide-react';
import { MembershipGrowthChart, RevenueBarChart } from '../components/Charts';
import { GYM_ZONES, MEMBERSHIP_GROWTH_SERIES, MONTHLY_REVENUE_SERIES } from '../data/dbmsSeed';
import type { GymDatabase } from '../types/gym';

interface DashboardPageProps {
  db: GymDatabase;
  onCheckIn: (payload: { member_id: string; zone: string }) => void;
  onCheckOut: (logId: string) => void;
  onNavigate: (pageId: string) => void;
}

export function DashboardPage({ db, onCheckIn, onCheckOut, onNavigate }: DashboardPageProps) {
  const [directoryTab, setDirectoryTab] = useState<'members' | 'trainers'>('members');
  const activeMembers = db.members.filter((m) => m.status === 'Active');
  const defaultMemberId = activeMembers[0]?.member_id || db.members[0]?.member_id || '';
  const [selectedQuickMemberId, setSelectedQuickMemberId] = useState(defaultMemberId);
  const [quickZone, setQuickZone] = useState(GYM_ZONES[0]);

  const quickMemberId = db.members.some((m) => m.member_id === selectedQuickMemberId)
    ? selectedQuickMemberId
    : defaultMemberId;

  const activeCount = activeMembers.length;
  const expiringCount = db.members.filter((m) => m.status === 'Expiring Soon').length;
  const expiredCount = db.members.filter((m) => m.status === 'Expired').length;
  const sixMonthCount = db.members.filter((m) => m.plan_type === '6_MONTHS').length;
  const oneYearCount = db.members.filter((m) => m.plan_type === '1_YEAR').length;
  const totalRevenue = db.payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const insideLogs = db.attendance.filter((a) => a.check_out_time === null);
  const onDutyTrainers = db.trainers.filter((t) => t.status === 'On Duty').length;
  const pendingMemberBookings = db.memberBookings.filter((b) => b.status === 'Pending').length;
  const pendingTrainerBookings = db.trainerBookings.filter((b) => b.status === 'Pending').length;
  const memberMap = Object.fromEntries(db.members.map((m) => [m.member_id, m]));
  const trainerMap = Object.fromEntries(db.trainers.map((t) => [t.trainer_id, t]));

  const handleQuickIn = (e: FormEvent) => {
    e.preventDefault();
    if (!quickMemberId) return;
    onCheckIn({ member_id: quickMemberId, zone: quickZone });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            DASHBOARD <span>OVERVIEW</span>
          </h1>
          <p className="page-subtitle">
            Real-time gym telemetry backed by Supabase persistence, SQL Triggers, Assertions, and Live Views.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => onNavigate('dbms')}>
            <Database size={16} />
            Inspect DBMS Engine
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('members')}>
            <Users size={16} />
            Manage Members
          </button>
        </div>
      </div>

      {/* Pending Bookings Alert Strip for Admin */}
      {(pendingMemberBookings > 0 || pendingTrainerBookings > 0) && (
        <div
          className="card"
          style={{
            marginBottom: 20,
            borderColor: 'rgba(245, 158, 11, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CalendarCheck size={18} color="var(--accent-amber)" />
            <span style={{ fontSize: '0.88rem' }}>
              <strong>Pending Supabase Bookings:</strong> {pendingMemberBookings} member request(s) ·{' '}
              {pendingTrainerBookings} trainer application(s) awaiting Admin approval.
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {pendingMemberBookings > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('members')}>
                Review Member Bookings ({pendingMemberBookings})
              </button>
            )}
            {pendingTrainerBookings > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('trainers')}>
                Review Trainer Apps ({pendingTrainerBookings})
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Members</div>
            <div className="kpi-value">{db.members.length}</div>
            <div className="kpi-meta positive">
              {sixMonthCount} on 6-Month · {oneYearCount} on 1-Year
            </div>
          </div>
          <div className="kpi-icon-box">
            <Users size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Collected Plan Revenue</div>
            <div className="kpi-value">${totalRevenue.toLocaleString()}</div>
            <div className="kpi-meta positive">{db.payments.length} recorded invoices</div>
          </div>
          <div className="kpi-icon-box">
            <CreditCard size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Currently Inside Gym</div>
            <div className="kpi-value">
              {insideLogs.length}{' '}
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                / {db.settings.maxFloorCapacity}
              </span>
            </div>
            <div className="kpi-meta">Capacity assertion active</div>
          </div>
          <div className="kpi-icon-box">
            <Activity size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Subscriptions</div>
            <div className="kpi-value">{activeCount}</div>
            <div className="kpi-meta positive">Valid 6M &amp; 1Y passes</div>
          </div>
          <div className="kpi-icon-box">
            <UserCheck size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Expiring / Expired</div>
            <div className="kpi-value">
              {expiringCount}{' '}
              <span style={{ fontSize: '1rem', color: 'var(--accent-red)' }}>/ {expiredCount}</span>
            </div>
            <div className="kpi-meta warning">Blocked from check-in once expired</div>
          </div>
          <div className="kpi-icon-box">
            <AlertTriangle size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Trainers On Duty</div>
            <div className="kpi-value">
              {onDutyTrainers}{' '}
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                / {db.trainers.length}
              </span>
            </div>
            <div className="kpi-meta">{db.triggerLogs.length} trigger events logged</div>
          </div>
          <div className="kpi-icon-box">
            <Database size={18} />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Monthly Revenue (6M vs 1Y Plans)</h2>
            <span className="badge badge-red">Ledger</span>
          </div>
          <RevenueBarChart data={MONTHLY_REVENUE_SERIES} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Membership Growth &amp; Check-In Velocity</h2>
            <span className="badge badge-green">6-Month Trend</span>
          </div>
          <MembershipGrowthChart data={MEMBERSHIP_GROWTH_SERIES} />
        </div>
      </div>

      {/* Quick Gate Check-In + Live Floor Occupancy */}
      <div className="grid-aside">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <LogIn size={17} color="var(--accent-red)" />
              Quick Gate Check-In
            </h2>
            <span className="badge badge-slate font-mono">trg_attendance_checkin_guard</span>
          </div>
          <form onSubmit={handleQuickIn} className="quick-checkin-form">
            <select
              className="form-select"
              value={quickMemberId}
              onChange={(e) => setSelectedQuickMemberId(e.target.value)}
              aria-label="Select member to check in"
            >
              {db.members.map((m) => (
                <option key={m.member_id} value={m.member_id}>
                  {m.member_id} — {m.full_name} ({m.status})
                </option>
              ))}
            </select>
            <select
              className="form-select"
              value={quickZone}
              onChange={(e) => setQuickZone(e.target.value)}
              aria-label="Select workout zone"
            >
              {GYM_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary" disabled={db.members.length === 0}>
              Check In
            </button>
          </form>

          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Try checking in an <strong>Expired</strong> member to see{' '}
            <code className="font-mono">ast_prevent_expired_entry</code> roll back the transaction automatically.
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={17} color="var(--accent-green)" />
              Live Floor Occupancy ({insideLogs.length})
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('attendance')}>
              Open Gate
            </button>
          </div>

          {insideLogs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', padding: '12px 0' }}>
              No members currently on the gym floor.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {insideLogs.slice(0, 4).map((log) => {
                const m = memberMap[log.member_id];
                return (
                  <div
                    key={log.log_id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                        {m?.full_name || log.member_id}
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        In: {log.check_in_time} · {log.zone}
                      </div>
                    </div>
                    <button className="btn btn-success btn-sm" onClick={() => onCheckOut(log.log_id)}>
                      Check Out
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Directory Preview */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div className="filter-pills">
            <button
              className={`pill-btn ${directoryTab === 'members' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('members')}
            >
              Members Roster ({db.members.length})
            </button>
            <button
              className={`pill-btn ${directoryTab === 'trainers' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('trainers')}
            >
              Trainers Roster ({db.trainers.length})
            </button>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate(directoryTab === 'members' ? 'members' : 'trainers')}
          >
            View Full Directory
          </button>
        </div>

        <div className="table-wrap" style={{ border: 'none' }}>
          {directoryTab === 'members' ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member ID</th>
                  <th>Name</th>
                  <th>Blood Group</th>
                  <th>Plan</th>
                  <th>Expiry</th>
                  <th>Trainer</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {db.members.slice(0, 6).map((m) => {
                  const statusBadge =
                    m.status === 'Active'
                      ? 'badge-green'
                      : m.status === 'Expiring Soon'
                        ? 'badge-amber'
                        : 'badge-red';
                  return (
                    <tr key={m.member_id}>
                      <td className="font-mono">{m.member_id}</td>
                      <td style={{ fontWeight: 600 }}>{m.full_name}</td>
                      <td>
                        <span className="badge badge-red">{m.blood_group}</span>
                      </td>
                      <td>{m.plan_type === '1_YEAR' ? '1 Year' : '6 Months'}</td>
                      <td className="font-mono">{m.expiry_date}</td>
                      <td>{(m.assigned_trainer_id && trainerMap[m.assigned_trainer_id]?.full_name) || 'Unassigned'}</td>
                      <td>
                        <span className={`badge ${statusBadge}`}>{m.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trainer ID</th>
                  <th>Name</th>
                  <th>Specialty</th>
                  <th>Blood</th>
                  <th>Shift</th>
                  <th>Assigned</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {db.trainers.map((t) => {
                  const count = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
                  return (
                    <tr key={t.trainer_id}>
                      <td className="font-mono">{t.trainer_id}</td>
                      <td style={{ fontWeight: 600 }}>{t.full_name}</td>
                      <td>{t.specialty}</td>
                      <td>
                        <span className="badge badge-red">{t.blood_group}</span>
                      </td>
                      <td className="font-mono">
                        {t.shift_start} – {t.shift_end}
                      </td>
                      <td className="font-mono">
                        {count} / {t.max_capacity}
                      </td>
                      <td>
                        <span className={`badge ${t.status === 'On Duty' ? 'badge-green' : 'badge-amber'}`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
