import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Check,
  Clock,
  Dumbbell,
  Lock,
  Shield,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { PLAN_CATALOG } from '../data/dbmsSeed';

export function LoginView({ db, onLogin }) {
  const [role, setRole] = useState('admin'); // 'member' | 'trainer' | 'admin'
  const [selectedAccountId, setSelectedAccountId] = useState('ADMIN');
  const [identifier, setIdentifier] = useState(db.settings.adminEmail);
  const [password, setPassword] = useState('••••••••••••');
  const [error, setError] = useState('');

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setError('');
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
      setIdentifier(db.settings.adminEmail);
    }
  };

  const handleQuickPick = (id, email) => {
    setSelectedAccountId(id);
    setIdentifier(email);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your email/ID and password.');
      return;
    }

    const q = identifier.trim().toLowerCase();

    if (role === 'member') {
      const matched =
        db.members.find(
          (m) =>
            m.member_id.toLowerCase() === q ||
            m.email.toLowerCase() === q ||
            m.member_id === selectedAccountId
        ) || db.members[0];
      if (!matched) {
        setError('Member account not found.');
        return;
      }
      onLogin({ role: 'member', id: matched.member_id, name: matched.full_name, email: matched.email });
      return;
    }

    if (role === 'trainer') {
      const matched =
        db.trainers.find(
          (t) =>
            t.trainer_id.toLowerCase() === q ||
            t.email.toLowerCase() === q ||
            t.trainer_id === selectedAccountId
        ) || db.trainers[0];
      if (!matched) {
        setError('Trainer account not found.');
        return;
      }
      onLogin({ role: 'trainer', id: matched.trainer_id, name: matched.full_name, email: matched.email });
      return;
    }

    onLogin({
      role: 'admin',
      id: 'ADMIN-01',
      name: db.settings.adminName,
      email: db.settings.adminEmail,
    });
  };

  return (
    <div className="landing-page">
      {/* Top Landing Header */}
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
          <a href="#facility-showcase">Training Programs</a>
          <a href="#membership-plans">6M &amp; 1Y Plans</a>
        </nav>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => switchRole('trainer')}
          >
            Trainer Login
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => switchRole('member')}
          >
            Member Login
          </button>
        </div>
      </header>

      {/* Split WELCOME HOME Login + Full-Bleed Gym Hero Image */}
      <section id="login-portal" className="login-shell">
        <div className="login-form-panel">
          <div className="badge badge-red" style={{ alignSelf: 'flex-start', marginBottom: 12 }}>
            <ShieldCheck size={13} />
            Multi-Role Access • Member • Trainer • Administration
          </div>

          <h1 className="font-display" style={{ fontSize: '2.2rem', margin: '0 0 6px', lineHeight: 1.05 }}>
            WELCOME <span style={{ color: 'var(--accent-red)' }}>HOME</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', margin: '0 0 18px' }}>
            Choose your portal role below to access {db.settings.gymName}.
          </p>

          {/* 3 Role Tabs */}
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

          {/* Quick Account Picker for the Selected Role */}
          {role === 'member' && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label" style={{ marginBottom: 6 }}>Select Demo Member Account</div>
              <div className="filter-pills">
                {db.members.slice(0, 3).map((m) => (
                  <button
                    key={m.member_id}
                    type="button"
                    className={`pill-btn ${selectedAccountId === m.member_id ? 'active' : ''}`}
                    onClick={() => handleQuickPick(m.member_id, m.email)}
                  >
                    {m.member_id} • {m.full_name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {role === 'trainer' && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label" style={{ marginBottom: 6 }}>Select Demo Trainer Account</div>
              <div className="filter-pills">
                {db.trainers.slice(0, 3).map((t) => (
                  <button
                    key={t.trainer_id}
                    type="button"
                    className={`pill-btn ${selectedAccountId === t.trainer_id ? 'active' : ''}`}
                    onClick={() => handleQuickPick(t.trainer_id, t.email)}
                  >
                    {t.trainer_id} • {t.full_name.split(' ')[0]}
                  </button>
                ))}
              </div>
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
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter email or ID"
              />
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4, padding: '12px 16px' }}>
              <Lock size={16} />
              Sign In as {role === 'admin' ? 'Administration' : role === 'trainer' ? 'Trainer' : 'Member'}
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
                  ? 'Full member data table: basic info, timings & expiry'
                  : 'Complete access to Members, Trainers & DBMS Engine'}
            </span>
          </div>
        </div>

        {/* Right: Real Gym Hero Photo Panel */}
        <div className="login-hero-panel">
          <img
            src="/images/hero-gym.jpg"
            alt="Athlete training with barbell at Fitness Home"
            className="hero-bg-img"
          />
          <div className="hero-bg-scrim" />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <div className="badge badge-red" style={{ marginBottom: 14 }}>
              <Award size={13} />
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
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

      {/* Pre-Dashboard Image Gallery: Programs & Facility Showcase */}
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
          <div style={{ display: 'flex', gap: 14, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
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
              <span
                className="badge badge-red"
                style={{ position: 'absolute', bottom: 12, left: 14 }}
              >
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
              <span
                className="badge badge-green"
                style={{ position: 'absolute', bottom: 12, left: 14 }}
              >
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
              <span
                className="badge badge-blue"
                style={{ position: 'absolute', bottom: 12, left: 14 }}
              >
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
