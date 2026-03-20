import React, { useEffect, useState } from 'react';
import { getAllWorkers } from '../services/api';
import { Brain, Users, TrendingUp } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function AdminWorkers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setL] = useState(true);
  const [search, setSearch] = useState('');
  useEffect(()=>{ getAllWorkers().then(r=>setWorkers(r.data.workers||[])).finally(()=>setL(false)); },[]);
  if (loading) return <div className="loading"><div className="spin"/></div>;
  const filtered = workers.filter(w => w.name.toLowerCase().includes(search.toLowerCase()) || w.city.toLowerCase().includes(search.toLowerCase()) || w.platform.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h1 className="pt">Workers ({workers.length})</h1><p className="ps">All registered delivery partners</p></div>
        <input className="fi" style={{width:240}} placeholder="Search name, city, platform..." value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>
      <div className="g3" style={{marginBottom:22}}>
        <div className="sc g"><div className="sc-ico"><Users size={19}/></div><div className="sc-label">Total Workers</div><div className="sc-val c-acc">{workers.length}</div></div>
        <div className="sc b"><div className="sc-ico"><TrendingUp size={19}/></div><div className="sc-label">High Risk Workers</div><div className="sc-val" style={{color:'var(--red)'}}>{workers.filter(w=>w.riskScore>0.55).length}</div></div>
        <div className="sc o"><div className="sc-ico"><Brain size={19}/></div><div className="sc-label">Avg Weekly Earning</div><div className="sc-val" style={{color:'var(--orange)',fontSize:22}}>{fmt(Math.round(workers.reduce((s,w)=>s+w.avgWeeklyEarning,0)/workers.length))}</div></div>
      </div>
      <div className="card">
        <div className="tw"><table>
          <thead><tr><th>Name</th><th>Platform</th><th>City / Zone</th><th>Avg Weekly ₹</th><th>Risk Score</th><th>Claims</th><th>Wallet</th><th>Status</th></tr></thead>
          <tbody>{filtered.map(w=>(
            <tr key={w.id}>
              <td><div style={{fontWeight:600}}>{w.name}</div><div className="c-m" style={{fontSize:11}}>{w.phone}</div></td>
              <td><span className="badge bb">{w.platform}</span><div className="c-m" style={{fontSize:11,marginTop:3}}>{w.segment}</div></td>
              <td className="c-2">{w.city}<br/><span className="c-m" style={{fontSize:11}}>{w.zone}</span></td>
              <td style={{fontWeight:600}}>{fmt(w.avgWeeklyEarning)}</td>
              <td>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <div className="rb" style={{width:50}}><div className={`rf ${w.riskScore<0.35?'rfl':w.riskScore<0.60?'rfm':'rfh'}`} style={{width:`${w.riskScore*100}%`}}/></div>
                  <span className="mono" style={{fontSize:11}}>{(w.riskScore*100).toFixed(0)}</span>
                </div>
              </td>
              <td>{w.claimCount}</td>
              <td style={{color:'var(--accent)',fontWeight:600}}>{fmt(w.walletBalance)}</td>
              <td><span className={`badge ${w.riskScore>0.55?'br':'bg'}`}>{w.riskScore>0.55?'High Risk':'Normal'}</span></td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}
