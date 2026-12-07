import { type FormEvent, useMemo, useState } from 'react';
import { Clock, Droplet, LogIn, LogOut, Search, ShieldCheck } from 'lucide-react';
import { GYM_ZONES } from '../data/dbmsSeed';
import { formatDuration, getCurrentHHMM, getTodayISO } from '../db/dbmsEngine';
import type { GymDatabase } from '../types/gym';

interface AttendancePageProps {
  db: GymDatabase;
  onCheckIn: (payload: { member_id: string; zone: string; check_in_time: string; date: string }) => void;
  onCheckOut: (logId: string, customExitTime?: string) => void;
}

export function AttendancePage({ db, onCheckIn, onCheckOut }: AttendancePageProps) {
  const defaultMemberId = db.members[0]?.member_id || '';
  const [selectedMemberId, setSelectedMemberId] = useState(defaultMemberId);
  const [zone, setZone] = useState(GYM_ZONES[0]);
  const [customTime, setCustomTime] = useState(getCurrentHHMM());
  const [date, setDate] = useState(getTodayISO());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const memberId = db.members.some((m) => m.member_id === selectedMemberId)
    ? selectedMemberId
    : defaultMemberId;

  const memberMap = useMemo(
    () => Object.fromEntries(db.members.map((m) => [m.member_id, m])),
    [db.members]
  );

  const insideLogs = db.attendance.filter((a) => a.check_out_time === null);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.attendance.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      const m = memberMap[a.member_id];
      return (
        a.log_id.toLowerCase().includes(q) ||
        a.member_id.toLowerCase().includes(q) ||
        a.zone.toLowerCase().includes(q) ||
        (m?.full_name || '').toLowerCase().includes(q)
      );
    });
  }, [db.attendance, statusFilter, search, memberMap]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!memberId) return;
    onCheckIn({ member_id: memberId, zone, check_in_time: customTime, date });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            ATTENDANCE <span>&amp; GATE LOGS</span>
          </h1>
          <p className="page-subtitle">
            Tracks exact entry/exit timings, blocks expired passes, and enforces max gym floor capacity.
          </p>
        </div>
        <div className="badge badge-green" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
          <ShieldCheck size={15} />
          Floor Occupancy: {insideLogs.length} / {db.settings.maxFloorCapacity}
        </div>
      </div>

      <div className="grid-aside">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <LogIn size={17} color="var(--accent-red)" />
              New Member Check-In (Gate Entry)
            </h2>
            <span className="badge badge-slate font-mono">trg_attendance_checkin_guard</span>
          </div>
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-field full">
              <label className="form-label">Select Member</label>
              <select
                className="form-select"
                value={memberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
              >
                {db.members.map((m) => (
                  <option key={m.member_id} value={m.member_id}>
                    {m.member_id} — {m.full_name} ({m.blood_group} · {m.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Workout Zone</label>
              <select className="form-select" value={zone} onChange={(e) => setZone(e.target.value)}>
                {GYM_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Entry Time (Came In)</label>
              <input
                type="time"
                className="form-input"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" style={{ height: 42 }} disabled={db.members.length === 0}>
                <LogIn size={16} />
                Record Check-In
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={17} color="var(--accent-green)" />
              Active On Floor ({insideLogs.length})
            </h2>
            <span className="badge badge-blue font-mono">v_live_gym_occupancy</span>
          </div>
          {insideLogs.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              Floor is currently empty.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {insideLogs.map((log) => {
                const m = memberMap[log.member_id];
                return (
                  <div
                    key={log.log_id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {m?.full_name || log.member_id}{' '}
                        <span className="badge badge-red" style={{ marginLeft: 4 }}>
                          <Droplet size={10} /> {m?.blood_group || '-'}
                        </span>
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        In: {log.check_in_time} · {log.zone} · {log.log_id}
                      </div>
                    </div>
                    <button className="btn btn-success btn-sm" onClick={() => onCheckOut(log.log_id)}>
                      <LogOut size={13} />
                      Check Out
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            className="form-input"
            placeholder="Filter by Log ID, Member, or Zone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {['ALL', 'Inside', 'Completed'].map((st) => (
            <button
              key={st}
              className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'ALL' ? `All Logs (${db.attendance.length})` : st}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Member</th>
                <th>Date</th>
                <th>Zone</th>
                <th>Came In</th>
                <th>Went Out</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => {
                const m = memberMap[log.member_id];
                const isInside = log.status === 'Inside';
                return (
                  <tr key={log.log_id}>
                    <td className="font-mono">{log.log_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m?.full_name || log.member_id}</div>
                      <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {log.member_id} · {m?.blood_group || '-'}
                      </div>
                    </td>
                    <td className="font-mono">{log.date}</td>
                    <td>{log.zone}</td>
                    <td className="font-mono">{log.check_in_time}</td>
                    <td className="font-mono">{log.check_out_time || '—'}</td>
                    <td>
                      <span className={`badge ${isInside ? 'badge-amber' : 'badge-slate'}`}>
                        {formatDuration(log.duration_minutes)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${isInside ? 'badge-green' : 'badge-blue'}`}>{log.status}</span>
                    </td>
                    <td>
                      {isInside ? (
                        <button className="btn btn-success btn-sm" onClick={() => onCheckOut(log.log_id)}>
                          <LogOut size={13} />
                          Stamp Exit
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Closed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
