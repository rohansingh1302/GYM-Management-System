import React, { useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  CreditCard,
  Database,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { LoginView } from './components/LoginView';
import {
  dbCheckInMember,
  dbCheckOutLog,
  dbDeleteMember,
  dbInsertMember,
  dbInsertTrainer,
  dbUpdateMember,
  loadInitialDB,
  resetDB,
  saveDB,
} from './db/dbmsEngine';
import { AttendancePage } from './pages/AttendancePage';
import { DashboardPage } from './pages/DashboardPage';
import { DbmsEnginePage } from './pages/DbmsEnginePage';
import { MemberPortalPage } from './pages/MemberPortalPage';
import { MembersPage } from './pages/MembersPage';
import { PlansBillingPage } from './pages/PlansBillingPage';
import { SettingsPage } from './pages/SettingsPage';
import { TrainerAccessPage } from './pages/TrainerAccessPage';
import { TrainersPage } from './pages/TrainersPage';

const ADMIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'attendance', label: 'Attendance & Timings', icon: Clock },
  { id: 'trainers', label: 'Trainers & Shifts', icon: Dumbbell },
  { id: 'plans', label: 'Plans & Billing', icon: CreditCard },
  { id: 'dbms', label: 'DBMS Engine', icon: Database },
  { id: 'settings', label: 'Profile & Config', icon: Settings },
];

const TRAINER_NAV = [
  { id: 'trainer_access', label: 'Members Data Table', icon: Users },
  { id: 'attendance', label: 'Floor Check-In / Out', icon: Clock },
];

const MEMBER_NAV = [
  { id: 'member_portal', label: 'My Profile & Timings', icon: User },
  { id: 'plans', label: '6M & 1Y Plans', icon: CreditCard },
];

