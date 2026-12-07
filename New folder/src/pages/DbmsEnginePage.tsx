import { useMemo, useState } from 'react';
import { Database, Eye, Play, ShieldAlert, Terminal, Zap } from 'lucide-react';
import { SQL_DEFINITIONS } from '../data/dbmsSeed';
import { computeSqlViews } from '../db/dbmsEngine';
import type { GymDatabase } from '../types/gym';

interface DbmsEnginePageProps {
  db: GymDatabase;
  onRunViolationTest: (scenario: 'INVALID_PLAN' | 'EXPIRED_CHECKIN' | 'DOUBLE_CHECKIN' | 'INVALID_CHECKOUT') => void;
}

export function DbmsEnginePage({ db, onRunViolationTest }: DbmsEnginePageProps) {
  const [tab, setTab] = useState<'views' | 'triggers' | 'assertions'>('views');
  const [activeViewId, setActiveViewId] = useState(SQL_DEFINITIONS.views[0].id);

  const viewsData = useMemo(() => computeSqlViews(db), [db]) as Record<string, Record<string, unknown>[]>;
  const selectedViewDef =
    SQL_DEFINITIONS.views.find((v) => v.id === activeViewId) || SQL_DEFINITIONS.views[0];
  const selectedRows = viewsData[selectedViewDef.id] || [];
  const columns = selectedRows.length > 0 ? Object.keys(selectedRows[0]) : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-heading">
            DBMS ENGINE: <span>VIEWS, TRIGGERS &amp; ASSERTIONS</span>
          </h1>
          <p className="page-subtitle">
            Inspect live relational SQL Views, active Trigger definitions &amp; execution logs, and test Assertion rollbacks in real time.
          </p>
        </div>
        <div className="filter-pills">
          <button
            className={`pill-btn ${tab === 'views' ? 'active' : ''}`}
            onClick={() => setTab('views')}
          >
            SQL Views ({SQL_DEFINITIONS.views.length})
          </button>
          <button
            className={`pill-btn ${tab === 'triggers' ? 'active' : ''}`}
            onClick={() => setTab('triggers')}
          >
            Triggers &amp; Audit ({db.triggerLogs.length})
          </button>
          <button
            className={`pill-btn ${tab === 'assertions' ? 'active' : ''}`}
            onClick={() => setTab('assertions')}
          >
            Assertions &amp; Lab ({SQL_DEFINITIONS.assertions.length})
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE SQL VIEWS */}
      {tab === 'views' && (
        <div>
          <div className="filter-pills" style={{ marginBottom: 16 }}>
            {SQL_DEFINITIONS.views.map((v) => (
              <button
                key={v.id}
                className={`pill-btn ${activeViewId === v.id ? 'active' : ''}`}
                onClick={() => setActiveViewId(v.id)}
              >
                {v.name}
              </button>
            ))}
          </div>

          <div className="grid-aside" style={{ gridTemplateColumns: '1fr 1.35fr' }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Terminal size={16} color="var(--accent-red)" />
                  View Definition
                </h2>
                <span className="badge badge-blue">Virtual Table</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 0 }}>
                {selectedViewDef.description}
              </p>
              <pre className="sql-block">{selectedViewDef.sql}</pre>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <h2 className="card-title font-mono" style={{ fontSize: '0.88rem' }}>
                  <Eye size={16} color="var(--accent-green)" />
                  SELECT * FROM {selectedViewDef.name};
                </h2>
                <span className="badge badge-green">{selectedRows.length} rows</span>
              </div>
              <div className="table-wrap" style={{ border: 'none' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      {columns.map((col) => (
                        <th key={col}>{col.replace(/_/g, ' ')}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={Math.max(columns.length, 1)}
                          style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}
                        >
                          View returned 0 rows.
                        </td>
                      </tr>
                    ) : (
                      selectedRows.map((row, idx) => (
                        <tr key={idx}>
                          {columns.map((col) => (
                            <td
                              key={col}
                              className={
                                col.includes('id') || col.includes('date') || col.includes('time')
                                  ? 'font-mono'
                                  : ''
                              }
                            >
                              {String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TRIGGERS & LIVE AUDIT LOG */}
      {tab === 'triggers' && (
        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {SQL_DEFINITIONS.triggers.map((trg) => (
              <div key={trg.name} className="card">
                <div className="card-header">
                  <h3 className="card-title font-mono" style={{ fontSize: '0.88rem' }}>
                    <Zap size={15} color="var(--accent-red)" />
                    {trg.name}
                  </h3>
                  <span className="badge badge-amber">{trg.timing}</span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                  {trg.purpose}
                </p>
                <pre className="sql-block">{trg.sql}</pre>
              </div>
            ))}
          </div>

          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header">
              <h2 className="card-title">
                <Database size={16} color="var(--accent-green)" />
                Chronological Trigger Execution Log
              </h2>
              <span className="badge badge-slate">{db.triggerLogs.length} events</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 740, overflowY: 'auto' }}>
              {db.triggerLogs.map((log) => {
                const blocked = log.outcome === 'ROLLED BACK';
                return (
                  <div
                    key={log.audit_id}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 8,
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        {log.trigger_name}
                      </span>
                      <span className={`badge ${blocked ? 'badge-red' : 'badge-green'}`}>
                        {log.outcome}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 5 }}>
                      {log.detail}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {log.event_type} ON {log.table_name} · {log.timestamp}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ASSERTIONS & INTERACTIVE VIOLATION SIMULATOR */}
      {tab === 'assertions' && (
        <div>
          <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(225,29,42,0.4)' }}>
            <div className="card-header">
              <h2 className="card-title">
                <ShieldAlert size={18} color="var(--accent-red)" />
                Interactive Assertion Violation Lab
              </h2>
              <span className="badge badge-red">Live Constraint Tester</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 0, marginBottom: 14 }}>
              Click any scenario below to send an invalid SQL transaction to the DBMS engine and watch the Assertion roll it back and record the <code className="font-mono">SQLSTATE</code> error in the audit log.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button className="btn btn-secondary" onClick={() => onRunViolationTest('INVALID_PLAN')}>
                <Play size={14} color="var(--accent-red)" />
                Test 3-Month Plan (Should Block)
              </button>
              <button className="btn btn-secondary" onClick={() => onRunViolationTest('EXPIRED_CHECKIN')}>
                <Play size={14} color="var(--accent-red)" />
                Test Expired Member Check-In
              </button>
              <button className="btn btn-secondary" onClick={() => onRunViolationTest('DOUBLE_CHECKIN')}>
                <Play size={14} color="var(--accent-red)" />
                Test Double Check-In
              </button>
              <button className="btn btn-secondary" onClick={() => onRunViolationTest('INVALID_CHECKOUT')}>
                <Play size={14} color="var(--accent-red)" />
                Test Exit Before Entry Time
              </button>
            </div>
          </div>

          <div className="grid-2">
            {SQL_DEFINITIONS.assertions.map((ast) => (
              <div key={ast.name} className="card">
                <div className="card-header">
                  <h3 className="card-title font-mono" style={{ fontSize: '0.88rem' }}>
                    {ast.name}
                  </h3>
                  <span className="badge badge-slate">{ast.table}</span>
                </div>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                  {ast.description}
                </p>
                <pre className="sql-block">{ast.rule}</pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
