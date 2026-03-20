import React, { useEffect, useState } from 'react';
import { getDisruptions, resolveDisruption } from '../services/api';
import { CloudRain, CheckCircle } from 'lucide-react';
export default function AdminDisruptions() {
  const [disruptions, setD] = useState([]);
  const [loading, setL] = useState(true);
  const load = async () => { try{const r=await getDisruptions();setD(r.data.disruptions||[]);}catch{} finally{setL(false);} };
  useEffect(()=>{load();},[]);
  const resolve = async id => { await resolveDisruption(id); load(); };
  if (loading) return <div className="loading"><div className="spin"/></div>;
  const active = disruptions.filter(d=>d.status==='active');
  return (
    <div>
      <div className="ph"><h1 className="pt">Disruptions ({disruptions.length})</h1><p className="ps">All parametric trigger events</p></div>
      {active.length>0&&<div className="alert a-wrn" style={{marginBottom:20}}><CloudRain size={14}/><strong>{active.length} active disruption{active.length>1?'s':''}</strong> — Auto-claims being processed</div>}
      <div className="card">
        <div className="tw"><table>
          <thead><tr><th>Type</th><th>City / Zone</th><th>Severity</th><th>AI Analysis</th><th>Claims</th><th>Workers</th><th>Source</th><th>Detected</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{[...disruptions].reverse().map(d=>(
            <tr key={d.id}>
              <td><div style={{fontWeight:600,display:'flex',alignItems:'center',gap:6}}>{d.status==='active'&&<span className="ddot"/>}{d.label}</div></td>
              <td className="c-2">{d.city}<br/><span className="c-m" style={{fontSize:11}}>{d.zone}</span></td>
              <td><div style={{display:'flex',alignItems:'center',gap:6}}><div className="rb" style={{width:50}}><div className="rf rfm" style={{width:`${d.severity*100}%`}}/></div><span className="mono c-m" style={{fontSize:11}}>{(d.severity*100).toFixed(0)}%</span></div></td>
              <td><span className="c-m" style={{fontSize:11}}>{d.triggerResult?.triggered?<span style={{color:'var(--accent)'}}>✅ Triggered</span>:<span style={{color:'var(--orange)'}}>⚠️ Not met</span>}</span>{d.aiSeverity&&<div className="c-m" style={{fontSize:10}}>{d.aiSeverity}</div>}</td>
              <td style={{fontWeight:700,color:'var(--accent)'}}>{d.claimsTriggered}</td>
              <td>{d.workersAffected}</td>
              <td><span className="badge bgr" style={{fontSize:10}}>{d.source}</span></td>
              <td className="c-m" style={{fontSize:11}}>{new Date(d.detectedAt).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
              <td><span className={`badge ${d.status==='active'?'bg':'bgr'}`}>{d.status.toUpperCase()}</span></td>
              <td>{d.status==='active'&&<button className="btn btn-s btn-sm" onClick={()=>resolve(d.id)}><CheckCircle size={12}/> Resolve</button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}
