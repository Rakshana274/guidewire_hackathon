import React, { useEffect, useState } from 'react';
import { getClaims, reviewClaim } from '../services/api';
import { CheckCircle, XCircle, AlertTriangle, Brain, ChevronDown, ChevronUp } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function AdminClaims() {
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState('all');
  const [expanded, setExp]  = useState(null);
  const [loading, setL]     = useState(true);
  const load = async () => { try{const r=await getClaims(); setClaims(r.data.claims||[]);} catch{} finally{setL(false);} };
  useEffect(()=>{load();},[]);
  const review = async (id, approve) => { await reviewClaim(id,approve); load(); };
  const flagged = claims.filter(c=>c.fraudFlag&&c.status==='flagged').length;
  const filtered = filter==='all'?claims:filter==='flagged'?claims.filter(c=>c.fraudFlag&&c.status==='flagged'):filter==='paid'?claims.filter(c=>c.status==='paid'||c.status==='approved'):claims.filter(c=>c.source==='parametric_auto');
  if (loading) return <div className="loading"><div className="spin"/></div>;
  return (
    <div>
      <div className="ph"><h1 className="pt">Claims Management</h1><p className="ps">Review, approve and process all claims</p></div>
      {flagged>0&&<div className="alert a-err" style={{marginBottom:18}}><AlertTriangle size={14}/><strong>{flagged} claim{flagged>1?'s':''} require manual review</strong></div>}
      <div className="flex gap2" style={{marginBottom:18,gap:8}}>
        {[['all',`All (${claims.length})`],['flagged',`🚩 Flagged (${flagged})`],['paid','✅ Paid'],['auto','⚡ Auto']].map(([v,l])=>(
          <button key={v} className={`btn btn-sm ${filter===v?'btn-p':'btn-s'}`} onClick={()=>setFilter(v)}>{l}</button>
        ))}
      </div>
      <div className="card">
        <div className="tw"><table>
          <thead><tr><th>Worker</th><th>City</th><th>Disruption</th><th>Hrs</th><th>Payout</th><th>Fraud Score</th><th>Source</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{[...filtered].reverse().map(c=>(
            <React.Fragment key={c.id}>
              <tr onClick={()=>setExp(expanded===c.id?null:c.id)} style={{cursor:'pointer'}}>
                <td style={{fontWeight:600}}>{c.workerName}</td>
                <td className="c-2">{c.city}</td>
                <td>{c.disruptionLabel}</td>
                <td>{c.hoursLost}h</td>
                <td style={{fontWeight:700}}>{fmt(c.payoutAmount)}</td>
                <td><div className={`fg-c ${c.fraudScore<0.3?'fg-ok':c.fraudScore<0.55?'fg-sus':'fg-hi'}`}>{c.fraudFlag?<XCircle size={11}/>:<CheckCircle size={11}/>}{(c.fraudScore*100).toFixed(0)}%</div></td>
                <td><span className="badge bgr">{c.source==='parametric_auto'?'⚡ AUTO':'👤 MANUAL'}</span></td>
                <td><span className={`badge ${c.status==='paid'||c.status==='approved'?'bg':c.status==='flagged'?'br':'bgr'}`}>{c.status.toUpperCase()}</span></td>
                <td onClick={e=>e.stopPropagation()}>
                  {c.status==='flagged'&&(
                    <div className="flex gap2" style={{gap:5}}>
                      <button className="btn btn-p btn-sm" onClick={()=>review(c.id,true)}><CheckCircle size={11}/> OK</button>
                      <button className="btn btn-d btn-sm" onClick={()=>review(c.id,false)}><XCircle size={11}/> No</button>
                    </div>
                  )}
                  {expanded===c.id?<ChevronUp size={14} style={{color:'var(--text3)',marginLeft:6}}/>:<ChevronDown size={14} style={{color:'var(--text3)',marginLeft:6}}/>}
                </td>
              </tr>
              {expanded===c.id&&(
                <tr><td colSpan={9}>
                  <div style={{padding:'14px',background:'var(--bg3)',borderRadius:8,margin:'4px 0'}}>
                    <div className="flex aic" style={{gap:7,marginBottom:10}}><Brain size={13} color="var(--accent)"/><strong style={{fontSize:13}}>AI Fraud Analysis</strong></div>
                    <p className="c-2" style={{fontSize:13,marginBottom:10}}>{c.fraudExplanation}</p>
                    {c.fraudSignals&&<div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:8}}>
                      {Object.entries(c.fraudSignals).map(([k,sig])=>(
                        <div key={k} style={{padding:'8px 10px',background:'var(--surface)',borderRadius:6,border:'1px solid var(--border)'}}>
                          <div className="c-m" style={{fontSize:9.5,marginBottom:3,textTransform:'uppercase',letterSpacing:'.05em'}}>{k}</div>
                          <div style={{fontSize:11.5,fontWeight:600,color:sig.valid===false||sig.isDuplicate||sig.tooFast||sig.confirmed===false||sig.wasActive===false?'var(--red)':'var(--accent)'}}>{sig.label}</div>
                        </div>
                      ))}
                    </div>}
                    <div className="c-m" style={{fontSize:11,marginTop:8}}>Triggered: {new Date(c.triggeredAt).toLocaleString('en-IN')} · Source: {c.source}</div>
                  </div>
                </td></tr>
              )}
            </React.Fragment>
          ))}
          </tbody>
        </table>
        {filtered.length===0&&<div style={{textAlign:'center',padding:'40px',color:'var(--text3)'}}><CheckCircle size={28} style={{marginBottom:8,opacity:.4}}/><p>No claims in this category</p></div>}
        </div>
      </div>
    </div>
  );
}