export default function App() {
  const [db, setDb] = useState(() => loadInitialDB());
  const [session, setSession] = useState(null); // { role: 'member'|'trainer'|'admin', id, name, email }
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveDB(db);
  }, [db]);

  const notify = (message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [{ id, message, type }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const handleLogin = (nextSession) => {
    setSession(nextSession);
    if (nextSession.role === 'trainer') {
      setActivePage('trainer_access');
    } else if (nextSession.role === 'member') {
      setActivePage('member_portal');
    } else {
      setActivePage('dashboard');
    }
    notify(`Signed in as ${nextSession.name} (${nextSession.role.toUpperCase()}).`);
  };

  const handleLogout = () => {
    setSession(null);
    setSidebarOpen(false);
  };

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    setSidebarOpen(false);
  };

  const handleAddMember = (payload) => {
    const res = dbInsertMember(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return false;
    }
    notify(`COMMITTED: ${res.member.member_id} (${res.member.full_name}) enrolled & invoiced $${res.payment.amount}.`);
    return true;
  };

  const handleRenewMember = (memberId, planType) => {
    const res = dbUpdateMember(db, memberId, { renewPlanType: planType });
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    notify(`RENEWED: ${memberId} extended to ${res.member.expiry_date}.`);
  };

  const handleDeleteMember = (memberId) => {
    const res = dbDeleteMember(db, memberId);
    setDb(res.db);
    if (res.ok) notify(`Archived member ${memberId}.`);
  };

  const handleCheckIn = (payload) => {
    const res = dbCheckInMember(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    notify(`CHECKED IN: ${res.log.member_id} at ${res.log.check_in_time} (${res.log.zone}).`);
  };

  const handleCheckOut = (logId, customExitTime) => {
    const res = dbCheckOutLog(db, logId, customExitTime);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    notify(`CHECKED OUT: ${res.log.log_id} closed (${res.log.duration_minutes} mins recorded).`);
  };

  const handleAddTrainer = (payload) => {
    const res = dbInsertTrainer(db, payload);
    setDb(res.db);
    if (!res.ok) {
      notify(res.error, 'error');
      return false;
    }
    notify(`REGISTERED: ${res.trainer.trainer_id} (${res.trainer.full_name}).`);
    return true;
  };

  const handleToggleTrainerStatus = (trainerId) => {
    setDb((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.trainer_id === trainerId
          ? { ...t, status: t.status === 'On Duty' ? 'Off Shift' : 'On Duty' }
          : t
      ),
    }));
    notify(`Updated shift status for ${trainerId}.`);
  };

  const handleRunViolationTest = (scenario) => {
    if (scenario === 'INVALID_PLAN') {
      const res = dbInsertMember(db, {
        full_name: 'Test Violation',
        email: 'test@mail.com',
        phone: '+1 555-000-0000',
        address: '100 Test Street, Metro',
        blood_group: 'O+',
        plan_type: '3_MONTHS',
      });
      setDb(res.db);
      notify(res.error, 'error');
    } else if (scenario === 'EXPIRED_CHECKIN') {
      const expiredMember = db.members.find((m) => m.status === 'Expired') || { member_id: 'MEM-1006' };
      const res = dbCheckInMember(db, { member_id: expiredMember.member_id, zone: 'Strength Floor' });
      setDb(res.db);
      notify(res.error || 'Expired check-in blocked.', 'error');
    } else if (scenario === 'DOUBLE_CHECKIN') {
      const openLog = db.attendance.find((a) => a.check_out_time === null);
      if (!openLog) {
        notify('Check in a member first to test duplicate check-in assertion.', 'error');
        return;
      }
      const res = dbCheckInMember(db, { member_id: openLog.member_id, zone: 'Cardio Deck' });
      setDb(res.db);
      notify(res.error, 'error');
    } else if (scenario === 'INVALID_CHECKOUT') {
      const openLog = db.attendance.find((a) => a.check_out_time === null);
      if (!openLog) {
        notify('Need an active Inside log to test exit-before-entry assertion.', 'error');
        return;
      }
      const res = dbCheckOutLog(db, openLog.log_id, '00:01');
      setDb(res.db);
      notify(res.error, 'error');
    }
  };

  const handleSaveSettings = (nextSettings) => {
    setDb((prev) => ({ ...prev, settings: nextSettings }));
    notify('Gym & assertion configuration saved.');
  };

  const handleResetDb = () => {
    const fresh = resetDB();
    setDb(fresh);
    notify('Database restored to initial sample records.');
  };

  if (!session) {
    return (
      <>
        {toasts.length > 0 && (
          <div className="toast-stack" role="status" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : ''}`}>
                <div style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>{t.message}</div>
                <button
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <LoginView db={db} onLogin={handleLogin} />
      </>
    );
  }

  const insideCount = db.attendance.filter((a) => a.check_out_time === null).length;
  const navItems =
    session.role === 'trainer'
      ? TRAINER_NAV
      : session.role === 'member'
        ? MEMBER_NAV
        : ADMIN_NAV;
  const activeNavObj = navItems.find((n) => n.id === activePage) || navItems[0];

  const mobileQuickNav =
    session.role === 'admin'
      ? [
          { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { id: 'members', label: 'Members', icon: Users },
          { id: 'attendance', label: 'Gate', icon: Clock },
          { id: 'trainers', label: 'Trainers', icon: Dumbbell },
          { id: 'dbms', label: 'DBMS', icon: Database },
        ]
      : navItems;

  return (
    <div className="app-shell">
      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type === 'error' ? 'error' : ''}`}>
              <div style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>{t.message}</div>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mobile / Tablet Drawer Overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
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
          <button
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">
            {session.role === 'admin'
              ? 'Administration'
              : session.role === 'trainer'
                ? 'Trainer Axis'
                : 'Member Portal'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const badgeVal =
              item.id === 'members'
                ? db.members.length
                : item.id === 'attendance'
                  ? insideCount
                  : item.id === 'trainers'
                    ? db.trainers.length
                    : null;
            return (
              <button
                key={item.id}
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {badgeVal !== null && <span className="nav-badge">{badgeVal}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Gym Photo Card matching Reference */}
        <div className="sidebar-promo" style={{ padding: 0 }}>
          <img
            src="/images/hero-gym.jpg"
            alt="Fitness Home Training Floor"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.35,
            }}
          />
          <div style={{ position: 'relative', zIndex: 2, padding: 14 }}>
            <div className="promo-tag">
              <span className="promo-dot" />
              {session.role.toUpperCase()} SESSION
            </div>
            <div className="promo-title">
              FITNESS <span>HOME</span>
            </div>
            <div className="promo-meta">
              {session.name} • Floor: {insideCount}/{db.settings.maxFloorCapacity}
            </div>
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: 10 }}
              onClick={handleLogout}
            >
              <LogOut size={13} />
              Switch Role / Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-kicker">
                {db.settings.gymName} • {session.role.toUpperCase()}
              </span>
              <span className="topbar-title">
                {activeNavObj.label.toUpperCase()} <span>CONSOLE</span>
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="dbms-status-pill">
              <ShieldCheck size={14} color="#22c55e" />
              <span>
                Signed in: <strong>{session.name}</strong>
              </span>
            </div>
            {session.role === 'admin' && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleNavigate('attendance')}
              >
                <Activity size={14} color="var(--accent-red)" />
                Gate ({insideCount})
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </header>

        <main className="main-content">
          {session.role === 'member' && activePage === 'member_portal' && (
            <MemberPortalPage
              db={db}
              memberId={session.id}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onRenewMember={handleRenewMember}
            />
          )}

          {session.role === 'trainer' && activePage === 'trainer_access' && (
            <TrainerAccessPage
              db={db}
              trainerId={session.id}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
            />
          )}

          {session.role === 'admin' && activePage === 'dashboard' && (
            <DashboardPage
              db={db}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              onNavigate={handleNavigate}
            />
          )}
          {session.role === 'admin' && activePage === 'members' && (
            <MembersPage
              db={db}
              onAddMember={handleAddMember}
              onRenewMember={handleRenewMember}
              onDeleteMember={handleDeleteMember}
            />
          )}
          {(session.role === 'admin' || session.role === 'trainer') && activePage === 'attendance' && (
            <AttendancePage db={db} onCheckIn={handleCheckIn} onCheckOut={handleCheckOut} />
          )}
          {session.role === 'admin' && activePage === 'trainers' && (
            <TrainersPage
              db={db}
              onAddTrainer={handleAddTrainer}
              onToggleTrainerStatus={handleToggleTrainerStatus}
            />
          )}
          {(session.role === 'admin' || session.role === 'member') && activePage === 'plans' && (
            <PlansBillingPage db={db} onRenewMember={handleRenewMember} />
          )}
          {session.role === 'admin' && activePage === 'dbms' && (
            <DbmsEnginePage db={db} onRunViolationTest={handleRunViolationTest} />
          )}
          {session.role === 'admin' && activePage === 'settings' && (
            <SettingsPage
              db={db}
              onSaveSettings={handleSaveSettings}
              onResetDb={handleResetDb}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Quick Nav (< 640px) */}
      <nav
        className="mobile-bottom-nav"
        style={{ gridTemplateColumns: `repeat(${mobileQuickNav.length}, 1fr)` }}
        aria-label="Mobile quick navigation"
      >
        {mobileQuickNav.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`mobile-nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigate(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
