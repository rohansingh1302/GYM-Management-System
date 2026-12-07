import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  CreditCard,
  Database,
  LogIn,
  LogOut,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { MembershipGrowthChart, RevenueBarChart } from '../components/Charts';
import { GYM_ZONES, MEMBERSHIP_GROWTH_SERIES, MONTHLY_REVENUE_SERIES } from '../data/dbmsSeed';

export function DashboardPage({ db, onCheckIn, onCheckOut, onNavigate }) {
  const [directoryTab, setDirectoryTab] = useState('members');
  const [quickMemberId, setQuickMemberId] = useState(
    db.members.find((m) => m.status === 'Active')?.member_id || db.members[0]?.member_id || ''
  );
  const [quickZone, setQuickZone] = useState(GYM_ZONES[0]);

  const activeCount = db.members.filter((m) => m.status === 'Active').length;
  const expiringCount = db.members.filter((m) => m.status === 'Expiring Soon').length;
  const expiredCount = db.members.filter((m) => m.status === 'Expired').length;
  const sixMonthCount = db.members.filter((m) => m.plan_type === '6_MONTHS').length;
  const oneYearCount = db.members.filter((m) => m.plan_type === '1_YEAR').length;

  const totalRevenue = db.payments.reduce((sum, p) => sum + p.amount, 0);
  const insideLogs = db.attendance.filter((a) => a.check_out_time === null);
  const onDutyTrainers = db.trainers.filter((t) => t.status === 'On Duty').length;

  const memberMap = Object.fromEntries(db.members.map((m) => [m.member_id, m]));

  const handleQuickIn = (e) => {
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
            Real-time gym telemetry backed by SQL Triggers, Assertions, and Live Views.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={() => onNavigate('dbms')}>
            <Database size={16} />
            Inspect DBMS Engine
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('members')}>
            <Users size={16} />
            Enroll Member
          </button>
        </div>
      </div>

      {/* 6 KPI Cards (3x2 grid matching reference) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Members</div>
            <div className="kpi-value">{db.members.length}</div>
            <div className="kpi-meta positive">
              {sixMonthCount} on 6-Month • {oneYearCount} on 1-Year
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
            <div className="kpi-meta positive">+14.2% from last month</div>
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
            <div className="kpi-meta positive">Valid 6M & 1Y passes</div>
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

      {/* Charts Row (Bar + Line matching reference) */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Monthly Revenue (6M vs 1Y Plans)</h2>
            <span className="badge badge-red">Live Ledger</span>
          </div>
          <RevenueBarChart data={MONTHLY_REVENUE_SERIES} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Membership Growth Trend</h2>
            <span className="badge badge-green">+18% QoQ</span>
          </div>
          <MembershipGrowthChart data={MEMBERSHIP_GROWTH_SERIES} />
        </div>
      </div>

      {/* Quick Gate Check-In + Live Trigger Audit Feed */}
      <div className="grid-aside">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={17} color="var(--accent-red)" />
              Gate Terminal: Who’s Inside Right Now
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('attendance')}>
              Full Attendance Log
            </button>
          </div>

          <form
            onSubmit={handleQuickIn}
            className="quick-checkin-form"
          >
            <select
              className="form-select"
              value={quickMemberId}
              onChange={(e) => setQuickMemberId(e.target.value)}
              aria-label="Select member for check-in"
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
              aria-label="Select gym zone"
            >
              {GYM_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary">
              <LogIn size={15} />
              Check In
            </button>
          </form>

          {insideLogs.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No members are currently on the gym floor.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 500 }}>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Blood</th>
                    <th>Zone</th>
                    <th>Came In</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {insideLogs.map((log) => {
                    const m = memberMap[log.member_id];
                    return (
                      <tr key={log.log_id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{m?.full_name || log.member_id}</div>
                          <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {log.member_id} • {log.log_id}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-red">{m?.blood_group || '-'}</span>
                        </td>
                        <td>{log.zone}</td>
                        <td className="font-mono">{log.check_in_time}</td>
                        <td>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => onCheckOut(log.log_id)}
                          >
                            <LogOut size={13} />
                            Check Out
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Trigger & Assertion Feed */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <ShieldAlert size={17} color="var(--accent-red)" />
              Recent DBMS Trigger Executions
            </h2>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('dbms')}>
              View All
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {db.triggerLogs.slice(0, 5).map((item) => {
              const isBlocked = item.outcome === 'ROLLED BACK';
              return (
                <div
                  key={item.audit_id}
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${isBlocked ? 'var(--accent-red)' : 'var(--accent-green)'}`,
                    borderRadius: 8,
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className="font-mono" style={{ fontSize: '0.76rem', fontWeight: 600, color: '#fff' }}>
                      {item.trigger_name}
                    </span>
                    <span className={`badge ${isBlocked ? 'badge-red' : 'badge-green'}`}>
                      {isBlocked ? <ArrowDownRight size={11} /> : <ArrowUpRight size={11} />}
                      {item.outcome}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {item.detail}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {item.event_type} ON {item.table_name} • {item.timestamp}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Administration Quick Basic Info Lookup: Members & Trainers */}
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
          <h2 className="card-title">
            <Users size={17} color="var(--accent-red)" />
            Administration Basic Info Directory
          </h2>
          <div className="filter-pills">
            <button
              className={`pill-btn ${directoryTab === 'members' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('members')}
            >
              Members Basic Info ({db.members.length})
            </button>
            <button
              className={`pill-btn ${directoryTab === 'trainers' ? 'active' : ''}`}
              onClick={() => setDirectoryTab('trainers')}
            >
              Trainers Basic Info ({db.trainers.length})
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate(directoryTab === 'members' ? 'members' : 'trainers')}
            >
              Open Full Page
            </button>
          </div>
        </div>

        <div className="table-wrap" style={{ border: 'none' }}>
          {directoryTab === 'members' ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member ID</th>
                  <th>Name &amp; Phone</th>
                  <th>Blood Group</th>
                  <th>Address</th>
                  <th>Plan</th>
                  <th>Expires</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {db.members.slice(0, 6).map((m) => (
                  <tr key={m.member_id}>
                    <td className="font-mono" style={{ fontWeight: 600 }}>{m.member_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.full_name}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{m.phone}</div>
                    </td>
                    <td><span className="badge badge-red">{m.blood_group}</span></td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{m.address}</td>
                    <td>{m.plan_type === '1_YEAR' ? '1 Year ($420)' : '6 Months ($240)'}</td>
                    <td className="font-mono">{m.expiry_date}</td>
                    <td>
                      <span className={`badge ${m.status === 'Active' ? 'badge-green' : m.status === 'Expiring Soon' ? 'badge-amber' : 'badge-red'}`}>
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Trainer ID</th>
                  <th>Name &amp; Specialty</th>
                  <th>Phone &amp; Email</th>
                  <th>Blood Group</th>
                  <th>Shift Timings</th>
                  <th>Load</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {db.trainers.map((t) => {
                  const load = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
                  return (
                    <tr key={t.trainer_id}>
                      <td className="font-mono" style={{ fontWeight: 600 }}>{t.trainer_id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{t.full_name}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t.specialty}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.78rem' }}>{t.phone}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.email}</div>
                      </td>
                      <td><span className="badge badge-red">{t.blood_group}</span></td>
                      <td className="font-mono">{t.shift_start} – {t.shift_end}</td>
                      <td className="font-mono">{load} / {t.max_capacity}</td>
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
