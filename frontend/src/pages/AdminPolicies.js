import React, { useEffect, useState } from 'react';
import { getPolicies } from '../services/api';
import { FileText } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function AdminPolicies() {
  const [policies, setPolicies] = useState([]);
  const [loading, setL] = useState(true);
  useEffect(()=>{ getPolicies().then(r=>setPolicies(r.data.policies||[])).finally(()=>setL(false)); },[]);
  if (loading) return <div className="loading"><div className="spin"/></div>;
  const active = policies.filter(p=>p.status==='active');
  const totalPremiums = active.reduce((s,p)=>s+p.totalPremiumsPaid,0);
  return (
    <div>
      <div className="ph"><h1 className="pt">Policies ({policies.length})</h1><p className="ps">All insurance policies · Weekly parametric model</p></div>
      <div className="g3" style={{marginBottom:22}}>
        <div className="sc g"><div className="sc-label">Active Policies</div><div className="sc-val c-acc">{active.length}</div></div>
        <div className="sc b"><div className="sc-label">Total Premiums Collected</div><div className="sc-val" style={{color:'var(--blue)',fontSize:22}}>{fmt(totalPremiums)}</div></div>
        <div className="sc o"><div className="sc-label">Avg Weekly Premium</div><div className="sc-val" style={{color:'var(--orange)',fontSize:22}}>{active.length>0?fmt(Math.round(active.reduce((s,p)=>s+p.weeklyPremium,0)/active.length)):'—'}</div></div>
      </div>
      <div className="card">
        <div className="tw"><table>
          <thead><tr><th>Worker</th><th>Platform</th><th>City</th><th>Weekly Premium</th><th>Max Payout</th><th>Risk</th><th>AI Source</th><th>Status</th><th>Renewal</th></tr></thead>
          <tbody>{[...policies].reverse().map(p=>(
            <tr key={p.id}>
              <td style={{fontWeight:600}}>{p.workerName}</td>
              <td><span className="badge bb">{p.platform}</span></td>
              <td className="c-2">{p.city}</td>
              <td style={{fontWeight:700,color:'var(--accent)'}}>{fmt(p.weeklyPremium)}</td>
              <td>{fmt(p.maxWeeklyPayout)}</td>
              <td><span className={`badge ${p.riskLevel==='Low'?'bg':p.riskLevel==='Medium'?'bo':'br'}`}>{p.riskLevel||'—'}</span></td>
              <td><span className="badge bgr" style={{fontSize:10}}>{p.aiSource==='groq_ai'?'🤖 Groq AI':'📐 Rules'}</span></td>
              <td><span className={`badge ${p.status==='active'?'bg':'bo'}`}>{p.status?.replace('_',' ').toUpperCase()}</span></td>
              <td className="c-m" style={{fontSize:12}}>{p.renewalDate?new Date(p.renewalDate).toLocaleDateString('en-IN'):'—'}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}
