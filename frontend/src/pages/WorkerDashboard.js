import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMe, getWorkerDashboard, activatePolicy, renewPolicy } from '../services/api';
import { Shield, Wallet, TrendingUp, AlertTriangle, CheckCircle, Clock, Zap, RefreshCw, Brain, Sparkles } from 'lucide-react';

const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
const sb  = s => { const m={active:'bg',pending_payment:'bo',expired:'br',paid:'bg',approved:'bg',flagged:'br',rejected:'bgr'}; return <span className={`badge ${m[s]||'bgr'}`}>{s?.replace('_',' ').toUpperCase()}</span>; };

function AIBadge({ provider }) {
  const isGroq = provider === 'groq-llama3';
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 8px', borderRadius:20, fontSize:10, fontWeight:700, letterSpacing:'.04em', background:isGroq?'rgba(79,158,248,.1)':'rgba(90,112,144,.1)', border:`1px solid ${isGroq?'rgba(79,158,248,.25)':'rgba(90,112,144,.2)'}`, color:isGroq?'var(--blue)':'var(--text3)' }}>
      {isGroq ? <><Sparkles size={9}/> GROQ AI</> : '⚙️ RULES'}
    </span>
  );
}

export default function WorkerDashboard() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const load = async () => {
    try { const [a,b] = await Promise.all([getMe(), getWorkerDashboard()]); setData({ me:a.data, dash:b.data }); }
    catch {}
  };
  useEffect(() => { load(); }, []);

  if (!data) return <div className="loading"><div className="spin"/><p className="c-m">Loading your shield...</p></div>;

  const { me, dash } = data;
  const { worker, policy, claims } = me;
  const { stats } = dash;
  const active = policy?.status === 'active';

  const doActivate = async () => { setBusy(true); try { await activatePolicy(); await load(); } catch(e){alert(e.response?.data?.error||'Error');} finally{setBusy(false);} };
  const doRenew   = async () => { setBusy(true); try { await renewPolicy(); await load(); }    catch(e){alert(e.response?.data?.error||'Error');} finally{setBusy(false);} };

  return (
    <div>
      <div className="ph flex jb aic">
        <div>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:3}}>
            <h1 className="pt" style={{marginBottom:0}}>My Dashboard</h1>
            {policy?.aiProvider && <AIBadge provider={policy.aiProvider}/>}
          </div>
          <p className="ps">{worker.platform} · {worker.city} · {worker.zone}</p>
        </div>
        <div className="flex gap2">
          {policy?.status==='pending_payment' && <button className="btn btn-p" onClick={doActivate} disabled={busy}>{busy?<span className="spin"/>:<><Zap size={14}/> Activate Policy</>}</button>}
          {active && <button className="btn btn-o btn-sm" onClick={doRenew} disabled={busy}>{busy?<span className="spin"/>:<><RefreshCw size={13}/> Renew Week</>}</button>}
        </div>
      </div>

      {active
        ? <div className="alert a-ok" style={{marginBottom:22}}><CheckCircle size={15}/><div><strong>Policy Active</strong> — Protected until {new Date(policy.renewalDate).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}. Max payout: <strong>{fmt(policy.maxWeeklyPayout)}</strong></div></div>
        : <div className="alert a-wrn" style={{marginBottom:22}}><AlertTriangle size={15}/><div><strong>No Active Coverage</strong> — Activate for just {fmt(policy?.weeklyPremium)}/week to be protected against weather, floods, strikes & more.</div></div>
      }

      <div className="g4" style={{marginBottom:22}}>
        <div className="sc g"><div className="sc-ico"><Shield size={19}/></div><div className="sc-label">Total Protected</div><div className="sc-val c-acc">{fmt(stats.totalAmountProtected)}</div><div className="sc-sub">{stats.totalPayouts} payouts received</div></div>
        <div className="sc b"><div className="sc-ico"><Wallet size={19}/></div><div className="sc-label">Wallet Balance</div><div className="sc-val" style={{color:'var(--blue)'}}>{fmt(worker.walletBalance)}</div><div className="sc-sub">Available to withdraw</div></div>
        <div className="sc o"><div className="sc-ico"><TrendingUp size={19}/></div><div className="sc-label">Net Benefit</div><div className="sc-val" style={{color:stats.netBenefit>=0?'var(--accent)':'var(--red)'}}>{fmt(stats.netBenefit)}</div><div className="sc-sub">Payouts minus premiums</div></div>
        <div className="sc"><div className="sc-ico"><AlertTriangle size={19}/></div><div className="sc-label">Total Claims</div><div className="sc-val">{stats.totalClaims}</div><div className="sc-sub">{fmt(stats.totalPremiumsPaid)} paid in premiums</div></div>
      </div>

      <div className="g2" style={{marginBottom:22}}>
        <div className="card">
          <div className="sh"><div className="st">Weekly Policy</div>{sb(policy?.status)}</div>
          {policy && <div style={{display:'flex',flexDirection:'column',gap:11}}>
            {[['Weekly Premium',fmt(policy.weeklyPremium),'var(--text)'],['Max Weekly Payout',fmt(policy.maxWeeklyPayout),'var(--accent)'],['Coverage Amount',fmt(policy.coverageAmount),'var(--text)']].map(([l,v,c])=>(
              <div key={l} className="flex jb"><span className="c-m">{l}</span><span style={{fontWeight:700,color:c}}>{v}</span></div>
            ))}
            <div className="flex jb"><span className="c-m">Risk Level</span><span className={`badge ${policy.riskLevel==='Low'?'bg':policy.riskLevel==='Medium'?'bo':'br'}`}>{policy.riskLevel||'Medium'}</span></div>
            <div className="div" style={{margin:'4px 0'}}/>
            <div><div className="c-m" style={{marginBottom:6,fontSize:12}}>Covered Events</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:5}}>{(policy.triggers||[]).map(t=><span key={t} className="badge bb">{t.replace('_',' ')}</span>)}</div>
            </div>
          </div>}
        </div>

        <div className="card">
          <div className="sh">
            <div className="st flex aic" style={{gap:7}}><Brain size={15} color="var(--accent)"/>AI Risk Profile</div>
            {policy?.aiProvider && <AIBadge provider={policy.aiProvider}/>}
          </div>

          {/* Key Risks from Groq */}
          {policy?.keyRisks && policy.keyRisks.length > 0 && (
            <div style={{marginBottom:14}}>
              {policy.keyRisks.map((r,i)=>(
                <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                  <div style={{width:5,height:5,borderRadius:'50%',background:'var(--orange)',flexShrink:0}}/>
                  <span className="c-2" style={{fontSize:12.5}}>{r}</span>
                </div>
              ))}
            </div>
          )}

          {policy?.riskFactors?.geoRisk ? (
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {[
                ['Geographic',  policy.riskFactors.geoRisk?.label],
                ['Platform',    policy.riskFactors.platRisk?.label],
                ['Hours',       policy.riskFactors.hourRisk?.label],
                ['Season',      policy.riskFactors.seasRisk?.label],
                ['Claim Hist.', policy.riskFactors.claimRisk?.label],
              ].map(([l,v])=>(
                <div key={l} className="flex jb aic">
                  <span className="c-m" style={{fontSize:12}}>{l}</span>
                  <span className="c-2" style={{fontSize:12}}>{v||'—'}</span>
                </div>
              ))}
              <div style={{marginTop:6}}>
                <div className="flex jb" style={{marginBottom:5}}><span className="c-m" style={{fontSize:12}}>Overall Risk</span><span className="mono" style={{fontSize:11,color:'var(--accent)',fontWeight:700}}>{((policy.riskScore||0)*100).toFixed(0)}/100</span></div>
                <div className="rb"><div className={`rf ${policy.riskLevel==='Low'?'rfl':policy.riskLevel==='High'?'rfh':'rfm'}`} style={{width:`${(policy.riskScore||0)*100}%`}}/></div>
              </div>
            </div>
          ) : null}

          {policy?.explanation && <p className="c-m" style={{fontSize:12,fontStyle:'italic',marginTop:12,lineHeight:1.5,padding:'10px',background:'var(--bg3)',borderRadius:7,border:'1px solid var(--border)'}}>{policy.explanation}</p>}
        </div>
      </div>

      <div className="card">
        <div className="sh"><div className="st">Recent Claims</div><button className="btn btn-s btn-sm" onClick={()=>nav('/claims')}>View All</button></div>
        {claims?.length > 0 ? (
          <div className="tw">
            <table>
              <thead><tr><th>Disruption</th><th>Date</th><th>Hours Lost</th><th>Payout</th><th>Source</th><th>AI</th><th>Status</th></tr></thead>
              <tbody>{[...claims].reverse().slice(0,6).map(c=>(
                <tr key={c.id}>
                  <td style={{fontWeight:600}}>{c.disruptionLabel}</td>
                  <td className="c-2">{new Date(c.triggeredAt).toLocaleDateString('en-IN')}</td>
                  <td>{c.hoursLost}h</td>
                  <td style={{fontWeight:700,color:c.payoutAmount>0?'var(--accent)':'var(--text3)'}}>{fmt(c.payoutAmount)}</td>
                  <td><span className="badge bgr">{c.source==='parametric_auto'?'⚡ AUTO':'👤 MANUAL'}</span></td>
                  <td><AIBadge provider={c.aiProvider}/></td>
                  <td>{sb(c.status)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : (
          <div style={{textAlign:'center',padding:'36px',color:'var(--text3)'}}><Clock size={30} style={{marginBottom:8,opacity:.4}}/><p>No claims yet. They trigger automatically during disruptions in your city.</p></div>
        )}
      </div>
    </div>
  );
}
