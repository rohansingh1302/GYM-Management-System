import { type FormEvent, useMemo, useState } from 'react';
import {
  CalendarCheck,
  Check,
  Clock,
  Droplet,
  Eye,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { BLOOD_GROUPS, PLAN_CATALOG } from '../data/dbmsSeed';
import { formatDuration, getTodayISO, type InsertMemberPayload } from '../db/dbmsEngine';
import type { GymDatabase, MemberBookingRecord, PlanType } from '../types/gym';

interface MembersPageProps {
  db: GymDatabase;
  isAdmin: boolean;
  onAddMember: (payload: InsertMemberPayload) => Promise<boolean> | boolean;
  onRenewMember: (memberId: string, planType: PlanType) => void;
  onDeleteMember: (memberId: string) => void;
  onRemoveExpiredMembers: () => void;
  onApproveMemberBooking: (booking: MemberBookingRecord) => void;
  onRejectMemberBooking: (bookingId: string) => void;
}

export function MembersPage({
  db,
  isAdmin,
  onAddMember,
  onRenewMember,
  onDeleteMember,
  onRemoveExpiredMembers,
  onApproveMemberBooking,
  onRejectMemberBooking,
}: MembersPageProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    blood_group: 'O+',
    emergency_contact: '',
    plan_type: '6_MONTHS',
    join_date: getTodayISO(),
    assigned_trainer_id: db.trainers[0]?.trainer_id || '',
    payment_method: 'Card',
  });

  const trainerMap = useMemo(
    () => Object.fromEntries(db.trainers.map((t) => [t.trainer_id, t])),
    [db.trainers]
  );

  const pendingBookings = useMemo(
    () => db.memberBookings.filter((b) => b.status === 'Pending'),
    [db.memberBookings]
  );

  const expiredCount = useMemo(
    () => db.members.filter((m) => m.status === 'Expired').length,
    [db.members]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.members.filter((m) => {
      const matchesFilter =
        filter === 'ALL' ||
        (filter === '6_MONTHS' && m.plan_type === '6_MONTHS') ||
        (filter === '1_YEAR' && m.plan_type === '1_YEAR') ||
        m.status === filter;
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        m.member_id.toLowerCase().includes(q) ||
        m.full_name.toLowerCase().includes(q) ||
        m.blood_group.toLowerCase().includes(q) ||
        m.address.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [db.members, search, filter]);

  const selectedMember = db.members.find((m) => m.member_id === selectedMemberId) || null;
  const selectedMemberAttendance = selectedMember
    ? db.attendance.filter((a) => a.member_id === selectedMember.member_id)
    : [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const ok = await onAddMember(form);
    if (ok) {
      setShowModal(false);
      setForm({
        full_name: '',
        email: '',
        phone: '',
        address: '',
        blood_group: 'O+',
        emergency_contact: '',
        plan_type: '6_MONTHS',
        join_date: getTodayISO(),
        assigned_trainer_id: db.trainers[0]?.trainer_id || '',
        payment_method: 'Card',
      });
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            MEMBER <span>DIRECTORY</span>
          </h1>
          <p className="page-subtitle">
            Admin-controlled member enrollment, expired plan removal, Supabase booking approvals, and 6-Month / 1-Year passes.
          </p>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {expiredCount > 0 && (
              <button className="btn btn-danger" onClick={onRemoveExpiredMembers}>
                <Trash2 size={15} />
                Remove Expired ({expiredCount})
              </button>
            )}
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <UserPlus size={16} />
              Add New Member
            </button>
          </div>
        )}
      </div>

      {/* Pending Member Bookings from Supabase (Admin Only) */}
      {isAdmin && pendingBookings.length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(245, 158, 11, 0.45)' }}>
          <div className="card-header">
            <h2 className="card-title">
              <CalendarCheck size={17} color="var(--accent-amber)" />
              Pending Member Bookings ({pendingBookings.length})
            </h2>
            <span className="badge badge-amber">Awaiting Admin Approval</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            {pendingBookings.map((b) => (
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
                    <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {b.email} · {b.phone}
                    </div>
                  </div>
                  <span className="badge badge-red">{b.blood_group}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Plan: <strong>{PLAN_CATALOG[b.plan_type]?.shortLabel}</strong> ($
                  {PLAN_CATALOG[b.plan_type]?.fee}) · Start:{' '}
                  <span className="font-mono">{b.preferred_start_date}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.address}</div>
                {b.notes && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Note: {b.notes}</div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    className="btn btn-success btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onApproveMemberBooking(b)}
                  >
                    <Check size={13} />
                    Approve &amp; Add Member
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => onRejectMemberBooking(b.id)}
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

      {/* Search & Filter Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            className="form-input"
            placeholder="Search ID, name, blood group, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {[
            { key: 'ALL', label: `All (${db.members.length})` },
            { key: 'Active', label: 'Active' },
            { key: 'Expiring Soon', label: 'Expiring Soon' },
            { key: 'Expired', label: `Expired (${expiredCount})` },
            { key: '6_MONTHS', label: '6 Months' },
            { key: '1_YEAR', label: '1 Year' },
          ].map((item) => (
            <button
              key={item.key}
              className={`pill-btn ${filter === item.key ? 'active' : ''}`}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Member ID</th>
                <th>Member Details</th>
                <th>Blood Group</th>
                <th>Address</th>
                <th>Plan (6M / 1Y)</th>
                <th>Expiry Date</th>
                <th>Trainer</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No members match your search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const statusBadge =
                    m.status === 'Active'
                      ? 'badge-green'
                      : m.status === 'Expiring Soon'
                        ? 'badge-amber'
                        : 'badge-red';
                  const isExpired = m.status === 'Expired';
                  return (
                    <tr key={m.member_id}>
                      <td className="font-mono" style={{ fontWeight: 600, color: '#fff' }}>
                        {m.member_id}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{m.full_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.phone}</div>
                      </td>
                      <td>
                        <span className="badge badge-red">
                          <Droplet size={11} />
                          {m.blood_group}
                        </span>
                      </td>
                      <td style={{ maxWidth: 210, color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {m.address}
                      </td>
                      <td>
                        <span className={`badge ${m.plan_type === '1_YEAR' ? 'badge-blue' : 'badge-slate'}`}>
                          {PLAN_CATALOG[m.plan_type]?.shortLabel} (${m.plan_fee})
                        </span>
                      </td>
                      <td className="font-mono" style={{ fontSize: '0.8rem' }}>
                        {m.expiry_date}
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>
                        {(m.assigned_trainer_id && trainerMap[m.assigned_trainer_id]?.full_name) || 'Unassigned'}
                      </td>
                      <td>
                        <span className={`badge ${statusBadge}`}>{m.status}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            title="Inspect Profile & Attendance Timings"
                            onClick={() => setSelectedMemberId(m.member_id)}
                          >
                            <Eye size={13} />
                            View
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                className="btn btn-ghost btn-sm"
                                title={`Quick Renew (${PLAN_CATALOG[m.plan_type]?.shortLabel})`}
                                onClick={() => onRenewMember(m.member_id, m.plan_type)}
                              >
                                <RefreshCw size={13} />
                              </button>
                              <button
                                className={isExpired ? 'btn btn-danger btn-sm' : 'btn btn-ghost btn-sm'}
                                title={isExpired ? 'Remove Expired Member' : 'Remove Member'}
                                onClick={() => onDeleteMember(m.member_id)}
                              >
                                <Trash2 size={13} color="#f87171" />
                                {isExpired && <span>Remove</span>}
                              </button>
                            </>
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

      {/* Add Member Modal (Admin Only) */}
      {isAdmin && showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h2 className="card-title font-display" style={{ fontSize: '1.35rem' }}>
                ENROLL NEW <span style={{ color: 'var(--accent-red)' }}>MEMBER</span>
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
                  placeholder="e.g. Jordan Blake"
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
                  placeholder="member@mail.com"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Phone *</label>
                <input
                  required
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 812-3099"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Blood Group *</label>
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
              <div className="form-field full">
                <label className="form-label">Residential Address *</label>
                <input
                  required
                  className="form-input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, Apt, City"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Emergency Contact</label>
                <input
                  className="form-input"
                  value={form.emergency_contact}
                  onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
                  placeholder="Name (+1 555-000-0000)"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Membership Plan * (6M or 1Y Only)</label>
                <select
                  className="form-select"
                  value={form.plan_type}
                  onChange={(e) => setForm({ ...form, plan_type: e.target.value })}
                >
                  <option value="6_MONTHS">6 Months — $240</option>
                  <option value="1_YEAR">1 Year — $420</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Assigned Trainer</label>
                <select
                  className="form-select"
                  value={form.assigned_trainer_id}
                  onChange={(e) => setForm({ ...form, assigned_trainer_id: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {db.trainers.map((t) => {
                    const load = db.members.filter((m) => m.assigned_trainer_id === t.trainer_id).length;
                    return (
                      <option key={t.trainer_id} value={t.trainer_id}>
                        {t.full_name} ({load}/{t.max_capacity})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Join Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.join_date}
                  onChange={(e) => setForm({ ...form, join_date: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Payment Method</label>
                <select
                  className="form-select"
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                >
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div className="form-field full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={15} />
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Detail Modal */}
      {selectedMember && (
        <div className="modal-backdrop" onClick={() => setSelectedMemberId(null)}>
          <div className="modal-card" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--accent-red)' }}>
                  {selectedMember.member_id}
                </div>
                <h2 className="font-display" style={{ fontSize: '1.6rem', margin: 0 }}>
                  {selectedMember.full_name}
                </h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedMemberId(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="grid-2" style={{ marginBottom: 16 }}>
              <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <div className="form-label" style={{ marginBottom: 8 }}>Medical &amp; Contact Record</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem' }}>
                  <div>
                    <Droplet size={14} color="var(--accent-red)" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Blood Group: <strong>{selectedMember.blood_group}</strong>
                  </div>
                  <div>
                    <Phone size={14} color="var(--text-muted)" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Phone: {selectedMember.phone}
                  </div>
                  <div>
                    <MapPin size={14} color="var(--text-muted)" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Address: {selectedMember.address}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    Emergency: {selectedMember.emergency_contact}
                  </div>
                </div>
              </div>
              <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                <div className="form-label" style={{ marginBottom: 8 }}>Subscription &amp; Trainer</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem' }}>
                  <div>
                    Plan: <strong>{PLAN_CATALOG[selectedMember.plan_type]?.label}</strong> (${selectedMember.plan_fee})
                  </div>
                  <div>
                    Joined: <span className="font-mono">{selectedMember.join_date}</span>
                  </div>
                  <div>
                    Expires: <span className="font-mono">{selectedMember.expiry_date}</span>
                  </div>
                  <div>
                    Trainer:{' '}
                    <strong>
                      {(selectedMember.assigned_trainer_id &&
                        trainerMap[selectedMember.assigned_trainer_id]?.full_name) ||
                        'Unassigned'}
                    </strong>
                  </div>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onRenewMember(selectedMember.member_id, '6_MONTHS')}
                    >
                      Renew +6M ($240)
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onRenewMember(selectedMember.member_id, '1_YEAR')}
                    >
                      Renew +1Y ($420)
                    </button>
                    {selectedMember.status === 'Expired' && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          onDeleteMember(selectedMember.member_id);
                          setSelectedMemberId(null);
                        }}
                      >
                        <Trash2 size={13} />
                        Remove Expired
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="form-label" style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} color="var(--accent-red)" />
              Member Entry &amp; Exit Timings History ({selectedMemberAttendance.length} visits)
            </div>
            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 500 }}>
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
                  {selectedMemberAttendance.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>
                        No check-in/out records logged yet.
                      </td>
                    </tr>
                  ) : (
                    selectedMemberAttendance.map((a) => (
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
