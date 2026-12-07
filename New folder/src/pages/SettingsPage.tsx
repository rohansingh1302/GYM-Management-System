import { type FormEvent, useState } from 'react';
import {
  Cloud,
  Copy,
  Database,
  Download,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import type { SupabaseSyncStatus } from '../lib/gymSupabaseApi';
import { SUPABASE_PROJECT_ID, SUPABASE_URL } from '../lib/supabase';
import type { GymDatabase, GymSettings } from '../types/gym';

interface SettingsPageProps {
  db: GymDatabase;
  adminToken?: string;
  supabaseStatus: SupabaseSyncStatus;
  onSaveSettings: (nextSettings: GymSettings) => void;
  onResetDb: () => void;
  onSyncSupabase: () => Promise<void>;
  onSeedSupabase: () => Promise<void>;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function SettingsPage({
  db,
  adminToken,
  supabaseStatus,
  onSaveSettings,
  onResetDb,
  onSyncSupabase,
  onSeedSupabase,
  onNotify,
}: SettingsPageProps) {
  const [form, setForm] = useState<GymSettings>(db.settings);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [updatingPasscode, setUpdatingPasscode] = useState(false);

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...form,
      maxFloorCapacity: Math.max(1, Number(form.maxFloorCapacity) || 45),
    });
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current || !passwordForm.next || passwordForm.next !== passwordForm.confirm) {
      onNotify('Enter your current passcode and make sure the new passcodes match.', 'error');
      return;
    }
    if (passwordForm.next.trim().length < 6) {
      onNotify('New passcode must be at least 6 characters.', 'error');
      return;
    }
    setUpdatingPasscode(true);
    try {
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken || ''}`,
        },
        body: JSON.stringify({
          currentPasscode: passwordForm.current,
          newPasscode: passwordForm.next,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        onNotify(data.error || 'Failed to update passcode.', 'error');
        return;
      }
      setPasswordForm({ current: '', next: '', confirm: '' });
      onNotify('Administrator passcode updated securely.');
    } catch {
      onNotify('Unable to contact authentication server.', 'error');
    } finally {
      setUpdatingPasscode(false);
    }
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

  const handleCopySqlHint = async () => {
    try {
      await navigator.clipboard.writeText(
        `-- Run /supabase/schema.sql inside Supabase SQL Editor for Project ${SUPABASE_PROJECT_ID}`
      );
      onNotify('Copied Supabase setup note. Open supabase/schema.sql to run the full DDL in Supabase SQL Editor.');
    } catch {
      onNotify('Open supabase/schema.sql in your project and run it in Supabase SQL Editor.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            MY PROFILE &amp; <span>DBMS CONFIG</span>
          </h1>
          <p className="page-subtitle">
            Manage gym branch details, Supabase backend sync, floor capacity limits, and operator passcode.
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

      {/* Operator Summary Banner */}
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
                {form.branchCode} · {form.gymName}
              </div>
            </div>
          </div>
          <span className="badge badge-green">
            <UserCheck size={14} />
            Admin Session Verified
          </span>
        </div>
      </div>

      {/* Supabase Connection Status & Controls */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Cloud size={17} color={supabaseStatus.connected ? 'var(--accent-green)' : 'var(--accent-amber)'} />
            Supabase Backend Connection
          </h2>
          <span className={`badge ${supabaseStatus.connected ? 'badge-green' : 'badge-amber'}`}>
            {supabaseStatus.connected
              ? `Connected (${supabaseStatus.lastSyncedAt || 'Live'})`
              : supabaseStatus.schemaMissing
                ? 'Tables Not Created Yet'
                : 'Offline / Local Fallback'}
          </span>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
            <div className="form-label" style={{ marginBottom: 4 }}>Supabase Project ID</div>
            <div className="font-mono" style={{ fontSize: '0.84rem' }}>{SUPABASE_PROJECT_ID}</div>
          </div>
          <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
            <div className="form-label" style={{ marginBottom: 4 }}>Project Endpoint</div>
            <div className="font-mono" style={{ fontSize: '0.84rem', wordBreak: 'break-all' }}>{SUPABASE_URL}</div>
          </div>
        </div>

        {supabaseStatus.schemaMissing && (
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#fde68a',
              padding: '12px 14px',
              borderRadius: 8,
              fontSize: '0.82rem',
              marginBottom: 14,
              lineHeight: 1.5,
            }}
          >
            Your Supabase project is reachable, but the required tables (<code className="font-mono">trainers</code>,{' '}
            <code className="font-mono">members</code>, <code className="font-mono">member_bookings</code>,{' '}
            <code className="font-mono">trainer_bookings</code>, <code className="font-mono">attendance_logs</code>,{' '}
            <code className="font-mono">payments</code>) have not been created yet. Run{' '}
            <code className="font-mono">supabase/schema.sql</code> in your Supabase SQL Editor, then click{' '}
            <strong>Sync from Supabase</strong>.
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => void onSyncSupabase()}>
            <RefreshCw size={14} />
            Sync from Supabase
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => void onSeedSupabase()}>
            <UploadCloud size={14} />
            Push Demo Roster to Supabase
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => void handleCopySqlHint()}>
            <Copy size={14} />
            Copy Setup Note
          </button>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', alignSelf: 'center' }}>
            <Database size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Bookings from the public form auto-save to <code className="font-mono">member_bookings</code> &amp;{' '}
            <code className="font-mono">trainer_bookings</code>.
          </span>
        </div>
      </div>

      <div className="grid-2">
        {/* Gym & DBMS Information Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Gym &amp; Assertion Configuration</h2>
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
                onChange={(e) => setForm({ ...form, maxFloorCapacity: Number(e.target.value) })}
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

        {/* Security Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Shield size={16} color="var(--accent-red)" />
              Security &amp; Admin Passcode
            </h2>
          </div>
          <form onSubmit={handlePasswordSubmit} className="form-grid">
            <div className="form-field full">
              <label className="form-label">Current Passcode</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter current passcode"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">New Passcode</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min 6 characters"
                value={passwordForm.next}
                onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Confirm Passcode</label>
              <input
                type="password"
                className="form-input"
                placeholder="Re-enter passcode"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              />
            </div>
            <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={updatingPasscode} className="btn btn-secondary">
                {updatingPasscode ? 'Updating...' : 'Update Passcode'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
