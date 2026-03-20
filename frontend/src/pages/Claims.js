import React, { useEffect, useState } from 'react';
import { getClaims, submitClaim } from '../services/api';
import { AlertTriangle, CheckCircle, XCircle, Brain, Plus, Clock } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
const DTYPES = [
  {value:'heavy_rain',label:'Heavy Rainfall'},{value:'flood',label:'Flooding'},
  {value:'extreme_heat',label:'Extreme Heat'},{value:'curfew',label:'Curfew'},
  {value:'strike',label:'Local Strike'},{value:'pollution',label:'Severe Pollution'},
];
export default function Claims() {
  const [claims, setClaims]   = useState([]);
  const [showForm, setShow]   = useState(false);
  const [form, setForm]       = useState({ disruptionType:'heavy_rain', hoursLost:4, notes:'' });
  const [result, setResult]   = useState(null);
  const [loading, setL]       = useState(true);
  const [submitting, setSub]  = useState(false);
  const [err, setErr]         = useState('');
  const load = async () => { try { const r=await getClaims(); setClaims(r.data.claims||[]); } catch {} finally { setL(false); } };
  useEffect(() => { load(); }, []);

  const handleSubmit = async e => {
    e.preventDefault(); setSub(true); setErr(''); setResult(null);
    try { const r = await submitClaim(form); setResult(r.data); load(); }
    catch (x) { setErr(x.response?.data?.error||'Submission failed'); }
    finally { setSub(false); }
  };

  if (loading) return <div className="loading"><div className="spin"/></div>;

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h1 className="pt">My Claims</h1><p className="ps">Auto-triggered and manual income protection claims</p></div>
        <button className="btn btn-p" onClick={() => { setShow(!showForm); setResult(null); setErr(''); }}>
          <Plus size={14}/> {showForm?'Cancel':'Report Disruption'}
        </button>
      </div>

      {showForm && (
        <div className="card card-lg" style={{marginBottom:22}}>
          <div className="flex aic" style={{gap:8,marginBottom:18}}>
            <Brain size={17} color="var(--accent)"/>
            <h3 style={{fontSize:15}}>Submit Claim — AI Fraud Check Runs Automatically</h3>
          </div>
          {err    && <div className="alert a-err" style={{marginBottom:14}}><XCircle size={13}/> {err}</div>}
          {result && (
            <div className={`alert ${result.claim?.fraudFlag?'a-wrn':'a-ok'}`} style={{marginBottom:14}}>
              {result.claim?.fraudFlag
                ? <><AlertTriangle size={13}/><div><strong>Flagged for review.</strong> Fraud score: {(result.fraudResult.fraudScore*100).toFixed(0)}%. <br/><small>{result.fraudResult.explanation}</small></div></>
                : <><CheckCircle size={13}/> Claim approved! <strong>{fmt(result.payout?.amount)}</strong> sent to your wallet.</>}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="g3">
              <div className="fg"><label className="fl">Disruption Type</label>
                <select className="fsel" value={form.disruptionType} onChange={e=>setForm(p=>({...p,disruptionType:e.target.value}))}>{DTYPES.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select></div>
              <div className="fg"><label className="fl">Hours Unable to Work</label>
                <input className="fi" type="number" min={1} max={12} value={form.hoursLost} onChange={e=>setForm(p=>({...p,hoursLost:parseInt(e.target.value)||1}))}/></div>
              <div className="fg"><label className="fl">Notes (optional)</label>
                <input className="fi" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Extra context..."/></div>
            </div>
            <button className="btn btn-p" type="submit" disabled={submitting}>
              {submitting?<><span className="spin"/> Running AI check...</>:<><Brain size={13}/> Submit Claim</>}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <div className="sh"><div className="st">Claims History ({claims.length})</div></div>
        {claims.length===0
          ? <div style={{textAlign:'center',padding:'42px',color:'var(--text3)'}}><Clock size={30} style={{marginBottom:8,opacity:.4}}/><p>No claims yet. They trigger automatically during disruptions.</p></div>
          : <div className="tw"><table>
              <thead><tr><th>Disruption</th><th>Date</th><th>Hrs Lost</th><th>Payout</th><th>Fraud Score</th><th>Source</th><th>Status</th></tr></thead>
              <tbody>{[...claims].reverse().map(c=>(
                <tr key={c.id}>
                  <td style={{fontWeight:600}}>{c.disruptionLabel}</td>
                  <td className="c-2">{new Date(c.triggeredAt).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
                  <td>{c.hoursLost}h</td>
                  <td style={{fontWeight:700,color:c.payoutAmount>0?'var(--accent)':'var(--text3)'}}>{fmt(c.payoutAmount)}</td>
                  <td><div className={`fg-c ${c.fraudScore<0.3?'fg-ok':c.fraudScore<0.55?'fg-sus':'fg-hi'}`}>{c.fraudFlag?<XCircle size={11}/>:<CheckCircle size={11}/>}{(c.fraudScore*100).toFixed(0)}%</div></td>
                  <td><span className="badge bgr">{c.source==='parametric_auto'?'⚡ AUTO':'👤 MANUAL'}</span></td>
                  <td><span className={`badge ${c.status==='paid'||c.status==='approved'?'bg':c.status==='flagged'?'br':'bgr'}`}>{c.status.toUpperCase()}</span></td>
                </tr>
              ))}</tbody>
            </table></div>
        }
      </div>
    </div>
  );
}
