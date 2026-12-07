import React, { useState } from 'react';
import { Award, Clock, Droplet, Phone, Plus, Users, X } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/dbmsSeed';

export function TrainersPage({ db, onAddTrainer, onToggleTrainerStatus }) {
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
    status: 'On Duty',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const ok = onAddTrainer(form);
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
            TRAINERS & <span>SHIFTS</span>
          </h1>
          <p className="page-subtitle">
            Coach roster, shift schedules, blood groups, and workload utilization enforced by <code className="font-mono">ast_trainer_max_load</code>.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          Add Trainer
        </button>
      </div>

      {/* Trainers Basic Info Table for Administration */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
              </tr>
            </thead>
            <tbody>
              {db.trainers.map((t) => {
                const count = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
                const isDuty = t.status === 'On Duty';
                return (
                  <tr key={t.trainer_id}>
                    <td className="font-mono" style={{ fontWeight: 600 }}>{t.trainer_id}</td>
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
                    <td className="font-mono">{t.shift_start} – {t.shift_end}</td>
                    <td className="font-mono">{count} / {t.max_capacity}</td>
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trainer Cards Grid */}
      <div className="grid-2">
        {db.trainers.map((t) => {
          const assignedMembers = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id);
          const utilPct = Math.min(100, Math.round((assignedMembers.length / t.max_capacity) * 100));
          const isDuty = t.status === 'On Duty';
          return (
            <div key={t.trainer_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                <div>
                  <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-red)' }}>
                    {t.trainer_id}
                  </div>
                  <h3 style={{ margin: '2px 0 4px', fontSize: '1.15rem' }}>{t.full_name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <Award size={14} color="var(--accent-red)" />
                    {t.specialty}
                  </div>
                </div>
                <button
                  className={`badge ${isDuty ? 'badge-green' : 'badge-amber'}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onToggleTrainerStatus(t.trainer_id)}
                  title="Click to toggle shift status"
                >
                  {t.status}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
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

              {/* Capacity Progress */}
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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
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

      {/* Add Trainer Modal */}
      {showModal && (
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
                  onChange={(e) => setForm({ ...form, max_capacity: e.target.value })}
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
