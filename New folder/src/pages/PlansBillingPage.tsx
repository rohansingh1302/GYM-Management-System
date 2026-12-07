import { Check, CreditCard, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { PLAN_CATALOG } from '../data/dbmsSeed';
import type { GymDatabase, PlanType } from '../types/gym';

interface PlansBillingPageProps {
  db: GymDatabase;
  isAdmin: boolean;
  onRenewMember: (memberId: string, planType: PlanType) => void;
  onDeleteMember?: (memberId: string) => void;
}

export function PlansBillingPage({ db, isAdmin, onRenewMember, onDeleteMember }: PlansBillingPageProps) {
  const memberMap = Object.fromEntries(db.members.map((m) => [m.member_id, m]));
  const sixMSubs = db.members.filter((m) => m.plan_type === '6_MONTHS');
  const oneYSubs = db.members.filter((m) => m.plan_type === '1_YEAR');
  const renewalQueue = db.members.filter((m) => m.status === 'Expired' || m.status === 'Expiring Soon');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            PLANS &amp; <span>BILLING</span>
          </h1>
          <p className="page-subtitle">
            Memberships are strictly constrained to <strong>6-Month</strong> or <strong>1-Year</strong> durations via{' '}
            <code className="font-mono">ast_valid_plan_duration</code>.
          </p>
        </div>
        <span className="badge badge-green" style={{ padding: '8px 14px' }}>
          <ShieldCheck size={14} />
          Auto-Invoicing Trigger Active
        </span>
      </div>

      <div className="grid-2">
        {Object.values(PLAN_CATALOG).map((plan) => {
          const isYearly = plan.code === '1_YEAR';
          const count = isYearly ? oneYSubs.length : sixMSubs.length;
          const revenue = db.payments
            .filter((p) => p.plan_type === plan.code)
            .reduce((sum, p) => sum + Number(p.amount || 0), 0);
          return (
            <div
              key={plan.code}
              className="card"
              style={{
                borderColor: isYearly ? 'rgba(225,29,42,0.5)' : 'var(--border-subtle)',
                background: isYearly
                  ? 'linear-gradient(155deg, rgba(225,29,42,0.12), var(--bg-card) 55%)'
                  : 'var(--bg-card)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className={`badge ${isYearly ? 'badge-red' : 'badge-blue'}`}>{plan.code}</span>
                <span className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {count} Active Subscribers
                </span>
              </div>
              <h2 className="font-display" style={{ fontSize: '1.55rem', margin: '0 0 6px' }}>
                {plan.label}
              </h2>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 16 }}>
                <span className="font-display" style={{ fontSize: '2.2rem', color: isYearly ? 'var(--accent-red)' : '#fff' }}>
                  ${plan.fee}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                  / {plan.months} months (${(plan.fee / plan.months).toFixed(2)}/mo)
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                {plan.perks.map((perk) => (
                  <div key={perk} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    <Check size={15} color="#22c55e" />
                    {perk}
                  </div>
                ))}
              </div>
              <div
                style={{
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>Total Plan Revenue Collected</span>
                <strong className="font-mono" style={{ color: '#4ade80' }}>
                  ${revenue.toLocaleString()}
                </strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Renewals & Expired Cleanup (Admin Only) */}
      {isAdmin && renewalQueue.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h2 className="card-title">
              <RefreshCw size={16} color="var(--accent-amber)" />
              Renewals &amp; Expired Plans ({renewalQueue.length})
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {renewalQueue.map((m) => (
              <div
                key={m.member_id}
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{m.full_name}</div>
                    <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {m.member_id} · Exp: {m.expiry_date}
                    </div>
                  </div>
                  <span className={`badge ${m.status === 'Expired' ? 'badge-red' : 'badge-amber'}`}>
                    {m.status}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onRenewMember(m.member_id, '6_MONTHS')}
                  >
                    Renew 6M ($240)
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onRenewMember(m.member_id, '1_YEAR')}
                  >
                    Renew 1Y ($420)
                  </button>
                  {m.status === 'Expired' && onDeleteMember && (
                    <button
                      className="btn btn-danger btn-sm"
                      title="Remove expired member"
                      onClick={() => onDeleteMember(m.member_id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Ledger */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="card-title">
            <CreditCard size={17} color="var(--accent-red)" />
            Automated Billing &amp; Invoice Ledger
          </h2>
          <span className="badge badge-slate font-mono">{db.payments.length} Transactions</span>
        </div>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Member</th>
                <th>Plan Tier</th>
                <th>Amount</th>
                <th>Payment Date</th>
                <th>Method</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {db.payments.map((p) => {
                const m = memberMap[p.member_id];
                return (
                  <tr key={p.payment_id}>
                    <td className="font-mono">{p.payment_id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m?.full_name || p.member_id}</div>
                      <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {p.member_id}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${p.plan_type === '1_YEAR' ? 'badge-blue' : 'badge-slate'}`}>
                        {PLAN_CATALOG[p.plan_type]?.shortLabel || p.plan_type}
                      </span>
                    </td>
                    <td className="font-mono" style={{ fontWeight: 700 }}>
                      ${p.amount}
                    </td>
                    <td className="font-mono">{p.payment_date}</td>
                    <td>{p.method}</td>
                    <td>
                      <span className="badge badge-green">{p.status}</span>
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
