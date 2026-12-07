import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Droplet,
  Dumbbell,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { GYM_ZONES, PLAN_CATALOG } from '../data/dbmsSeed';
import { formatDuration } from '../db/dbmsEngine';

export function MemberPortalPage({ db, memberId, onCheckIn, onCheckOut, onRenewMember }) {
  const [zone, setZone] = useState(GYM_ZONES[0]);
  const member = db.members.find((m) => m.member_id === memberId) || db.members[0];
  if (!member) return null;

  const trainer = db.trainers.find((t) => t.trainer_id === member.assigned_trainer_id);
  const logs = db.attendance.filter((a) => a.member_id === member.member_id);
  const openLog = logs.find((a) => a.check_out_time === null);
  const totalMins = logs.reduce((acc, a) => acc + (a.duration_minutes || 0), 0);
  const plan = PLAN_CATALOG[member.plan_type];

  const expDate = new Date(member.expiry_date + 'T00:00:00');
  const refDate = new Date('2026-12-06T00:00:00');
  const daysLeft = Math.ceil((expDate - refDate) / (1000 * 60 * 60 * 24));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            MEMBER <span>PORTAL</span>
          </h1>
          <p className="page-subtitle">
            Welcome back, <strong>{member.full_name}</strong> ({member.member_id}) — manage your gym pass, timings, and coach details.
          </p>
        </div>
        <span
          className={`badge ${
            member.status === 'Active' ? 'badge-green' : member.status === 'Expiring Soon' ? 'badge-amber' : 'badge-red'
          }`}
          style={{ padding: '8px 14px', fontSize: '0.82rem' }}
        >
          Pass Status: {member.status}
        </span>
      </div>

      {/* Member KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Membership Plan</div>
            <div className="kpi-value">{plan?.shortLabel}</div>
            <div className="kpi-meta">
              Expires {member.expiry_date} ({daysLeft < 0 ? 'Expired' : `${daysLeft} days left`})
            </div>
          </div>
          <div className="kpi-icon-box">
            <Calendar size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Sessions &amp; Hours</div>
            <div className="kpi-value">{logs.length} Visits</div>
            <div className="kpi-meta positive">{formatDuration(totalMins)} trained</div>
          </div>
          <div className="kpi-icon-box">
            <Clock size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Medical Blood Group</div>
            <div className="kpi-value" style={{ color: 'var(--accent-red)' }}>
              {member.blood_group}
            </div>
            <div className="kpi-meta">Verified on emergency file</div>
          </div>
          <div className="kpi-icon-box">
            <Droplet size={18} />
          </div>
        </div>
      </div>

      {/* Profile Info + Self Gate Check-In/Out */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Basic Information &amp; Assigned Coach</h2>
            <span className="badge badge-slate font-mono">{member.member_id}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.86rem' }}>
            <div>
              <Phone size={14} color="var(--text-muted)" style={{ verticalAlign: 'middle', marginRight: 8 }} />
              <strong>Phone:</strong> {member.phone} • {member.email}
            </div>
            <div>
              <MapPin size={14} color="var(--text-muted)" style={{ verticalAlign: 'middle', marginRight: 8 }} />
              <strong>Address:</strong> {member.address}
            </div>
            <div>
              <Droplet size={14} color="var(--accent-red)" style={{ verticalAlign: 'middle', marginRight: 8 }} />
              <strong>Emergency Contact:</strong> {member.emergency_contact}
            </div>
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
              <Dumbbell size={14} color="var(--accent-red)" style={{ verticalAlign: 'middle', marginRight: 8 }} />
              <strong>Assigned Trainer:</strong> {trainer ? `${trainer.full_name} (${trainer.specialty} • ${trainer.shift_start}–${trainer.shift_end})` : 'Unassigned'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onRenewMember(member.member_id, '6_MONTHS')}
            >
              <RefreshCw size={13} />
              Extend 6 Months ($240)
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onRenewMember(member.member_id, '1_YEAR')}
            >
              <Check size={13} />
              Extend 1 Year ($420)
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Gate Check-In / Check-Out</h2>
            <span className={`badge ${openLog ? 'badge-green' : 'badge-slate'}`}>
              {openLog ? `Inside (${openLog.zone})` : 'Not Checked In'}
            </span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            Log when you arrive at Fitness Home and stamp your exit when leaving to track your workout duration.
          </p>

          {openLog ? (
            <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.86rem', marginBottom: 10 }}>
                Currently checked in at <strong className="font-mono">{openLog.check_in_time}</strong> ({openLog.zone}).
              </div>
              <button className="btn btn-success" onClick={() => onCheckOut(openLog.log_id)}>
                <LogOut size={15} />
                Stamp Check-Out Now
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <select
                className="form-select"
                style={{ flex: 1, minWidth: 180 }}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              >
                {GYM_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-primary"
                onClick={() => onCheckIn({ member_id: member.member_id, zone })}
              >
                <LogIn size={15} />
                Check In Now
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Member In/Out Timings Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">My Entry &amp; Exit Timings History</h2>
          <span className="badge badge-slate">{logs.length} Sessions</span>
        </div>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Date</th>
                <th>Zone</th>
                <th>Came In</th>
                <th>Went Out</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No sessions recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((a) => (
                  <tr key={a.log_id}>
                    <td className="font-mono">{a.log_id}</td>
                    <td className="font-mono">{a.date}</td>
                    <td>{a.zone}</td>
                    <td className="font-mono">{a.check_in_time}</td>
                    <td className="font-mono">{a.check_out_time || 'Inside Now'}</td>
                    <td>{formatDuration(a.duration_minutes)}</td>
                    <td>
                      <span className={`badge ${a.status === 'Inside' ? 'badge-green' : 'badge-blue'}`}>
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
