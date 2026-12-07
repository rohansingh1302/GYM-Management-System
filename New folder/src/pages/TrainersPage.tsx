import { type FormEvent, useMemo, useState } from 'react';
import {
  Award,
  CalendarCheck,
  Check,
  Clock,
  Droplet,
  Phone,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { BLOOD_GROUPS } from '../data/dbmsSeed';
import type { InsertTrainerPayload } from '../db/dbmsEngine';
import type { GymDatabase, TrainerBookingRecord } from '../types/gym';

interface TrainersPageProps {
  db: GymDatabase;
  isAdmin: boolean;
  onAddTrainer: (payload: InsertTrainerPayload) => Promise<boolean> | boolean;
  onDeleteTrainer: (trainerId: string) => void;
  onToggleTrainerStatus: (trainerId: string) => void;
  onApproveTrainerBooking: (booking: TrainerBookingRecord) => void;
  onRejectTrainerBooking: (bookingId: string) => void;
}

export function TrainersPage({
  db,
  isAdmin,
  onAddTrainer,
  onDeleteTrainer,
  onToggleTrainerStatus,
  onApproveTrainerBooking,
  onRejectTrainerBooking,
}: TrainersPageProps) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    specialty: '',
    phone: '',
    email: '',
    blood_group: 'O+',
    shift_start: '06:00',
    shift_end: '14:00',
    max_capacity: 6,
    monthly_salary: 4000,
    status: 'On Duty' as const,
  });

  const pendingApps = useMemo(
    () => db.trainerBookings.filter((b) => b.status === 'Pending'),
    [db.trainerBookings]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const ok = await onAddTrainer(form);
    if (ok) {
      setShowModal(false);
      setForm({
        full_name: '',
        specialty: '',
        phone: '',
        email: '',
        blood_group: 'O+',
        shift_start: '06:00',
        shift_end: '14:00',
        max_capacity: 6,
        monthly_salary: 4000,
        status: 'On Duty',
      });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            TRAINERS &amp; <span>SHIFTS</span>
          </h1>
          <p className="page-subtitle">
            Admin-managed coach roster, shift schedules, departures, and Supabase trainer applications.
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} />
            Add Trainer
          </button>
        )}
      </div>

      {/* Pending Trainer Applications from Supabase (Admin Only) */}
      {isAdmin && pendingApps.length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(245, 158, 11, 0.45)' }}>
          <div className="card-header">
            <h2 className="card-title">
              <CalendarCheck size={17} color="var(--accent-amber)" />
              Pending Trainer Applications ({pendingApps.length})
            </h2>
            <span className="badge badge-amber">Awaiting Admin Review</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            {pendingApps.map((b) => (
              <div
                key={b.id}
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{b.full_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{b.specialty}</div>
                    <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {b.email} · {b.phone}
                    </div>
                  </div>
                  <span className="badge badge-red">{b.blood_group}</span>
                </div>
                <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Shift: {b.shift_start}–{b.shift_end} · Max Load: {b.max_capacity}
                </div>
                {b.experience_notes && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Experience: {b.experience_notes}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    className="btn btn-success btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onApproveTrainerBooking(b)}
                  >
                    <Check size={13} />
                    Approve &amp; Add Trainer
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onRejectTrainerBooking(b.id)}
                  >
                    <X size={13} />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trainers Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h2 className="card-title">Trainers Basic Information Table</h2>
          <span className="badge badge-slate">{db.trainers.length} Trainers</span>
        </div>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Trainer ID</th>
                <th>Name &amp; Specialty</th>
                <th>Phone &amp; Email</th>
                <th>Blood Group</th>
                <th>Shift In / Out</th>
                <th>Member Load</th>
                <th>Salary</th>
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {db.trainers.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No trainers currently registered.
                  </td>
                </tr>
              ) : (
                db.trainers.map((t) => {
                  const count = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
                  const isDuty = t.status === 'On Duty';
                  return (
                    <tr key={t.trainer_id}>
                      <td className="font-mono" style={{ fontWeight: 600 }}>
                        {t.trainer_id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{t.full_name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{t.specialty}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.8rem' }}>{t.phone}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t.email}</div>
                      </td>
                      <td>
                        <span className="badge badge-red">
                          <Droplet size={11} /> {t.blood_group}
                        </span>
                      </td>
                      <td className="font-mono">
                        {t.shift_start} – {t.shift_end}
                      </td>
                      <td className="font-mono">
                        {count} / {t.max_capacity}
                      </td>
                      <td className="font-mono">${t.monthly_salary.toLocaleString()}</td>
                      <td>
                        <button
                          className={`badge ${isDuty ? 'badge-green' : 'badge-amber'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => onToggleTrainerStatus(t.trainer_id)}
                        >
                          {t.status}
                        </button>
                      </td>
                      {isAdmin && (
                        <td>
                          <button
                            className="btn btn-danger btn-sm"
                            title="Remove trainer from roster"
                            onClick={() => onDeleteTrainer(t.trainer_id)}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trainer Cards Grid */}
      <div className="grid-2">
        {db.trainers.map((t) => {
          const assignedMembers = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id);
          const utilPct = Math.min(100, Math.round((assignedMembers.length / Math.max(t.max_capacity, 1)) * 100));
          const isDuty = t.status === 'On Duty';
          return (
            <div key={t.trainer_id} className="card">
              <div className="card-header">
                <div>
                  <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--accent-red)' }}>
                    {t.trainer_id}
                  </div>
                  <h3 style={{ margin: '2px 0 4px', fontSize: '1.1rem' }}>{t.full_name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <Award size={14} color="var(--accent-red)" />
                    {t.specialty}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className={`badge ${isDuty ? 'badge-green' : 'badge-amber'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onToggleTrainerStatus(t.trainer_id)}
                    title="Click to toggle shift status"
                  >
                    {t.status}
                  </button>
                  {isAdmin && (
                    <button
                      className="btn btn-ghost btn-sm"
                      title="Remove trainer if leaving"
                      onClick={() => onDeleteTrainer(t.trainer_id)}
                    >
                      <Trash2 size={13} color="#f87171" />
                    </button>
                  )}
                </div>
              </div>

              <div className="trainer-card-stats">
                <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>SHIFT</div>
                  <div className="font-mono" style={{ fontSize: '0.8rem', marginTop: 2 }}>
                    <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {t.shift_start}–{t.shift_end}
                  </div>
                </div>
                <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>BLOOD GROUP</div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fda4af', marginTop: 2 }}>
                    <Droplet size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {t.blood_group}
                  </div>
                </div>
                <div style={{ background: 'var(--bg-input)', padding: 10, borderRadius: 8 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>SALARY</div>
                  <div className="font-mono" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                    ${t.monthly_salary.toLocaleString()}/mo
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    <Users size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    Assigned Members ({assignedMembers.length} / {t.max_capacity} max)
                  </span>
                  <span className="font-mono" style={{ color: utilPct >= 100 ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                    {utilPct}%
                  </span>
                </div>
                <div style={{ height: 7, background: '#0b0d12', borderRadius: 99, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${utilPct}%`,
                      height: '100%',
                      background: utilPct >= 100 ? 'var(--accent-red)' : 'var(--accent-green)',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: 6 }}>
                <span>
                  <Phone size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  {t.phone}
                </span>
                <span>{assignedMembers.map((m) => m.full_name.split(' ')[0]).join(', ') || 'No members yet'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Trainer Modal (Admin Only) */}
      {isAdmin && showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 className="card-title font-display" style={{ fontSize: '1.35rem' }}>
                REGISTER NEW <span style={{ color: 'var(--accent-red)' }}>TRAINER</span>
              </h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-field">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="form-input"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="e.g. Lucas Rivera"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Specialty *</label>
                <input
                  required
                  className="form-input"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  placeholder="Strength & Conditioning"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Phone *</label>
                <input
                  required
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 401-9900"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Email *</label>
                <input
                  required
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="coach@fitnesshome.io"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Blood Group</label>
                <select
                  className="form-select"
                  value={form.blood_group}
                  onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Max Member Load (Assertion)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="form-input"
                  value={form.max_capacity}
                  onChange={(e) => setForm({ ...form, max_capacity: Number(e.target.value) })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Shift Start</label>
                <input
                  type="time"
                  className="form-input"
                  value={form.shift_start}
                  onChange={(e) => setForm({ ...form, shift_start: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Shift End</label>
                <input
                  type="time"
                  className="form-input"
                  value={form.shift_end}
                  onChange={(e) => setForm({ ...form, shift_end: e.target.value })}
                />
              </div>
              <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Trainer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
