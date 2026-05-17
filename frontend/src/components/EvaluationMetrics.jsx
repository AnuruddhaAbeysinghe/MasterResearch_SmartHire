import React, { useState, useEffect } from 'react';
import { BarChart3, RefreshCw, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { API_URL, getHeaders } from '../config';

const EvaluationMetrics = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/eval/metrics`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success) setReport(data.data);
      else throw new Error(data.error || 'Evaluation failed');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="card animate-fade-up" style={{ padding: '1.5rem', background: 'var(--bg-surface)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: 'var(--r-md)',
            background: 'var(--primary-subtle)', border: '1px solid rgba(26,92,56,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <BarChart3 size={18} color="var(--primary)" />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800 }}>NLP Parsing Accuracy Metrics (F1 Score)</h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              NLTK NLP Extraction Pipeline vs Ground Truth Labeled Fixtures
            </p>
          </div>
        </div>
        <button 
          className="btn-outline" 
          type="button" 
          onClick={load} 
          disabled={loading} 
          style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.85rem' }}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Run NLP Evaluation
        </button>
      </div>

      {error && (
        <div style={{ 
          display: 'flex', alignItems: 'center', gap: '0.5rem', 
          padding: '0.75rem 1rem', borderRadius: 'var(--r-md)', 
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
          color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1rem'
        }}>
          <ShieldAlert size={16} />
          <span>Error loading evaluation: {error}</span>
        </div>
      )}

      {report && (
        <>
          {/* Main 4-column metric grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            
            {/* Name Card */}
            <div className="card card-lift" style={{ padding: '1.25rem', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Name F1 Score
              </p>
              <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>{(report.name.f1 * 100).toFixed(1)}%</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                P {(report.name.precision * 100).toFixed(1)}% · R {(report.name.recall * 100).toFixed(1)}%
              </p>
            </div>

            {/* Skills Card */}
            <div className="card card-lift" style={{ padding: '1.25rem', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Skills F1 Score
              </p>
              <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>{(report.skills.f1 * 100).toFixed(1)}%</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                P {(report.skills.precision * 100).toFixed(1)}% · R {(report.skills.recall * 100).toFixed(1)}%
              </p>
            </div>

            {/* Education Card */}
            <div className="card card-lift" style={{ padding: '1.25rem', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Education F1 Score
              </p>
              <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>{(report.education.f1 * 100).toFixed(1)}%</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                P {(report.education.precision * 100).toFixed(1)}% · R {(report.education.recall * 100).toFixed(1)}%
              </p>
            </div>

            {/* Macro aggregate Card */}
            <div className="card card-lift" style={{ 
              padding: '1.25rem', 
              background: 'linear-gradient(135deg, rgba(26,92,56,0.1), rgba(34,197,94,0.1))',
              border: '1px solid rgba(34,197,94,0.3)',
              boxShadow: '0 8px 24px rgba(34,197,94,0.05)'
            }}>
              <p style={{ fontSize: '0.72rem', fontWeight: '800', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                Overall NLP Macro F1
              </p>
              <p style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary)' }}>{(report.macroF1 * 100).toFixed(1)}%</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.35rem', fontWeight: '600' }}>
                Mean accuracy of core NLP tasks
              </p>
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
            Per-sample details ({report.samples} fixtures)
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {report.perSample.map(s => (
              <div key={s.id} className="card card-lift" style={{ 
                padding: '0.875rem 1.25rem', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                flexWrap: 'wrap', 
                gap: '1rem',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontWeight: '800', fontSize: '0.85rem', color: 'var(--text-primary)' }}>{s.id}</span>
                  <div style={{ width: '1px', height: '16px', background: 'var(--border)' }}></div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    Email: {s.emailCorrect ? <span style={{ color: 'var(--success)' }}>Correct ✓</span> : <span style={{ color: 'var(--danger)' }}>Failed ✗</span>}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    Exp Match: {s.experienceCorrect ? <span style={{ color: 'var(--success)' }}>Correct ✓</span> : <span style={{ color: 'var(--danger)' }}>Mismatch ✗</span>}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-green" style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>
                    Name F1: <strong>{(s.name.f1 * 100).toFixed(0)}%</strong>
                  </span>
                  <span className="badge badge-green" style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>
                    Skills F1: <strong>{(s.skills.f1 * 100).toFixed(0)}%</strong>
                  </span>
                  <span className="badge badge-green" style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem' }}>
                    Education F1: <strong>{(s.education.f1 * 100).toFixed(0)}%</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default EvaluationMetrics;
