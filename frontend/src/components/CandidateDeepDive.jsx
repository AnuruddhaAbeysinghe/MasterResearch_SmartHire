import React, { useState, useRef, useEffect, useMemo } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import {
  ArrowLeft, CheckCircle2, RefreshCcw, FileText,
  Briefcase, GraduationCap, Mail, MapPin, X, Info,
} from 'lucide-react';
import { generateCandidateData } from '../utils/graphDataUtils';

const CandidateDeepDive = ({ candidate, onBack }) => {
  const [selectedNode, setSelectedNode] = useState(null);
  const [disabledSkills, setDisabledSkills] = useState(new Set());
  const fgRef = useRef();

  const graphData = useMemo(() => {
    const rawData = generateCandidateData(candidate?.id);
    if (disabledSkills.size === 0) return rawData;

    // Filter out disabled skill nodes
    const filteredNodes = rawData.nodes.filter(n => {
      if (n.type === 'Skill') {
        return !disabledSkills.has(n.label);
      }
      return true;
    });

    const keptNodeIds = new Set(filteredNodes.map(n => n.id));

    // Filter out links connected to disabled skill nodes
    const filteredLinks = rawData.links.filter(l => {
      const sId = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      return keptNodeIds.has(sId) && keptNodeIds.has(tId);
    });

    return { nodes: filteredNodes, links: filteredLinks };
  }, [candidate, disabledSkills]);

  useEffect(() => {
    const t = setTimeout(() => fgRef.current?.zoomToFit(400, 60), 300);
    return () => clearTimeout(t);
  }, [graphData]);

  return (
    <div className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 200px)', minHeight: '500px', gap: '1rem' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn-ghost" onClick={onBack} style={{ padding: '0.5rem 0.75rem' }}>
            <ArrowLeft size={15} /> Back
          </button>
          <div className="divider" style={{ width: '1px', height: '24px' }} />
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: '700' }}>{candidate?.name || 'Candidate'}</h2>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              CV graph extraction · {candidate?.skills?.length || 0} skills · {candidate?.experience}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span className="badge badge-success"><CheckCircle2 size={11} /> {candidate?.match || 95}% match</span>
          <button className="btn-ghost" style={{ fontSize: '0.8rem' }}>
            <RefreshCcw size={13} /> Re-run
          </button>
          <button className="btn-primary" style={{ fontSize: '0.8rem' }}>
            <CheckCircle2 size={13} /> Verify
          </button>
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: 'flex', gap: '1rem', minHeight: 0 }}>

        {/* Left: candidate info panel */}
        <div className="card" style={{ width: '260px', flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{
            padding: '1rem',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: '0.75rem',
          }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: 'var(--r-md)',
              background: candidate?.gradient || 'linear-gradient(135deg,#1a5c38,#22c55e)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.85rem', fontWeight: '800', color: '#fff', flexShrink: 0,
            }}>
              {candidate?.initials || candidate?.name?.charAt(0) || '?'}
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: '700', fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {candidate?.name}
              </p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{candidate?.role}</p>
            </div>
          </div>

          {/* Info rows */}
          <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflowY: 'auto' }}>
            <InfoItem icon={<Briefcase size={13} />}    label="Experience"  value={candidate?.experience || '—'} />
            <InfoItem icon={<MapPin size={13} />}       label="Location"    value={candidate?.location || '—'} />
            <InfoItem icon={<GraduationCap size={13} />} label="Education"  value={candidate?.education || '—'} />
            <InfoItem icon={<Mail size={13} />}         label="Email"       value={candidate?.email || '—'} />

            {/* Interactive Skills Filter Panel */}
            <div style={{ marginTop: '0.5rem' }}>
              <p style={{ fontSize: '0.65rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.5rem' }}>
                Skills Filter (Click to toggle graph)
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {(() => {
                  const candidateSkills = candidate?.skills || [];
                  const defaults = ['React', 'Python', 'Node.js', 'AWS', 'SQL', 'Docker', 'Machine Learning'];
                  // Build a unique set of skills, padding up to at least 5
                  const uniqueSet = new Set(candidateSkills);
                  for (const s of defaults) {
                    if (uniqueSet.size >= 5) break;
                    uniqueSet.add(s);
                  }
                  const displaySkills = Array.from(uniqueSet);

                  return displaySkills.map(s => {
                    const isDisabled = disabledSkills.has(s);
                    const isCandSkill = candidateSkills.includes(s);
                    return (
                      <button
                        key={s}
                        onClick={() => {
                          setDisabledSkills(prev => {
                            const next = new Set(prev);
                            if (next.has(s)) {
                              next.delete(s);
                            } else {
                              next.add(s);
                            }
                            return next;
                          });
                        }}
                        className={isDisabled ? 'badge badge-muted' : 'badge badge-green'}
                        style={{
                          cursor: 'pointer',
                          border: isDisabled ? '1px solid var(--border)' : '1px solid var(--primary)',
                          padding: '0.25rem 0.55rem',
                          borderRadius: '8px',
                          fontSize: '0.65rem',
                          fontWeight: '600',
                          transition: 'all 0.15s ease',
                          opacity: isDisabled ? 0.45 : 1,
                          textDecoration: isDisabled ? 'line-through' : 'none',
                          background: isDisabled ? 'transparent' : 'var(--primary-subtle)',
                          color: isDisabled ? 'var(--text-muted)' : 'var(--primary)'
                        }}
                        title={isCandSkill ? `Click to hide ${s} from graph` : `${s} (Not possessed by candidate)`}
                        disabled={!isCandSkill}
                      >
                        {!isDisabled && isCandSkill && <span style={{ marginRight: '2px' }}>✓</span>}
                        {s}
                      </button>
                    );
                  });
                })()}
              </div>
              {disabledSkills.size > 0 && (
                <button
                  onClick={() => setDisabledSkills(new Set())}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: '0.65rem',
                    fontWeight: '700',
                    marginTop: '0.4rem',
                    cursor: 'pointer',
                    padding: 0
                  }}
                >
                  Reset Graph Skills
                </button>
              )}
            </div>

            {/* Projects */}
            {candidate?.projects?.length > 0 && (
              <div style={{ marginTop: '0.5rem' }}>
                <p style={{ fontSize: '0.65rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.5rem' }}>
                  Projects
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {candidate.projects.map(p => (
                    <div key={p} style={{
                      padding: '0.4rem 0.625rem',
                      borderRadius: 'var(--r-sm)',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      fontSize: '0.75rem', color: 'var(--text-secondary)',
                    }}>{p}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary */}
            {candidate?.summary && (
              <div style={{ marginTop: '0.5rem' }}>
                <p style={{ fontSize: '0.65rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '0.4rem' }}>
                  AI Summary
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: '1.55' }}>{candidate.summary}</p>
              </div>
            )}
          </div>

          {/* Source file */}
          {candidate?.source && (
            <div style={{
              padding: '0.75rem 1rem',
              borderTop: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              fontSize: '0.75rem', color: 'var(--text-muted)',
            }}>
              <FileText size={13} color="var(--primary)" />
              {candidate.source}
            </div>
          )}
        </div>

        {/* Right: graph */}
        <div className="card" style={{ flex: 1, position: 'relative', overflow: 'hidden', padding: 0 }}>
          <ForceGraph2D
            ref={fgRef}
            graphData={graphData}
            nodeLabel="label"
            nodeColor={n => n.color}
            nodeRelSize={6}
            nodeCanvasObject={(node, ctx, scale) => {
              const r = Math.sqrt(node.val || 10) * 1.6;
              ctx.beginPath();
              ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
              ctx.fillStyle = node.color;
              ctx.fill();
              if (scale > 0.8) {
                const fs = Math.max(9, 11 / scale);
                ctx.font = `500 ${fs}px Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.fillText(node.label, node.x, node.y + r + fs * 1.1);
              }
            }}
            linkColor={() => 'rgba(128,128,128,0.2)'}
            linkWidth={1.5}
            linkDirectionalParticles={2}
            linkDirectionalParticleSpeed={0.005}
            onNodeClick={n => setSelectedNode(n)}
            backgroundColor="transparent"
          />

          {/* Node info drawer */}
          {selectedNode && (
            <div className="animate-fade" style={{
              position: 'absolute', top: '1rem', right: '1rem', bottom: '1rem',
              width: '240px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-lg)',
              padding: '1.25rem',
              overflowY: 'auto',
              boxShadow: 'var(--shadow-lg)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                <div style={{
                  width: '38px', height: '38px',
                  borderRadius: 'var(--r-md)',
                  background: selectedNode.type === 'Candidate' ? 'var(--primary-subtle)' : 'rgba(34,197,94,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Info size={17} color={selectedNode.type === 'Candidate' ? 'var(--primary)' : 'var(--success)'} />
                </div>
                <button className="btn-icon" style={{ width: 28, height: 28 }} onClick={() => setSelectedNode(null)}>
                  <X size={14} />
                </button>
              </div>

              <h3 style={{ fontSize: '0.95rem', marginBottom: '0.2rem' }}>{selectedNode.label}</h3>
              <span className={`badge ${
                selectedNode.type === 'Candidate' ? 'badge-green' :
                selectedNode.type === 'Skill'     ? 'badge-success' :
                selectedNode.type === 'Education' ? 'badge-warning' : 'badge-info'
              }`} style={{ marginBottom: '1rem', display: 'inline-flex' }}>
                {selectedNode.type}
              </span>

              <div style={{
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--r-md)',
                padding: '0.75rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                color: '#22c55e',
                lineHeight: '1.7',
                border: '1px solid var(--border)',
                marginTop: '0.75rem',
              }}>
                "type": "{selectedNode.type}",<br />
                "id": "{selectedNode.id}",<br />
                "extracted": "2026-05-10",<br />
                "confidence": 0.982
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InfoItem = ({ icon, label, value }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem' }}>
    <span style={{ color: 'var(--text-muted)', marginTop: '1px', flexShrink: 0 }}>{icon}</span>
    <div>
      <p style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
      <p style={{ fontSize: '0.78rem', color: 'var(--text-primary)', fontWeight: '500', lineHeight: '1.4' }}>{value}</p>
    </div>
  </div>
);

export default CandidateDeepDive;
