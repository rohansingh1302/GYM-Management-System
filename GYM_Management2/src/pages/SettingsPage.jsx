import React, { useState } from 'react';
import { Download, RotateCcw, Save, Shield, UserCheck } from 'lucide-react';

export function SettingsPage({ db, onSaveSettings, onResetDb, onNotify }) {
  const [form, setForm] = useState(db.settings);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      maxFloorCapacity: Math.max(1, Number(form.maxFloorCapacity) || 45),
    });
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (!passwordForm.next || passwordForm.next !== passwordForm.confirm) {
      onNotify('New password and confirmation must match.', 'error');
      return;
    }
    setPasswordForm({ current: '', next: '', confirm: '' });
    onNotify('Operator credentials updated in secure config.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitness-home-dbms-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported full relational database snapshot (.json).');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            MY PROFILE & <span>DBMS CONFIG</span>
          </h1>
          <p className="page-subtitle">
            Manage gym branch details, floor capacity assertion limits, and operator credentials.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleExportJson}>
            <Download size={15} />
            Export DB Snapshot
          </button>
          <button className="btn btn-ghost" onClick={onResetDb}>
            <RotateCcw size={15} />
            Reset Demo Data
          </button>
        </div>
      </div>

      {/* Operator Summary Banner (inspired by Reference Profile page) */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--accent-red), #7f1d1d)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: '1.2rem',
              }}
            >
              {form.adminName
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{form.adminName}</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{form.adminRole}</div>
              <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--accent-red)', marginTop: 2 }}>
                {form.branchCode} • {form.gymName}
              </div>
            </div>
          </div>
          <span className="badge badge-green">
            <UserCheck size={14} />
            DBA Session Verified
          </span>
        </div>
      </div>

      <div className="grid-2">
        {/* Gym & DBMS Information Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Gym & Assertion Configuration</h2>
          </div>
          <form onSubmit={handleProfileSubmit} className="form-grid">
            <div className="form-field">
              <label className="form-label">Gym Brand Name</label>
              <input
                className="form-input"
                value={form.gymName}
                onChange={(e) => setForm({ ...form, gymName: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Operator Name</label>
              <input
                className="form-input"
                value={form.adminName}
                onChange={(e) => setForm({ ...form, adminName: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Contact Email</label>
              <input
                type="email"
                className="form-input"
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Max Floor Capacity (Assertion)</label>
              <input
                type="number"
                min={1}
                max={500}
                className="form-input"
                value={form.maxFloorCapacity}
                onChange={(e) => setForm({ ...form, maxFloorCapacity: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label className="form-label">Facility Address</label>
              <input
                className="form-input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                <Save size={15} />
                Save Changes
              </button>
            </div>
          </form>
        </div>

        {/* Security Form (inspired by reference Change Password card) */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Shield size={16} color="var(--accent-red)" />
              Security & Access Key
            </h2>
          </div>
          <form onSubmit={handlePasswordSubmit} className="form-grid">
            <div className="form-field full">
              <label className="form-label">Current Access Key</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••••••"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">New Access Key</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min 8 characters"
                value={passwordForm.next}
                onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Confirm Key</label>
              <input
                type="password"
                className="form-input"
                placeholder="Re-enter key"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              />
            </div>
            <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-secondary">
                Update Access Key
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
