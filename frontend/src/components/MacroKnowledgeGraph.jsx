import React, { useState, useRef, useMemo, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Search, Users, Layers, Zap, X, Plus, RefreshCcw, ExternalLink } from 'lucide-react';
import { generateMacroData } from '../utils/graphDataUtils';
import { candidateStore } from '../utils/candidateStore';
import D3KnowledgeGraph from './D3KnowledgeGraph';
import { API_URL, getHeaders } from '../config';

const MacroKnowledgeGraph = () => {
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState('d3'); // 'force' | 'd3'
  const [bloomUrl, setBloomUrl] = useState('http://localhost:7474/browser/');
  const [selectedNodes, setSelected] = useState([]);
  const [data, setData] = useState(() => generateMacroData());
  const [candidates, setCandidates] = useState(candidateStore.getAll());

  // Filters
  const [minMatch, setMinMatch] = useState(0);
  const [roleFilter, setRoleFilter] = useState('All');
  const [skillFields, setSkillFields] = useState(['', '', '', '', '']);

  const fgRef = useRef();

  useEffect(() => {
    fetch(`${API_URL}/api/graph/export`, { headers: getHeaders() })
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          if (d.data?.neo4jBrowserUrl) setBloomUrl(d.data.neo4jBrowserUrl);
          if (d.data?.nodes && d.data.nodes.length > 0) {
            setData({ nodes: d.data.nodes, links: d.data.links });
          }
        }
      })
      .catch(() => { });
  }, []);

  // Rebuild graph when store changes (new CVs parsed)
  useEffect(() => {
    return candidateStore.subscribe(() => {
      setCandidates(candidateStore.getAll());
      setData(generateMacroData());
      setSelected([]);
    });
  }, []);

  const roles = useMemo(() => {
    return ['All', ...Array.from(new Set(candidates.map(c => c.role))).filter(Boolean)];
  }, [candidates]);

  const filteredData = useMemo(() => {
    if (!data || !data.nodes) return { nodes: [], links: [] };

    const q = query.toLowerCase();

    // 1. Identify which candidates meet the filter criteria
    const validCandidateIds = new Set(
      candidates.filter(c => {
        if (minMatch > 0 && c.match < minMatch) return false;
        if (roleFilter !== 'All' && c.role !== roleFilter) return false;

        // Check 5 skill fields using AND logic
        const activeFields = skillFields.map(s => s.trim().toLowerCase()).filter(Boolean);
        if (activeFields.length > 0) {
          const candSkills = c.skills.map(s => s.toLowerCase());
          const hasAll = activeFields.every(fieldSkill =>
            candSkills.some(cs => cs.includes(fieldSkill))
          );
          if (!hasAll) return false;
        }

        if (q) {
          const matchesQuery =
            c.name.toLowerCase().includes(q) ||
            (c.role && c.role.toLowerCase().includes(q)) ||
            (c.skills && c.skills.some(s => s.toLowerCase().includes(q)));
          if (!matchesQuery) return false;
        }
        return true;
      }).map(c => c.id)
    );

    // 2. Identify candidate nodes in the graph to keep
    const keptCandidateIds = new Set();
    data.nodes.forEach(n => {
      // Allow fallback if graph IDs have "c_" prefix or similar
      const rawId = String(n.id).replace(/^c_/, '');
      if (n.type === 'Candidate' && (validCandidateIds.has(n.id) || validCandidateIds.has(rawId) || validCandidateIds.has(`c_${n.id}`))) {
        keptCandidateIds.add(n.id);
      }
    });

    // 3. Keep links connected to valid candidates, and collect valid entities
    const keptLinks = [];
    const keptNodeIds = new Set(keptCandidateIds);

    data.links.forEach(l => {
      const sId = l.source.id || l.source;
      const tId = l.target.id || l.target;
      const sNode = data.nodes.find(n => n.id === sId);
      const tNode = data.nodes.find(n => n.id === tId);

      const isSCand = sNode?.type === 'Candidate';
      const isTCand = tNode?.type === 'Candidate';

      if (isSCand && !keptCandidateIds.has(sId)) return;
      if (isTCand && !keptCandidateIds.has(tId)) return;

      if (isSCand || isTCand) {
        keptLinks.push(l);
        keptNodeIds.add(sId);
        keptNodeIds.add(tId);
      }
    });

    // 4. Second pass for Entity -> Entity links (e.g. JobRole -> Company)
    data.links.forEach(l => {
      const sId = l.source.id || l.source;
      const tId = l.target.id || l.target;
      const sNode = data.nodes.find(n => n.id === sId);
      const tNode = data.nodes.find(n => n.id === tId);

      if (sNode?.type !== 'Candidate' && tNode?.type !== 'Candidate') {
        if (keptNodeIds.has(sId) && keptNodeIds.has(tId)) {
          keptLinks.push(l);
        }
      }
    });

    // 5. Build final node list. Keep non-candidate nodes only if they're connected (in keptNodeIds).
    // If no filters are applied (except maybe query which dims), we could just return all nodes.
    // But since filters hide nodes, we return only keptNodeIds.
    // Let's implement dimming for the text `query` to preserve original UI feel for search,
    // but hard-hide for Match/Role/Skill filters.

    const hasHardFilters = minMatch > 0 || roleFilter !== 'All' || skillFields.some(Boolean);

    let finalNodes = [];
    if (hasHardFilters) {
      finalNodes = data.nodes.filter(n => keptNodeIds.has(n.id));
      if (q) {
        finalNodes = finalNodes.map(n => ({
          ...n,
          _dim: !n.label.toLowerCase().includes(q)
        }));
      }
    } else {
      // No hard filters, keep all nodes from DB, but dim based on query
      finalNodes = data.nodes.map(n => ({
        ...n,
        _dim: q ? !n.label.toLowerCase().includes(q) : false
      }));
    }

    return {
      nodes: finalNodes,
      links: hasHardFilters ? keptLinks : data.links
    };
  }, [data, query, minMatch, roleFilter, skillFields, candidates]);

  const handleNodeClick = (node) => {
    if (node.type !== 'Candidate') return;
    setSelected(prev =>
      prev.includes(node.id)
        ? prev.filter(id => id !== node.id)
        : [...prev.slice(-1), node.id]
    );
  };

  const nodeColor = (node) => {
    if (node._dim) return 'rgba(128,128,128,0.15)';
    if (selectedNodes.includes(node.id)) return '#ffffff';
    return node.color;
  };

  const candidateCount = filteredData.nodes.filter(n => n.type === 'Candidate').length;
  const skillCount = filteredData.nodes.filter(n => n.type === 'Skill').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: 'calc(100vh - 200px)', minHeight: '500px' }}>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '360px' }}>
          <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            className="input"
            type="text"
            placeholder="Search candidate or skill…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.35rem' }}>
          <button
            type="button"
            className={viewMode === 'force' ? 'btn-primary' : 'btn-ghost'}
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
            onClick={() => setViewMode('force')}
          >
            Force Graph
          </button>
          <button
            type="button"
            className={viewMode === 'd3' ? 'btn-primary' : 'btn-ghost'}
            style={{ fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
            onClick={() => setViewMode('d3')}
          >
            D3.js
          </button>
        </div>

        <button className="btn-ghost" style={{ fontSize: '0.8rem' }}
          onClick={() => { setData(generateMacroData()); setSelected([]); fgRef.current?.zoomToFit(400, 40); }}>
          <RefreshCcw size={14} /> Refresh
        </button>

        <a
          href={bloomUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline"
          style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
        >
          <ExternalLink size={14} /> Neo4j Browser / Bloom
        </a>

        {selectedNodes.length > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.4rem 0.875rem',
            borderRadius: 'var(--r-md)',
            background: 'var(--primary-subtle)',
            border: '1px solid rgba(26,92,56,0.2)',
            fontSize: '0.8rem', color: 'var(--primary)',
          }}>
            <Users size={13} />
            {selectedNodes.map(id => (
              <span key={id} style={{ fontWeight: '700' }}>
                {data.nodes.find(n => n.id === id)?.label}
              </span>
            ))}
            {selectedNodes.length === 1 && (
              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.75rem' }}>
                <Plus size={11} style={{ display: 'inline' }} /> select another to compare
              </span>
            )}
            <button style={{ background: 'none', color: 'var(--text-muted)', padding: '0 2px' }} onClick={() => setSelected([])}>
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Graph + legend */}
      <div style={{ flex: 1, display: 'flex', gap: '1rem', minHeight: 0 }}>

        {/* Canvas */}
        <div className="card" style={{ flex: 1, overflow: 'hidden', position: 'relative', padding: 0 }}>
          {viewMode === 'd3' ? (
            <D3KnowledgeGraph graphData={filteredData} searchQuery={query} height={480} />
          ) : (
            <ForceGraph2D
              ref={fgRef}
              graphData={filteredData}
              nodeLabel="label"
              nodeColor={nodeColor}
              nodeCanvasObject={(node, ctx, scale) => {
                const r = Math.sqrt(node.val || 10) * 1.8;
                if (selectedNodes.includes(node.id)) {
                  ctx.beginPath();
                  ctx.arc(node.x, node.y, r + 5, 0, 2 * Math.PI);
                  ctx.fillStyle = 'rgba(255,255,255,0.12)';
                  ctx.fill();
                }
                ctx.beginPath();
                ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
                ctx.fillStyle = nodeColor(node);
                ctx.fill();
                if (scale > 1.0) {
                  const fs = Math.max(9, 11 / scale);
                  ctx.font = `600 ${fs}px Inter, sans-serif`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillStyle = 'rgba(255,255,255,0.85)';
                  ctx.fillText(node.label, node.x, node.y + r + fs * 1.1);
                }
              }}
              nodeRelSize={1}
              linkColor={() => 'rgba(128,128,128,0.15)'}
              linkWidth={1.5}
              linkDirectionalParticles={1}
              linkDirectionalParticleSpeed={0.004}
              onNodeClick={handleNodeClick}
              cooldownTicks={120}
              onEngineStop={() => fgRef.current?.zoomToFit(500, 40)}
              backgroundColor="transparent"
            />
          )}
        </div>

        {/* Legend */}
        <div className="card" style={{ width: '190px', padding: '1.25rem', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ fontSize: '0.65rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Legend
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            <LegendItem color="#1a5c38" label="Candidates" count={candidateCount} />
            <LegendItem color="#22c55e" label="Skills" count={skillCount} />
            <LegendItem color="#3b82f6" label="Roles" count={filteredData.nodes.filter(n => n.type === 'JobRole').length} />
            <LegendItem color="#ef4444" label="Companies" count={filteredData.nodes.filter(n => n.type === 'Company').length} />
            <LegendItem color="#8b5cf6" label="Degrees" count={filteredData.nodes.filter(n => n.type === 'Degree').length} />
            <LegendItem color="#f59e0b" label="Institutes" count={filteredData.nodes.filter(n => n.type === 'Institution').length} />
          </div>

          <div className="divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>── HAS_SKILL</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>── WORKED_AT</p>
          </div>

          <div className="divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <StatLine icon={<Zap size={12} />} label="Nodes" value={filteredData.nodes.length} />
            <StatLine icon={<Layers size={12} />} label="Links" value={filteredData.links.length} />
          </div>

          <div className="divider" />

          <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Click a candidate node to select. Select two to compare shared skills.
          </p>
        </div>
      </div>

      {/* Dynamic Filtering Section */}
      <div className="card" style={{ padding: '1.25rem', display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
          <Zap size={16} />
          <span style={{ fontSize: '0.85rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Filters</span>
        </div>

        <div style={{ width: '1px', height: '24px', background: 'var(--border)' }}></div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: '600' }}>Role:</label>
          <select
            className="input"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
          >
            {roles.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: '600' }}>Min Match (%):</label>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={minMatch}
            onChange={(e) => setMinMatch(Number(e.target.value))}
            style={{ accentColor: 'var(--primary)', width: '100px' }}
          />
          <span style={{ fontSize: '0.8rem', fontWeight: '700', minWidth: '32px' }}>{minMatch}%</span>
        </div>

        {(minMatch > 0 || roleFilter !== 'All' || skillFields.some(Boolean)) && (
          <button
            className="btn-ghost"
            onClick={() => { setMinMatch(0); setRoleFilter('All'); setSkillFields(['', '', '', '', '']); }}
            style={{ fontSize: '0.75rem', marginLeft: 'auto', color: 'var(--danger)' }}
          >
            <X size={14} /> Clear Filters
          </button>
        )}
      </div>

      {/* 5 Skills AND Filtering Section */}
      <div className="card" style={{
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.875rem',
        marginTop: '0.5rem',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)' }}>
          <Zap size={16} />
          <span style={{ fontSize: '0.85rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Multi-Skill Sourcing (Requires ALL Selected Skills - AND Match)
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.75rem'
        }}>
          {skillFields.map((val, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                Skill #{idx + 1}:
              </label>
              <input
                className="input"
                type="text"
                placeholder={`e.g. ${idx === 0 ? 'React' : idx === 1 ? 'Python' : idx === 2 ? 'SQL' : idx === 3 ? 'Docker' : 'AWS'}`}
                value={val}
                onChange={(e) => {
                  const next = [...skillFields];
                  next[idx] = e.target.value;
                  setSkillFields(next);
                }}
                style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
              />
            </div>
          ))}
        </div>

        {skillFields.some(Boolean) && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
            <button
              className="btn-ghost"
              onClick={() => setSkillFields(['', '', '', '', ''])}
              style={{ fontSize: '0.75rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <X size={14} /> Clear Skill Fields
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

const LegendItem = ({ color, label, count }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: color, boxShadow: `0 0 8px ${color}80`, flexShrink: 0 }} />
    <div>
      <p style={{ fontSize: '0.8rem', fontWeight: '600' }}>{label}</p>
      <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{count} nodes</p>
    </div>
  </div>
);

const StatLine = ({ icon, label, value }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem' }}>
    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}>{icon}{label}</span>
    <span style={{ fontWeight: '700' }}>{value}</span>
  </div>
);

export default MacroKnowledgeGraph;
