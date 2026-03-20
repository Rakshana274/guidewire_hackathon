import React, { useState, useEffect } from 'react';
import { simulateDisruption, getDisruptions, resolveDisruption } from '../services/api';
import { Zap, CheckCircle, AlertTriangle, Activity, Brain } from 'lucide-react';
const DTYPES = [
  {type:'heavy_rain',label:'🌧️ Heavy Rainfall',fields:[{key:'rainfallMm',label:'Rainfall (mm)',def:65}]},
  {type:'flood',label:'🌊 Flood Alert',fields:[{key:'severity',label:'Severity (0-1)',def:0.85}]},
  {type:'extreme_heat',label:'🌡️ Extreme Heat',fields:[{key:'tempCelsius',label:'Temperature (°C)',def:45}]},
  {type:'curfew',label:'🚫 Curfew',fields:[{key:'severity',label:'Coverage (0-1)',def:0.8}]},
  {type:'strike',label:'✊ Local Strike',fields:[{key:'severity',label:'Zone Coverage (0-1)',def:0.7}]},
  {type:'pollution',label:'🌫️ Pollution',fields:[{key:'aqi',label:'AQI Level',def:450}]},
];
const CITIES = ['Mumbai','Delhi','Bengaluru','Chennai','Hyderabad','Kolkata','Pune'];
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function SimulateDisruption() {
  const [sel, setSel]   = useState(DTYPES[0]);
  const [city, setCity] = useState('Mumbai');
  const [zone, setZone] = useState('');
  const [params, setParams] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setL] = useState(false);
  const [disruptions, setDisruptions] = useState([]);
  const loadD = async () => { try{const r=await getDisruptions();setDisruptions(r.data.disruptions||[]);}catch{} };
  useEffect(()=>{loadD();},[]);

  const simulate = async () => {
    setL(true); setResult(null);
    try {
      const payload = { type:sel.type, city, zone:zone||city, severity:parseFloat(params.severity)||0.8, ...params };
      const r = await simulateDisruption(payload);
      setResult(r.data); loadD();
    } catch(e){alert(e.response?.data?.error||'Error');} finally{setL(false);}
  };

  return (
    <div>
      <div className="ph"><h1 className="pt">Simulate Disruption</h1><p className="ps">Trigger parametric events — Groq AI analyzes each event and auto-processes claims</p></div>
      <div className="g2" style={{alignItems:'start'}}>
        <div className="card card-lg">
          <div className="flex aic" style={{gap:8,marginBottom:18}}><Activity size={16} color="var(--accent)"/><h3 style={{fontSize:15}}>Event Simulator</h3></div>
          <div style={{marginBottom:18}}>
            <label className="fl">Disruption Type</label>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:7}}>
              {DTYPES.map(d=>(
                <button key={d.type} onClick={()=>{setSel(d);setParams({});}} style={{padding:'9px 11px',borderRadius:8,border:`1px solid ${sel.type===d.type?'var(--accent)':'var(--border)'}`,background:sel.type===d.type?'var(--aglow)':'var(--bg3)',color:sel.type===d.type?'var(--accent)':'var(--text2)',cursor:'pointer',fontSize:13,fontWeight:500,transition:'all .14s',textAlign:'left'}}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div className="g2">
            <div className="fg"><label className="fl">City</label>
              <select className="fsel" value={city} onChange={e=>setCity(e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="fg"><label className="fl">Zone (optional)</label>
              <input className="fi" value={zone} onChange={e=>setZone(e.target.value)} placeholder={`e.g. Central ${city}`}/></div>
          </div>
          {sel.fields.map(f=>(
            <div className="fg" key={f.key}><label className="fl">{f.label}</label>
              <input className="fi" type="number" step="0.01" value={params[f.key]??f.def} onChange={e=>setParams(p=>({...p,[f.key]:e.target.value}))}/></div>
          ))}
          <div className="alert a-inf" style={{marginBottom:16,fontSize:12}}>
            <Brain size={13}/> Groq AI (llama3-8b) will analyze this event, decide if threshold is met, estimate hours lost, and auto-trigger claims for affected workers.
          </div>
          <button className="btn btn-p btn-full btn-lg" onClick={simulate} disabled={loading}>
            {loading?<><span className="spin"/> Groq AI analyzing...</>:<><Zap size={15}/> Trigger {sel.label} in {city}</>}
          </button>

          {result&&(
            <div style={{marginTop:18}}>
              <div className={`alert ${result.triggerResult?.triggered?'a-ok':'a-wrn'}`} style={{marginBottom:12}}>
                {result.triggerResult?.triggered?<CheckCircle size={14}/>:<AlertTriangle size={14}/>}
                <div>
                  <strong>{result.message}</strong>
                  {result.triggerResult?.reason&&<div style={{fontSize:12,marginTop:3,opacity:.85}}>{result.triggerResult.reason}</div>}
                  {result.triggerResult?.severity&&<div style={{fontSize:12,marginTop:2}}>AI Severity: <strong>{result.triggerResult.severity}</strong> · Est. hours lost: <strong>{result.triggerResult.estimatedHoursLost}h</strong></div>}
                  {result.triggerResult?.source&&<div style={{fontSize:11,marginTop:2,opacity:.7}}>Source: {result.triggerResult.source}</div>}
                </div>
              </div>
              {result.autoTriggeredClaims?.length>0&&(
                <div>
                  <div className="c-m" style={{fontSize:12,marginBottom:8}}>Auto-processed claims:</div>
                  {result.autoTriggeredClaims.map(c=>(
                    <div key={c.id} style={{padding:'10px 12px',background:'var(--bg3)',borderRadius:8,marginBottom:6,border:`1px solid ${c.fraudFlag?'rgba(255,71,87,.2)':'rgba(0,229,160,.2)'}`}}>
                      <div className="flex jb aic">
                        <span style={{fontWeight:600,fontSize:13}}>{c.workerName}</span>
                        <span style={{color:c.fraudFlag?'var(--red)':'var(--accent)',fontWeight:700,fontSize:13}}>{c.fraudFlag?'🚩 Flagged for review':`✅ ${fmt(c.payoutAmount)} paid`}</span>
                      </div>
                      <div className="c-m" style={{fontSize:11}}>{c.hoursLost}h lost · Fraud score: {(c.fraudScore*100).toFixed(0)}% · AI: {c.aiSource||'rule_based'}</div>
                      {c.fraudKeyReason&&<div style={{fontSize:11,color:'var(--orange)',marginTop:2}}>{c.fraudKeyReason}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <div className="sh"><div className="st">Disruption Log</div><button className="btn btn-s btn-sm" onClick={loadD}>Refresh</button></div>
          <div style={{display:'flex',flexDirection:'column',gap:9,maxHeight:540,overflowY:'auto'}}>
            {disruptions.length===0&&<p className="c-m" style={{textAlign:'center',padding:24}}>No disruptions yet</p>}
            {[...disruptions].reverse().map(d=>(
              <div key={d.id} style={{padding:'11px 12px',background:'var(--bg3)',borderRadius:8,border:`1px solid ${d.status==='active'?'rgba(0,229,160,.18)':'var(--border)'}`}}>
                <div className="flex jb aic" style={{marginBottom:7}}>
                  <div className="flex aic" style={{gap:6}}>{d.status==='active'&&<span className="ddot"/>}<span style={{fontWeight:700,fontSize:13}}>{d.label}</span></div>
                  <span className={`badge ${d.status==='active'?'bg':'bgr'}`}>{d.status.toUpperCase()}</span>
                </div>
                <div className="c-m" style={{fontSize:12,marginBottom:6}}>{d.city} · {d.zone}</div>
                <div style={{display:'flex',gap:14,fontSize:11}}>
                  <span className="c-m">Sev <strong style={{color:'var(--text)'}}>{(d.severity*100).toFixed(0)}%</strong></span>
                  <span className="c-m">Claims <strong style={{color:'var(--accent)'}}>{d.claimsTriggered}</strong></span>
                  <span className="c-m">Workers <strong style={{color:'var(--orange)'}}>{d.workersAffected}</strong></span>
                  {d.aiSeverity&&<span className="c-m">AI: <strong style={{color:'var(--blue)'}}>{d.aiSeverity}</strong></span>}
                </div>
                {d.triggerResult?.recommendation&&<div style={{fontSize:11,color:'var(--text2)',marginTop:5,fontStyle:'italic'}}>{d.triggerResult.recommendation}</div>}
                {d.status==='active'&&<button className="btn btn-s btn-sm" style={{marginTop:8}} onClick={async()=>{await resolveDisruption(d.id);loadD();}}>Mark Resolved</button>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
