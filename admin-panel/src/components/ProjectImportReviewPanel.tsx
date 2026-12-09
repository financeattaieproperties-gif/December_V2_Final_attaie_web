import { useState, type ChangeEvent } from 'react';
import { reviewProjectImport, type ProjectImportReview } from '../../../shared/project-import-review.mjs';
import { V1 } from './variant1';

const MAX_BYTES = 5 * 1024 * 1024;
const tableStyle = { width: '100%', borderCollapse: 'collapse' as const, textAlign: 'start' as const, fontSize: '0.82rem' };
const cell = { padding: '0.6rem', borderBottom: '1px solid var(--ap-border)', textAlign: 'start' as const };

export default function ProjectImportReviewPanel() {
  const [review, setReview] = useState<ProjectImportReview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    setReview(null); setError(''); setShowInventory(false);
    if (!file) return;
    if (file.size > MAX_BYTES || !file.name.toLowerCase().endsWith('.json')) {
      setError('Select a JSON manifest no larger than 5 MB.'); return;
    }
    setBusy(true);
    try {
      setReview(reviewProjectImport(JSON.parse(await file.text())));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid source manifest.');
    } finally { setBusy(false); }
  };
  return (
    <section aria-label="Project import review" style={{background:V1.surface,border:'1px solid '+V1.border,borderRadius:8,padding:'1.25rem',marginBottom:'1.25rem',color:V1.ink}}>
      <h2 style={{fontSize:'1.1rem',margin:'0 0 0.5rem'}}>Review a project import</h2>
      <p style={{fontSize:'0.85rem',color:V1.slate}}>Select the extracted JSON manifest from the developer package. This read-only review runs locally in your browser; it does not save, upload, create or publish project records.</p>
      <label htmlFor="project-import-review-file" style={{display:'block',fontWeight:600,fontSize:'0.85rem',marginBottom:'0.5rem'}}>Source manifest (.json)</label>
      <input id="project-import-review-file" type="file" accept=".json,application/json" disabled={busy} onChange={readFile}/>
      {busy && <p role="status">Checking source manifest…</p>}
      {error && <p role="alert" style={{color:V1.danger}}>{error}</p>}
      {review && <div aria-live="polite">
        <h3>{review.name} — source review</h3>
        <p style={{fontSize:'0.8rem',color:V1.slate}}>{review.source} · {review.assets.length} referenced image paths (files not checked by this panel)</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(105px,1fr))',gap:'0.75rem'}}>
          {[['Properties',review.units.length],['Layouts',review.layoutCount],['Levels',review.levelCount],['Duplexes',review.duplexCount],['Inferred units',review.inferredCount]].map(([label,value])=>
            <div key={label} style={{border:'1px solid '+V1.border,borderRadius:8,padding:'0.75rem'}}><div style={{fontSize:'0.75rem',color:V1.slate}}>{label}</div><strong style={{fontSize:'1.35rem'}}>{value}</strong></div>)}
        </div>
        <p role="status" style={{fontWeight:600}}>Publication blocked — identifiers, pricing, availability and geometry require verification. No inventory has been created.</p>
        <h4>Source assumptions</h4>
        <ul style={{fontSize:'0.85rem'}}>{review.assumptions.map((a,i)=><li key={i}>{a}</li>)}</ul>
        <h4>Area reconciliation (m²)</h4>
        <div style={{overflowX:'auto'}}><table style={tableStyle}><thead><tr>{['Floor template','Reported','Unit total','Difference','Source page'].map(h=><th key={h} style={cell}>{h}</th>)}</tr></thead><tbody>{review.audits.map(a=><tr key={a.floor}><td style={cell}>{a.floor}</td><td style={cell}>{a.reported}</td><td style={cell}>{a.sum}</td><td style={cell}>{a.difference}</td><td style={cell}>{a.sourcePage}</td></tr>)}</tbody></table></div>
        <h4>Payment schedules</h4>
        {review.plans.map((p,i)=><div key={i}><strong>{p.name} (page {p.sourcePage})</strong><ul style={{fontSize:'0.85rem'}}>{p.milestones.map((m,j)=><li key={j}>{m.label}: {m.percent}%</li>)}</ul></div>)}
        <button type="button" aria-expanded={showInventory} onClick={()=>setShowInventory(v=>!v)} style={{background:V1.surface,border:'1px solid '+V1.border,borderRadius:6,padding:'0.6rem 0.8rem',color:V1.ink,cursor:'pointer'}}>{showInventory?'Hide':'Review'} proposed inventory ({review.units.length})</button>
        {showInventory && <div style={{overflowX:'auto',maxHeight:400}}><table style={tableStyle}><thead><tr>{['Proposed ID','Levels','Rooms','Net m²','Total m²','Inferred floor','Page'].map(h=><th key={h} style={cell}>{h}</th>)}</tr></thead><tbody>{review.units.map(u=><tr key={u.id}><td style={cell}>{u.id}</td><td style={cell}>{u.levels.join(', ')}</td><td style={cell}>{u.rooms}</td><td style={cell}>{u.net}</td><td style={cell}>{u.total}</td><td style={cell}>{u.inferred?'Yes':'No'}</td><td style={cell}>{u.sourcePage}</td></tr>)}</tbody></table></div>}
      </div>}
    </section>
  );
}
