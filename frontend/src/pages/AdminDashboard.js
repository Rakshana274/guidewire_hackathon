import React, { useEffect, useState } from 'react';
import { getAdminDashboard } from '../services/api';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Users, Shield, AlertTriangle, DollarSign, ShieldAlert, CloudRain } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
const COLORS = ['#00e5a0','#4f9ef8','#ff6b35','#ffd43b','#ff4757','#a29bfe'];
const TT = ({ contentStyle, ...p }) => <Tooltip {...p} contentStyle={{ background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8,color:'var(--text)',...contentStyle }}/>;
const sb = s => { const m={active:'bg',paid:'bg',approved:'bg',flagged:'br',rejected:'bgr',pending_payment:'bo'}; return <span className={`badge ${m[s]||'bgr'}`}>{s?.replace('_',' ').toUpperCase()}</span>; };

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { getAdminDashboard().then(r=>setData(r.data)).catch(()=>{}); }, []);
  if (!data) return <div className="loading"><div className="spin"/><p className="c-m">Loading admin console...</p></div>;
  const { summary: s, claimsByType, claimsByCity, weeklyPayouts, weeklyPremiums, activeDisruptions, recentClaims } = data;
  const ctData = Object.entries(claimsByType||{}).map(([name,value])=>({name:name.replace('_',' '),value}));
  const ccData = Object.entries(claimsByCity||{}).map(([name,value])=>({name,value}));
  const combined = weeklyPayouts.map((w,i)=>({week:w.week,payouts:w.payouts,premiums:(weeklyPremiums[i]||{}).premiums||0}));
  return (
    <div>
      <div className="ph"><h1 className="pt">Admin Overview</h1><p className="ps">Platform-wide analytics · Live data</p></div>

      {activeDisruptions.length>0 && (
        <div className="alert a-wrn" style={{marginBottom:22,flexWrap:'wrap',gap:8}}>
          <CloudRain size={15}/><strong>{activeDisruptions.length} Active Disruption{activeDisruptions.length>1?'s':''}</strong>
          {activeDisruptions.map(d=><span key={d.id} className="badge bo" style={{marginLeft:4}}>{d.label} — {d.city}</span>)}
        </div>
      )}

      <div className="g4" style={{marginBottom:22}}>
        <div className="sc g"><div className="sc-ico"><Users size={19}/></div><div className="sc-label">Total Workers</div><div className="sc-val c-acc">{s.totalWorkers}</div><div className="sc-sub">{s.activePolicies} active policies</div></div>
        <div className="sc b"><div className="sc-ico"><DollarSign size={19}/></div><div className="sc-label">Premiums Collected</div><div className="sc-val" style={{color:'var(--blue)',fontSize:22}}>{fmt(s.totalPremiumsCollected)}</div><div className="sc-sub">Loss ratio: {s.lossRatio}%</div></div>
        <div className="sc o"><div className="sc-ico"><Shield size={19}/></div><div className="sc-label">Payouts Processed</div><div className="sc-val" style={{color:'var(--orange)',fontSize:22}}>{fmt(s.totalPayoutsProcessed)}</div><div className="sc-sub">{s.totalClaims} total claims</div></div>
        <div className="sc r"><div className="sc-ico"><ShieldAlert size={19}/></div><div className="sc-label">Fraud Prevented</div><div className="sc-val" style={{color:'var(--red)'}}>{s.fraudPrevented}</div><div className="sc-sub">Saved {fmt(s.fraudPreventedAmount)}</div></div>
      </div>

      <div className="g2" style={{marginBottom:22}}>
        <div className="card">
          <div className="st" style={{marginBottom:16}}>Weekly Premiums vs Payouts (₹)</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={combined}>
              <XAxis dataKey="week" tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`₹${(v/1000).toFixed(0)}k`}/>
              <TT formatter={(v,n)=>[fmt(v),n==='payouts'?'Payouts':'Premiums']}/>
              <Bar dataKey="premiums" fill="var(--blue)" radius={[4,4,0,0]} opacity={0.7}/>
              <Bar dataKey="payouts"  fill="var(--accent)" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="st" style={{marginBottom:16}}>Claims by Disruption Type</div>
          {ctData.length>0 ? (
            <div className="flex aic" style={{gap:16}}>
              <ResponsiveContainer width={150} height={150}>
                <PieChart><Pie data={ctData} cx="50%" cy="50%" innerRadius={42} outerRadius={65} dataKey="value" paddingAngle={3}>
                  {ctData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Pie></PieChart>
              </ResponsiveContainer>
              <div style={{flex:1,display:'flex',flexDirection:'column',gap:7}}>
                {ctData.map((d,i)=>(
                  <div key={d.name} className="flex aic" style={{gap:7}}>
                    <div style={{width:7,height:7,borderRadius:2,background:COLORS[i%COLORS.length],flexShrink:0}}/>
                    <span className="c-m" style={{fontSize:12,flex:1,textTransform:'capitalize'}}>{d.name}</span>
                    <span style={{fontSize:13,fontWeight:700}}>{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ):<p className="c-m">No claims data yet</p>}
        </div>
      </div>

      <div className="g2" style={{marginBottom:22}}>
        <div className="card">
          <div className="st" style={{marginBottom:14}}>Claims by City</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={ccData} layout="vertical">
              <XAxis type="number" tick={{fill:'var(--text3)',fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis type="category" dataKey="name" tick={{fill:'var(--text2)',fontSize:12}} axisLine={false} tickLine={false} width={72}/>
              <TT/>
              <Bar dataKey="value" fill="var(--blue)" radius={[0,4,4,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="st" style={{marginBottom:14}}>Active Disruptions</div>
          {activeDisruptions.length===0
            ? <div style={{textAlign:'center',color:'var(--text3)',padding:'24px'}}><Shield size={30} style={{marginBottom:8,opacity:.4}}/><p>No active disruptions — all clear!</p></div>
            : <div style={{display:'flex',flexDirection:'column',gap:9}}>
                {activeDisruptions.map(d=>(
                  <div key={d.id} className="flex aic" style={{gap:11,padding:'10px 12px',background:'var(--bg3)',borderRadius:8,border:'1px solid var(--border)'}}>
                    <span className="ddot"/>
                    <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{d.label}</div><div className="c-m" style={{fontSize:11}}>{d.city} · {d.zone}</div></div>
                    <div style={{textAlign:'right'}}><div style={{fontSize:12,color:'var(--orange)',fontWeight:600}}>Sev {(d.severity*100).toFixed(0)}%</div><div className="c-m" style={{fontSize:11}}>{d.claimsTriggered} claims</div></div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>

      <div className="card">
        <div className="sh"><div className="st">Recent Claims</div><span className="badge bo">{s.pendingClaims} pending</span></div>
        <div className="tw"><table>
          <thead><tr><th>Worker</th><th>City</th><th>Disruption</th><th>Payout</th><th>Fraud Score</th><th>Source</th><th>Status</th></tr></thead>
          <tbody>{recentClaims.map(c=>(
            <tr key={c.id}>
              <td style={{fontWeight:600}}>{c.workerName}</td>
              <td className="c-2">{c.city}</td>
              <td>{c.disruptionLabel}</td>
              <td style={{fontWeight:700}}>{fmt(c.payoutAmount)}</td>
              <td><div className={`fg-c ${c.fraudScore<0.3?'fg-ok':c.fraudScore<0.55?'fg-sus':'fg-hi'}`}>{(c.fraudScore*100).toFixed(0)}%</div></td>
              <td><span className="badge bgr">{c.source==='parametric_auto'?'⚡ AUTO':'👤 MANUAL'}</span></td>
              <td>{sb(c.status)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}
