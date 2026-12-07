import { useMemo, useState } from 'react';
import {
  Clock,
  Droplet,
  Eye,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Search,
  Users,
  X,
} from 'lucide-react';
import { GYM_ZONES, PLAN_CATALOG } from '../data/dbmsSeed';
import { formatDuration, getDaysRemaining } from '../db/dbmsEngine';
import type { GymDatabase } from '../types/gym';

interface TrainerAccessPageProps {
  db: GymDatabase;
  trainerId: string;
  onCheckIn: (payload: { member_id: string; zone: string }) => void;
  onCheckOut: (logId: string) => void;
}

export function TrainerAccessPage({ db, trainerId, onCheckIn, onCheckOut }: TrainerAccessPageProps) {
  const [scope, setScope] = useState<'MY' | 'ALL'>('MY');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const trainer = db.trainers.find((t) => t.trainer_id === trainerId) || db.trainers[0];

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.members
      .filter((m) => {
        if (scope === 'MY' && trainer && m.assigned_trainer_id !== trainer.trainer_id) return false;
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (!q) return true;
        return (
          m.member_id.toLowerCase().includes(q) ||
          m.full_name.toLowerCase().includes(q) ||
          m.blood_group.toLowerCase().includes(q) ||
          m.address.toLowerCase().includes(q)
        );
      })
      .map((m) => {
        const logs = db.attendance.filter((a) => a.member_id === m.member_id);
        const latest = logs[0] || null;
        const openLog = logs.find((a) => a.check_out_time === null) || null;
        const totalMins = logs.reduce((acc, a) => acc + (a.duration_minutes || 0), 0);
        const daysLeft = getDaysRemaining(m.expiry_date);
        return {
          member: m,
          logs,
          latest,
          openLog,
          totalMins,
          daysLeft,
        };
      });
  }, [db.members, db.attendance, scope, trainer, statusFilter, search]);

  const myAssignedCount = trainer
    ? db.members.filter((m) => m.assigned_trainer_id === trainer.trainer_id).length
    : 0;

  const selectedMember = db.members.find((m) => m.member_id === selectedMemberId) || null;
  const selectedLogs = selectedMember
    ? db.attendance.filter((a) => a.member_id === selectedMember.member_id)
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            TRAINER <span>ACCESS PORTAL</span>
          </h1>
          <p className="page-subtitle">
            Logged in as <strong>{trainer?.full_name}</strong> ({trainer?.trainer_id}) · {trainer?.specialty} · Shift{' '}
            <span className="font-mono">
              {trainer?.shift_start}–{trainer?.shift_end}
            </span>
          </p>
        </div>
        <div className="filter-pills">
          <button
            className={`pill-btn ${scope === 'MY' ? 'active' : ''}`}
            onClick={() => setScope('MY')}
          >
            My Assigned Members ({myAssignedCount})
          </button>
          <button
            className={`pill-btn ${scope === 'ALL' ? 'active' : ''}`}
            onClick={() => setScope('ALL')}
          >
            All Club Members ({db.members.length})
          </button>
        </div>
      </div>

      {/* Trainer Summary KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">My Coaching Roster</div>
            <div className="kpi-value">
              {myAssignedCount}{' '}
              <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>
                / {trainer?.max_capacity || 6}
              </span>
            </div>
            <div className="kpi-meta positive">Capacity assertion protected</div>
          </div>
          <div className="kpi-icon-box">
            <Users size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Members Currently Inside</div>
            <div className="kpi-value">
              {db.attendance.filter((a) => a.check_out_time === null).length}
            </div>
            <div className="kpi-meta">Live floor attendance</div>
          </div>
          <div className="kpi-icon-box">
            <Clock size={18} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Shift &amp; Blood Group</div>
            <div className="kpi-value" style={{ fontSize: '1.35rem' }}>
              {trainer?.shift_start}–{trainer?.shift_end}
            </div>
            <div className="kpi-meta">Medical ID: {trainer?.blood_group}</div>
          </div>
          <div className="kpi-icon-box">
            <Droplet size={18} />
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            className="form-input"
            placeholder="Search member ID, name, blood group, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {['ALL', 'Active', 'Expiring Soon', 'Expired'].map((st) => (
            <button
              key={st}
              className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Trainer Access Members Data Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <h2 className="card-title">Member Basic Data, In/Out Timings &amp; Plan Expiry Table</h2>
          <span className="badge badge-slate">{rows.length} Members Shown</span>
        </div>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table" style={{ minWidth: 1020 }}>
            <thead>
              <tr>
                <th>Member ID &amp; Name</th>
                <th>Blood</th>
                <th>Basic Info (Phone &amp; Address)</th>
                <th>Plan Tier</th>
                <th>Plan Expiry</th>
                <th>Latest In / Out Timings</th>
                <th>Sessions</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No members match the selected filter.
                  </td>
                </tr>
              ) : (
                rows.map(({ member: m, logs, latest, openLog, totalMins, daysLeft }) => {
                  const statusBadge =
                    m.status === 'Active'
                      ? 'badge-green'
                      : m.status === 'Expiring Soon'
                        ? 'badge-amber'
                        : 'badge-red';
                  return (
                    <tr key={m.member_id}>
                      <td>
                        <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-red)' }}>
                          {m.member_id}
                        </div>
                        <div style={{ fontWeight: 700 }}>{m.full_name}</div>
                        <span className={`badge ${statusBadge}`} style={{ marginTop: 4 }}>
                          {m.status}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-red">
                          <Droplet size={11} />
                          {m.blood_group}
                        </span>
                      </td>
                      <td style={{ maxWidth: 230 }}>
                        <div style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Phone size={12} color="var(--text-muted)" />
                          {m.phone}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 3, display: 'flex', alignItems: 'flex-start', gap: 5 }}>
                          <MapPin size={12} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{m.address}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${m.plan_type === '1_YEAR' ? 'badge-blue' : 'badge-slate'}`}>
                          {PLAN_CATALOG[m.plan_type]?.shortLabel} (${m.plan_fee})
                        </span>
                      </td>
                      <td>
                        <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Joined: {m.join_date}
                        </div>
                        <div className="font-mono" style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: 2 }}>
                          Exp: {m.expiry_date}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: daysLeft < 0 ? '#fda4af' : daysLeft <= 21 ? '#fbbf24' : '#4ade80' }}>
                          {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days left`}
                        </div>
                      </td>
                      <td>
                        {latest ? (
                          <div>
                            <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {latest.date} · {latest.zone}
                            </div>
                            <div className="font-mono" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                              In: <strong>{latest.check_in_time}</strong> → Out:{' '}
                              <strong>{latest.check_out_time || 'Inside'}</strong>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                              {formatDuration(latest.duration_minutes)}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>No visits logged</span>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{logs.length} visits</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {formatDuration(totalMins)} total
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedMemberId(m.member_id)}
                          >
                            <Eye size={13} />
                            Timings ({logs.length})
                          </button>
                          {openLog ? (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => onCheckOut(openLog.log_id)}
                            >
                              <LogOut size={13} />
                              Check Out
                            </button>
                          ) : (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => onCheckIn({ member_id: m.member_id, zone: GYM_ZONES[0] })}
                            >
                              <LogIn size={13} />
                              Check In
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full In/Out Timings Modal */}
      {selectedMember && (
        <div className="modal-backdrop" onClick={() => setSelectedMemberId(null)}>
          <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--accent-red)' }}>
                  {selectedMember.member_id} · {selectedMember.blood_group}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.5rem', margin: 0 }}>
                  {selectedMember.full_name} — In &amp; Out History
                </h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedMemberId(null)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
              <strong>Address:</strong> {selectedMember.address} · <strong>Emergency:</strong>{' '}
              {selectedMember.emergency_contact}
            </div>
            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 480 }}>
                <thead>
                  <tr>
                    <th>Log ID</th>
                    <th>Date</th>
                    <th>Zone</th>
                    <th>Came In</th>
                    <th>Went Out</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                        No entry/exit sessions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    selectedLogs.map((a) => (
                      <tr key={a.log_id}>
                        <td className="font-mono">{a.log_id}</td>
                        <td className="font-mono">{a.date}</td>
                        <td>{a.zone}</td>
                        <td className="font-mono">{a.check_in_time}</td>
                        <td className="font-mono">{a.check_out_time || 'Still Inside'}</td>
                        <td>{formatDuration(a.duration_minutes)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
