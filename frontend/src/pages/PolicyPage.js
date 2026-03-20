// PolicyPage.js
import React, { useEffect, useState } from 'react';
import { getMe, activatePolicy, renewPolicy } from '../services/api';
import { Shield, CheckCircle, AlertTriangle, Zap, RefreshCw, Brain } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function PolicyPage() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { try { const r = await getMe(); setData(r.data); } catch {} };
  useEffect(() => { load(); }, []);
  if (!data) return <div className="loading"><div className="spin"/></div>;
  const { worker, policy } = data;
  const active = policy?.status === 'active';
  const doActivate = async () => { setBusy(true); try { await activatePolicy(); load(); } catch(e){alert(e.response?.data?.error);} finally{setBusy(false);} };
  const doRenew   = async () => { setBusy(true); try { await renewPolicy(); load(); }    catch(e){alert(e.response?.data?.error);} finally{setBusy(false);} };
  return (
    <div>
      <div className="ph"><h1 className="pt">My Insurance Policy</h1><p className="ps">Weekly parametric income protection</p></div>
      {!active && <div className="alert a-wrn" style={{marginBottom:20}}><AlertTriangle size={14}/><div><strong>Policy not active.</strong> Pay weekly premium to start coverage. <button className="btn btn-p btn-sm" style={{marginLeft:10}} onClick={doActivate} disabled={busy}>{busy?<span className="spin"/>:<><Zap size={13}/> Activate — {fmt(policy?.weeklyPremium)}/week</>}</button></div></div>}
      {active && <div className="alert a-ok" style={{marginBottom:20}}><CheckCircle size={14}/><strong>Active</strong> — Renewing {new Date(policy.renewalDate).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}. <button className="btn btn-o btn-sm" style={{marginLeft:10}} onClick={doRenew} disabled={busy}>{busy?<span className="spin"/>:<><RefreshCw size={12}/> Renew Week</>}</button></div>}
      <div className="g2">
        <div className="card card-lg">
          <div className="sh"><div className="st">Policy Details</div><span className={`badge ${active?'bg':'bo'}`}>{policy?.status?.replace('_',' ').toUpperCase()}</span></div>
          <div style={{display:'flex',flexDirection:'column',gap:14}}>
            {[['Worker',worker.name],['Platform',worker.platform],['City',worker.city],['Zone',worker.zone],['Weekly Premium',fmt(policy?.weeklyPremium)],['Max Weekly Payout',fmt(policy?.maxWeeklyPayout)],['Coverage Amount',fmt(policy?.coverageAmount)],['Total Premiums Paid',fmt(policy?.totalPremiumsPaid)],['Risk Level',policy?.riskLevel||'—']].map(([l,v])=>(
              <div key={l} className="flex jb" style={{borderBottom:'1px solid var(--border)',paddingBottom:10}}>
                <span className="c-m">{l}</span><span style={{fontWeight:600}}>{v}</span>
              </div>
            ))}
            <div><div className="c-m" style={{marginBottom:8}}>Covered Disruption Events</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{(policy?.triggers||[]).map(t=><span key={t} className="badge bb">{t.replace('_',' ')}</span>)}</div>
            </div>
          </div>
        </div>
        <div className="card card-lg">
          <div className="sh"><div className="st flex aic" style={{gap:7}}><Brain size={15} color="var(--accent)"/>AI Risk Factors</div></div>
          {policy?.riskFactors?.geoRisk ? (
            <div style={{display:'flex',flexDirection:'column',gap:14}}>
              {[
                ['Geographic Risk',policy.riskFactors.geoRisk?.city,policy.riskFactors.geoRisk?.label],
                ['Zone Risk','',policy.riskFactors.zoneRisk?.label||policy.riskFactors.geoRisk?.zone],
                ['Platform Exposure',policy.riskFactors.platRisk?.platform,policy.riskFactors.platRisk?.label],
                ['Working Hours','',policy.riskFactors.hourRisk?.label],
                ['Seasonal Risk','',policy.riskFactors.seasRisk?.label],
              ].map(([l,sub,v])=>(
                <div key={l} className="flex jb aic" style={{borderBottom:'1px solid var(--border)',paddingBottom:10}}>
                  <div><div style={{fontWeight:500,fontSize:13}}>{l}</div>{sub&&<div className="c-m" style={{fontSize:11}}>{sub}</div>}</div>
                  <span className="c-2" style={{fontSize:12,textAlign:'right',maxWidth:130}}>{v}</span>
                </div>
              ))}
              {policy.explanation && <div className="alert a-inf" style={{marginTop:8}}><Brain size={13}/> <em style={{fontSize:12}}>{policy.explanation}</em></div>}
            </div>
          ):<p className="c-m">Risk data unavailable</p>}
        </div>
      </div>
    </div>
  );
}
