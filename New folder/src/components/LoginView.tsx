import { type FormEvent, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  CalendarCheck,
  Check,
  Clock,
  Dumbbell,
  Lock,
  Shield,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { BLOOD_GROUPS, PLAN_CATALOG } from '../data/dbmsSeed';
import { getTodayISO } from '../db/dbmsEngine';
import type {
  BloodGroup,
  GymDatabase,
  MemberBookingRecord,
  PlanType,
  TrainerBookingRecord,
  UserRole,
  UserSession,
} from '../types/gym';

interface LoginViewProps {
  db: GymDatabase;
  supabaseConnected: boolean;
  onLogin: (session: UserSession) => void;
  onSubmitMemberBooking: (
    payload: Omit<MemberBookingRecord, 'id' | 'status' | 'created_at'>
  ) => Promise<{ ok: boolean; syncedToSupabase: boolean; message: string }>;
  onSubmitTrainerBooking: (
    payload: Omit<TrainerBookingRecord, 'id' | 'status' | 'created_at'>
  ) => Promise<{ ok: boolean; syncedToSupabase: boolean; message: string }>;
}

export function LoginView({
  db,
  supabaseConnected,
  onLogin,
  onSubmitMemberBooking,
  onSubmitTrainerBooking,
}: LoginViewProps) {
  const [role, setRole] = useState<UserRole>('member');
  const [selectedAccountId, setSelectedAccountId] = useState(db.members[0]?.member_id || '');
  const [identifier, setIdentifier] = useState(db.members[0]?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Admin passcode status from server
  const [adminStatus, setAdminStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    envManaged: boolean;
  }>({ loaded: false, configured: true, envManaged: false });

  // Booking form state
  const [bookingType, setBookingType] = useState<'member' | 'trainer'>('member');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [memberForm, setMemberForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    blood_group: 'O+' as BloodGroup,
    emergency_contact: '',
    plan_type: '6_MONTHS' as PlanType,
    preferred_trainer_id: db.trainers[0]?.trainer_id || '',
    preferred_start_date: getTodayISO(),
    notes: '',
  });

  const [trainerForm, setTrainerForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    specialty: '',
    blood_group: 'O+' as BloodGroup,
    shift_start: '06:00',
    shift_end: '14:00',
    max_capacity: 6,
    experience_notes: '',
  });

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean; envManaged?: boolean }) => {
        if (active) {
          setAdminStatus({
            loaded: true,
            configured: Boolean(data.configured),
            envManaged: Boolean(data.envManaged),
          });
        }
      })
      .catch(() => {
        if (active) {
          setAdminStatus({ loaded: true, configured: false, envManaged: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const switchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setError('');
    setPassword('');
    if (nextRole === 'member') {
      const firstMember = db.members[0];
      setSelectedAccountId(firstMember?.member_id || '');
      setIdentifier(firstMember?.email || '');
    } else if (nextRole === 'trainer') {
      const firstTrainer = db.trainers[0];
      setSelectedAccountId(firstTrainer?.trainer_id || '');
      setIdentifier(firstTrainer?.email || '');
    } else {
      setSelectedAccountId('ADMIN');
      setIdentifier('');
    }
  };

  const handleQuickPick = (id: string, email: string) => {
    setSelectedAccountId(id);
    setIdentifier(email);
    setPassword(id);
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const q = identifier.trim().toLowerCase();
    if (!q || !password.trim()) {
      setError('Please enter your email/ID and passcode.');
      return;
    }

    if (role === 'member') {
      const matched = db.members.find(
        (m) => m.member_id.toLowerCase() === q || m.email.toLowerCase() === q
      );
      if (!matched) {
        setError('No member found matching that Member ID or Email.');
        return;
      }
      if (password.trim().toLowerCase() !== matched.member_id.toLowerCase()) {
        setError(`Invalid member access code. For demo accounts, use the Member ID (e.g. ${matched.member_id}).`);
        return;
      }
      onLogin({
        role: 'member',
        id: matched.member_id,
        name: matched.full_name,
        email: matched.email,
      });
      return;
    }

    if (role === 'trainer') {
      const matched = db.trainers.find(
        (t) => t.trainer_id.toLowerCase() === q || t.email.toLowerCase() === q
      );
      if (!matched) {
        setError('No trainer found matching that Trainer ID or Email.');
        return;
      }
      if (password.trim().toLowerCase() !== matched.trainer_id.toLowerCase()) {
        setError(`Invalid trainer access code. For demo accounts, use the Trainer ID (e.g. ${matched.trainer_id}).`);
        return;
      }
      onLogin({
        role: 'trainer',
        id: matched.trainer_id,
        name: matched.full_name,
        email: matched.email,
      });
      return;
    }

    // Admin login / first-run passcode claim verified by Express server
    setAuthLoading(true);
    try {
      const endpoint = adminStatus.configured ? '/api/admin/login' : '/api/admin/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim(), passcode: password.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        admin?: { id: string; email: string };
        error?: string;
      };
      if (!res.ok || !data.token) {
        setError(data.error || 'Administrator authentication failed.');
        return;
      }
      setAdminStatus((prev) => ({ ...prev, configured: true }));
      onLogin({
        role: 'admin',
        id: data.admin?.id || 'ADMIN-01',
        name: db.settings.adminName,
        email: data.admin?.email || 'admin@fitnesshome.io',
        adminToken: data.token,
      });
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleMemberBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingSuccess(null);
    if (memberForm.address.trim().length < 6) {
      setBookingError('Please provide your full residential address (at least 6 characters).');
      return;
    }
    setBookingSubmitting(true);
    const res = await onSubmitMemberBooking({
      full_name: memberForm.full_name.trim(),
      email: memberForm.email.trim(),
      phone: memberForm.phone.trim(),
      address: memberForm.address.trim(),
      blood_group: memberForm.blood_group,
      emergency_contact: memberForm.emergency_contact.trim() || 'On File',
      plan_type: memberForm.plan_type,
      preferred_trainer_id: memberForm.preferred_trainer_id || null,
      preferred_start_date: memberForm.preferred_start_date || getTodayISO(),
      notes: memberForm.notes.trim(),
    });
    setBookingSubmitting(false);
    if (res.ok) {
      setBookingSuccess(res.message);
      setMemberForm({
        full_name: '',
        email: '',
        phone: '',
        address: '',
        blood_group: 'O+',
        emergency_contact: '',
        plan_type: '6_MONTHS',
        preferred_trainer_id: db.trainers[0]?.trainer_id || '',
        preferred_start_date: getTodayISO(),
        notes: '',
      });
    } else {
      setBookingError(res.message);
    }
  };

  const handleTrainerBookingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingSuccess(null);
    setBookingSubmitting(true);
    const res = await onSubmitTrainerBooking({
      full_name: trainerForm.full_name.trim(),
      email: trainerForm.email.trim(),
      phone: trainerForm.phone.trim(),
      specialty: trainerForm.specialty.trim(),
      blood_group: trainerForm.blood_group,
      shift_start: trainerForm.shift_start,
      shift_end: trainerForm.shift_end,
      max_capacity: Number(trainerForm.max_capacity) || 6,
      experience_notes: trainerForm.experience_notes.trim(),
    });
    setBookingSubmitting(false);
    if (res.ok) {
      setBookingSuccess(res.message);
      setTrainerForm({
        full_name: '',
        email: '',
        phone: '',
        specialty: '',
        blood_group: 'O+',
        shift_start: '06:00',
        shift_end: '14:00',
        max_capacity: 6,
        experience_notes: '',
      });
    } else {
      setBookingError(res.message);
    }
  };

  return (
    <div className="landing-page">
      {/* Top Bar (3-zone contract) */}
      <header className="landing-header">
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

        <nav className="landing-nav-links" aria-label="Landing navigation">
          <a href="#login-portal">Portal Login</a>
          <a href="#booking-portal">Book Membership</a>
          <a href="#facility-showcase">Training Programs</a>
          <a href="#membership-plans">6M &amp; 1Y Plans</a>
        </nav>

        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <a href="#booking-portal" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
            <CalendarCheck size={14} />
            Join / Book
          </a>
        </div>
      </header>

      {/* Split Login + Hero Panel */}
      <section id="login-portal" className="login-shell">
        <div className="login-form-panel">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
            Multi-Role Access · Member · Trainer · Administration
          </div>

          <h1 className="font-display" style={{ fontSize: '2.2rem', margin: '0 0 6px', lineHeight: 1.05 }}>
            WELCOME <span style={{ color: 'var(--accent-red)' }}>HOME</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', margin: '0 0 18px' }}>
            Choose your portal role below to access {db.settings.gymName}.
          </p>

          <div className="role-tabs" role="tablist" aria-label="Login Role">
            <button
              type="button"
              role="tab"
              aria-selected={role === 'member'}
              className={`role-tab-btn ${role === 'member' ? 'active' : ''}`}
              onClick={() => switchRole('member')}
            >
              <User size={14} />
              Member
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'trainer'}
              className={`role-tab-btn ${role === 'trainer' ? 'active' : ''}`}
              onClick={() => switchRole('trainer')}
            >
              <Dumbbell size={14} />
              Trainer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === 'admin'}
              className={`role-tab-btn ${role === 'admin' ? 'active' : ''}`}
              onClick={() => switchRole('admin')}
            >
              <Shield size={14} />
              Admin
            </button>
          </div>

          {role === 'member' && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label" style={{ marginBottom: 6 }}>
                Quick-Fill Member Account (Access code = Member ID)
              </div>
              <div className="filter-pills">
                {db.members.slice(0, 3).map((m) => (
                  <button
                    key={m.member_id}
                    type="button"
                    className={`pill-btn ${selectedAccountId === m.member_id ? 'active' : ''}`}
                    onClick={() => handleQuickPick(m.member_id, m.email)}
                  >
                    {m.member_id} · {m.full_name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {role === 'trainer' && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label" style={{ marginBottom: 6 }}>
                Quick-Fill Trainer Account (Access code = Trainer ID)
              </div>
              <div className="filter-pills">
                {db.trainers.slice(0, 3).map((t) => (
                  <button
                    key={t.trainer_id}
                    type="button"
                    className={`pill-btn ${selectedAccountId === t.trainer_id ? 'active' : ''}`}
                    onClick={() => handleQuickPick(t.trainer_id, t.email)}
                  >
                    {t.trainer_id} · {t.full_name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {role === 'admin' && adminStatus.loaded && !adminStatus.configured && (
            <div
              style={{
                background: 'rgba(59, 130, 246, 0.12)',
                border: '1px solid rgba(59, 130, 246, 0.32)',
                color: '#bfdbfe',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: '0.8rem',
                marginBottom: 14,
                lineHeight: 1.45,
              }}
            >
              <strong>First-Run Admin Setup:</strong> Create an administrator passcode (min 6 characters) below to claim Admin access for managing members, trainers, and bookings.
            </div>
          )}

          {error && (
            <div
              style={{
                background: 'var(--accent-red-soft)',
                border: '1px solid rgba(225,29,42,0.4)',
                color: '#fda4af',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: '0.82rem',
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-field">
              <label className="form-label">
                {role === 'member'
                  ? 'Member ID or Email'
                  : role === 'trainer'
                    ? 'Trainer ID or Email'
                    : 'Administrator Email'}
              </label>
              <input
                type="text"
                className="form-input"
                value={identifier}
                autoComplete="off"
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === 'admin' ? 'Enter administrator email' : 'Enter email or ID'}
              />
            </div>

            <div className="form-field">
              <label className="form-label">
                {role === 'admin' && !adminStatus.configured
                  ? 'Create Admin Passcode (min 6 chars)'
                  : role === 'admin'
                    ? 'Administrator Passcode'
                    : 'Access Code (Member/Trainer ID)'}
              </label>
              <input
                type="password"
                className="form-input"
                value={password}
                autoComplete="off"
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  role === 'admin' && !adminStatus.configured
                    ? 'Choose a strong passcode'
                    : 'Enter passcode or ID'
                }
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="btn btn-primary"
              style={{ marginTop: 4, padding: '12px 16px' }}
            >
              <Lock size={16} />
              {role === 'admin' && !adminStatus.configured
                ? 'Claim Passcode & Sign In as Admin'
                : `Sign In as ${role === 'admin' ? 'Administration' : role === 'trainer' ? 'Trainer' : 'Member'}`}
              <ArrowRight size={16} />
            </button>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              {role === 'member'
                ? 'View profile, blood group, 6M/1Y expiry & timings'
                : role === 'trainer'
                  ? 'Member roster view, timings & gate check-in'
                  : 'Admin-only member/trainer roster management & bookings approval'}
            </span>
          </div>
        </div>

        {/* Right Hero Panel */}
        <div className="login-hero-panel">
          <img
            src="/images/hero-gym.jpg"
            alt="Athlete training with barbell at Fitness Home"
            className="hero-bg-img"
          />
          <div className="hero-bg-scrim" />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: '0.78rem', color: '#fda4af', fontWeight: 600, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Award size={14} />
              Personalized 1-on-1 &amp; Semi-Private Coaching
            </div>
            <h2 className="font-display" style={{ fontSize: '2.45rem', margin: '0 0 10px', lineHeight: 1.06 }}>
              TRANSFORM YOUR <span style={{ color: 'var(--accent-red)' }}>TRAINING</span>
            </h2>
            <p
              style={{
                color: '#cbd5e1',
                fontSize: '0.94rem',
                maxWidth: 480,
                lineHeight: 1.6,
                margin: '0 0 22px',
              }}
            >
              Welcome to Fitness Home — custom strength programming, nutrition &amp; mobility coaching, and real-time member attendance, blood group safety, and 6-Month / 1-Year plan management.
            </p>
            <div className="hero-stats-grid">
              <div
                style={{
                  background: 'rgba(13,16,22,0.86)',
                  border: '1px solid var(--border-subtle)',
                  padding: 14,
                  borderRadius: 10,
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: 4 }}>
                  ACTIVE MEMBERS
                </div>
                <div className="font-display" style={{ fontSize: '1.5rem' }}>
                  {db.members.length}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(13,16,22,0.86)',
                  border: '1px solid var(--border-subtle)',
                  padding: 14,
                  borderRadius: 10,
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: 4 }}>
                  EXPERT TRAINERS
                </div>
                <div className="font-display" style={{ fontSize: '1.5rem', color: 'var(--accent-green)' }}>
                  {db.trainers.length}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(13,16,22,0.86)',
                  border: '1px solid var(--border-subtle)',
                  padding: 14,
                  borderRadius: 10,
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: 4 }}>
                  PLAN OPTIONS
                </div>
                <div className="font-display" style={{ fontSize: '1.5rem', color: 'var(--accent-red)' }}>
                  6M / 1Y
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Member & Trainer Booking Section */}
      <section id="booking-portal" className="booking-section">
        <div className="card" style={{ padding: 24 }}>
          <div className="card-header" style={{ marginBottom: 16 }}>
            <div>
              <h2 className="page-heading" style={{ fontSize: '1.6rem' }}>
                BOOK YOUR <span>MEMBERSHIP OR COACHING ROLE</span>
              </h2>
              <p className="page-subtitle">
                Submit your booking details below. Applications are saved directly to our Supabase backend for Administrator review and onboarding.
              </p>
            </div>
            <div className="filter-pills">
              <button
                type="button"
                className={`pill-btn ${bookingType === 'member' ? 'active' : ''}`}
                onClick={() => {
                  setBookingType('member');
                  setBookingError(null);
                  setBookingSuccess(null);
                }}
              >
                <UserPlus size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Book as Member
              </button>
              <button
                type="button"
                className={`pill-btn ${bookingType === 'trainer' ? 'active' : ''}`}
                onClick={() => {
                  setBookingType('trainer');
                  setBookingError(null);
                  setBookingSuccess(null);
                }}
              >
                <Dumbbell size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Apply as Trainer
              </button>
            </div>
          </div>

          {!supabaseConnected && (
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                color: '#fcd34d',
                padding: '10px 14px',
                borderRadius: 8,
                fontSize: '0.8rem',
                marginBottom: 14,
              }}
            >
              Supabase tables are not initialized yet — bookings will be queued locally until the Admin runs <code className="font-mono">supabase/schema.sql</code> in Supabase SQL Editor.
            </div>
          )}

          {bookingSuccess && (
            <div
              style={{
                background: 'rgba(34, 197, 94, 0.12)',
                border: '1px solid rgba(34, 197, 94, 0.35)',
                color: '#86efac',
                padding: '12px 14px',
                borderRadius: 8,
                fontSize: '0.84rem',
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <ShieldCheck size={16} />
              <span>{bookingSuccess}</span>
            </div>
          )}

          {bookingError && (
            <div
              style={{
                background: 'var(--accent-red-soft)',
                border: '1px solid rgba(225,29,42,0.4)',
                color: '#fda4af',
                padding: '12px 14px',
                borderRadius: 8,
                fontSize: '0.84rem',
                marginBottom: 16,
              }}
            >
              {bookingError}
            </div>
          )}

          {bookingType === 'member' ? (
            <form onSubmit={handleMemberBookingSubmit} className="form-grid">
              <div className="form-field">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="form-input"
                  value={memberForm.full_name}
                  onChange={(e) => setMemberForm({ ...memberForm, full_name: e.target.value })}
                  placeholder="e.g. Jordan Blake"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Email Address *</label>
                <input
                  required
                  type="email"
                  className="form-input"
                  value={memberForm.email}
                  onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                  placeholder="jordan@mail.com"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Phone Number *</label>
                <input
                  required
                  className="form-input"
                  value={memberForm.phone}
                  onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                  placeholder="+1 (555) 234-5678"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Blood Group *</label>
                <select
                  className="form-select"
                  value={memberForm.blood_group}
                  onChange={(e) => setMemberForm({ ...memberForm, blood_group: e.target.value as BloodGroup })}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Residential Address *</label>
                <input
                  required
                  className="form-input"
                  value={memberForm.address}
                  onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })}
                  placeholder="Street, Apt/Suite, City"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Emergency Contact *</label>
                <input
                  required
                  className="form-input"
                  value={memberForm.emergency_contact}
                  onChange={(e) => setMemberForm({ ...memberForm, emergency_contact: e.target.value })}
                  placeholder="Name (+1 555-000-0000)"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Membership Plan *</label>
                <select
                  className="form-select"
                  value={memberForm.plan_type}
                  onChange={(e) => setMemberForm({ ...memberForm, plan_type: e.target.value as PlanType })}
                >
                  <option value="6_MONTHS">6 Months — $240</option>
                  <option value="1_YEAR">1 Year — $420</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Preferred Trainer</label>
                <select
                  className="form-select"
                  value={memberForm.preferred_trainer_id}
                  onChange={(e) => setMemberForm({ ...memberForm, preferred_trainer_id: e.target.value })}
                >
                  <option value="">No preference (Admin assigns)</option>
                  {db.trainers.map((t) => (
                    <option key={t.trainer_id} value={t.trainer_id}>
                      {t.full_name} — {t.specialty}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Preferred Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={memberForm.preferred_start_date}
                  onChange={(e) => setMemberForm({ ...memberForm, preferred_start_date: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Fitness Goals / Notes</label>
                <input
                  className="form-input"
                  value={memberForm.notes}
                  onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
                  placeholder="Strength training, mobility, weight goals..."
                />
              </div>
              <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={bookingSubmitting} className="btn btn-primary">
                  <CalendarCheck size={16} />
                  {bookingSubmitting ? 'Saving Booking...' : 'Submit Member Booking'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleTrainerBookingSubmit} className="form-grid">
              <div className="form-field">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="form-input"
                  value={trainerForm.full_name}
                  onChange={(e) => setTrainerForm({ ...trainerForm, full_name: e.target.value })}
                  placeholder="e.g. Lucas Rivera"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Email Address *</label>
                <input
                  required
                  type="email"
                  className="form-input"
                  value={trainerForm.email}
                  onChange={(e) => setTrainerForm({ ...trainerForm, email: e.target.value })}
                  placeholder="coach@mail.com"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Phone Number *</label>
                <input
                  required
                  className="form-input"
                  value={trainerForm.phone}
                  onChange={(e) => setTrainerForm({ ...trainerForm, phone: e.target.value })}
                  placeholder="+1 (555) 401-9900"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Coaching Specialty *</label>
                <input
                  required
                  className="form-input"
                  value={trainerForm.specialty}
                  onChange={(e) => setTrainerForm({ ...trainerForm, specialty: e.target.value })}
                  placeholder="Strength & Conditioning, HIIT..."
                />
              </div>
              <div className="form-field">
                <label className="form-label">Blood Group *</label>
                <select
                  className="form-select"
                  value={trainerForm.blood_group}
                  onChange={(e) => setTrainerForm({ ...trainerForm, blood_group: e.target.value as BloodGroup })}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Max Client Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="form-input"
                  value={trainerForm.max_capacity}
                  onChange={(e) => setTrainerForm({ ...trainerForm, max_capacity: Number(e.target.value) })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Preferred Shift Start</label>
                <input
                  type="time"
                  className="form-input"
                  value={trainerForm.shift_start}
                  onChange={(e) => setTrainerForm({ ...trainerForm, shift_start: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Preferred Shift End</label>
                <input
                  type="time"
                  className="form-input"
                  value={trainerForm.shift_end}
                  onChange={(e) => setTrainerForm({ ...trainerForm, shift_end: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Certifications &amp; Experience</label>
                <input
                  className="form-input"
                  value={trainerForm.experience_notes}
                  onChange={(e) => setTrainerForm({ ...trainerForm, experience_notes: e.target.value })}
                  placeholder="NSCA-CSCS, Olympic lifting background, years coaching..."
                />
              </div>
              <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={bookingSubmitting} className="btn btn-primary">
                  <Dumbbell size={16} />
                  {bookingSubmitting ? 'Submitting Application...' : 'Submit Trainer Application'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Facility Photo Showcase */}
      <section id="facility-showcase" className="showcase-section">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="page-heading" style={{ fontSize: '1.75rem' }}>
              INSIDE <span>FITNESS HOME</span>
            </h2>
            <p className="page-subtitle">
              Strength, functional movement, 1-on-1 personal training, and performance tracking under one roof.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Users size={14} color="var(--accent-red)" /> 1-on-1 &amp; Semi-Private
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} color="var(--accent-green)" /> Live In/Out Timings
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} color="var(--accent-red)" /> Blood Group Safety
            </span>
          </div>
        </div>

        <div className="showcase-grid">
          <div className="showcase-card">
            <div className="showcase-img-wrap">
              <img src="/images/trainer-coaching.jpg" alt="1-on-1 Personal Trainer Consultation" />
              <div className="showcase-img-overlay" />
              <span className="badge badge-red" style={{ position: 'absolute', bottom: 12, left: 14 }}>
                Personal Coaching
              </span>
            </div>
            <div className="showcase-body">
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>1-on-1 &amp; Semi-Private Training</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Dedicated coaches track every member’s posture, progressive overload, attendance timings, and recovery goals.
              </p>
            </div>
          </div>

          <div className="showcase-card">
            <div className="showcase-img-wrap">
              <img src="/images/strength-floor.jpg" alt="Strength and Barbell Training Floor" />
              <div className="showcase-img-overlay" />
              <span className="badge badge-green" style={{ position: 'absolute', bottom: 12, left: 14 }}>
                Strength &amp; Conditioning
              </span>
            </div>
            <div className="showcase-body">
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>Strength &amp; Functional Floor</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Olympic lifting platforms, functional rigs, and real-time floor occupancy assertions for safe training.
              </p>
            </div>
          </div>

          <div className="showcase-card">
            <div className="showcase-img-wrap">
              <img src="/images/dumbbell-zone.jpg" alt="Dumbbell and Mobility Studio" />
              <div className="showcase-img-overlay" />
              <span className="badge badge-blue" style={{ position: 'absolute', bottom: 12, left: 14 }}>
                Mobility &amp; Nutrition
              </span>
            </div>
            <div className="showcase-body">
              <h3 style={{ margin: '0 0 6px', fontSize: '1.02rem' }}>Performance &amp; Nutrition Lab</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Holistic programming combining metabolic conditioning, injury prevention, and medical blood-group safety profiles.
              </p>
            </div>
          </div>
        </div>

        {/* Membership Plans Preview Strip */}
        <div id="membership-plans" className="grid-2" style={{ marginTop: 22, marginBottom: 0 }}>
          {Object.values(PLAN_CATALOG).map((plan) => (
            <div
              key={plan.code}
              className="card"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}
            >
              <div>
                <span className={`badge ${plan.code === '1_YEAR' ? 'badge-red' : 'badge-blue'}`}>
                  {plan.shortLabel} Plan
                </span>
                <h3 className="font-display" style={{ fontSize: '1.35rem', margin: '8px 0 4px' }}>
                  {plan.label}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {plan.perks.slice(0, 2).map((p) => (
                    <span key={p} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Check size={13} color="#22c55e" /> {p}
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="font-display" style={{ fontSize: '2rem', color: plan.code === '1_YEAR' ? 'var(--accent-red)' : '#fff' }}>
                  ${plan.fee}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {plan.months} Months Full Access
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
