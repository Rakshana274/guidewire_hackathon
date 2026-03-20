import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, AlertCircle, CheckCircle, Brain } from 'lucide-react';

const PLATFORMS = ['Zomato','Swiggy','Zepto','Blinkit','Amazon','Flipkart','Dunzo'];
const CITIES    = ['Mumbai','Delhi','Bengaluru','Chennai','Hyderabad','Kolkata','Pune','Ahmedabad'];

export default function Register() {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name:'', phone:'', email:'', password:'', platform:'Zomato', city:'Mumbai', zone:'', avgWeeklyEarning:'3500', workingDays:'6', hoursPerDay:'8' });
  const [result, setResult] = useState(null);
  const [err, setErr]   = useState('');
  const [loading, setL] = useState(false);
  const { register }    = useAuth();
  const nav             = useNavigate();
  const set = (k,v) => setF(p => ({...p,[k]:v}));

  const handleSubmit = async e => {
    e.preventDefault(); setL(true); setErr('');
    try { const r = await register(f); setResult(r); setStep(3); }
    catch (x) { setErr(x.response?.data?.error || 'Registration failed'); }
    finally { setL(false); }
  };

  if (step === 3 && result) {
    const ra = result.riskAssessment;
    const col = ra.riskLevel === 'Low' ? 'var(--accent)' : ra.riskLevel === 'Medium' ? 'var(--yellow)' : 'var(--red)';
    const bc  = ra.riskLevel === 'Low' ? 'bg' : ra.riskLevel === 'Medium' ? 'bo' : 'br';
    return (
      <div className="auth-pg">
        <div className="auth-card" style={{ maxWidth:500 }}>
          <div style={{ textAlign:'center', marginBottom:22 }}>
            <div style={{ display:'inline-flex', width:52, height:52, background:'var(--aglow)', border:'1px solid rgba(0,229,160,.2)', borderRadius:14, alignItems:'center', justifyContent:'center', marginBottom:12 }}>
              <CheckCircle size={26} color="var(--accent)"/>
            </div>
            <h2 style={{ fontSize:20 }}>Welcome, {result.worker.name}!</h2>
            <p className="c-m" style={{ fontSize:13 }}>AI risk profile generated</p>
          </div>

          <div className="card" style={{ background:'var(--bg3)', marginBottom:14 }}>
            <div className="flex aic gap2" style={{ marginBottom:12, gap:8 }}>
              <Brain size={15} color="var(--accent)"/>
              <span style={{ fontWeight:600, fontSize:13 }}>AI Risk Assessment</span>
              <span className={`badge ${bc}`}>{ra.riskLevel} Risk</span>
            </div>
            <div style={{ marginBottom:10 }}>
              <div className="rb"><div className={`rf rf${ra.riskLevel.toLowerCase()[0]}`} style={{ width:`${ra.riskScore*100}%` }}/></div>
              <div className="flex jb" style={{ marginTop:4 }}>
                <span className="c-m" style={{ fontSize:11 }}>Risk Score</span>
                <span className="mono" style={{ fontSize:11, color:col, fontWeight:700 }}>{(ra.riskScore*100).toFixed(0)}/100</span>
              </div>
            </div>
            <p className="c-m" style={{ fontSize:12, fontStyle:'italic' }}>{ra.explanation}</p>
          </div>

          <div className="g3" style={{ marginBottom:18 }}>
            {[['WEEKLY PREMIUM', `₹${ra.weeklyPremium}`, 'var(--accent)'],['MAX PAYOUT', `₹${ra.maxWeeklyPayout}`, 'var(--blue)'],['COVERAGE', `₹${ra.coverageAmount}`, 'var(--orange)']].map(([l,v,c]) => (
              <div key={l} className="card" style={{ background:'var(--bg3)', textAlign:'center' }}>
                <div className="c-m" style={{ fontSize:10, marginBottom:4 }}>{l}</div>
                <div style={{ fontSize:19, fontWeight:800, color:c, fontFamily:'var(--ff)' }}>{v}</div>
              </div>
            ))}
          </div>

          <button className="btn btn-p btn-full btn-lg" onClick={() => nav('/dashboard')}>
            Activate Policy & Start →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-pg">
      <div className="auth-card" style={{ maxWidth:500 }}>
        <div className="flex aic jb" style={{ marginBottom:26, gap:12 }}>
          <div className="flex aic" style={{ gap:10 }}>
            <Shield size={22} color="var(--accent)"/>
            <div><div className="logo" style={{ fontSize:19 }}>GigShield</div><div className="c-m" style={{ fontSize:11 }}>Partner Registration</div></div>
          </div>
          <div style={{ display:'flex', gap:5 }}>
            {[1,2].map(s => <div key={s} style={{ width:26, height:4, borderRadius:2, background: step>=s ? 'var(--accent)' : 'var(--border)' }}/>)}
          </div>
        </div>

        {err && <div className="alert a-err" style={{ marginBottom:14 }}><AlertCircle size={14}/> {err}</div>}

        <form onSubmit={step === 1 ? e => { e.preventDefault(); setStep(2); } : handleSubmit}>
          {step === 1 && <>
            <div style={{ fontWeight:600, fontSize:14, marginBottom:18 }}>Personal Details</div>
            <div className="g2">
              <div className="fg"><label className="fl">Full Name</label><input className="fi" value={f.name} onChange={e=>set('name',e.target.value)} placeholder="Rajan Kumar" required/></div>
              <div className="fg"><label className="fl">Phone Number</label><input className="fi" value={f.phone} onChange={e=>set('phone',e.target.value)} placeholder="9876543210" required/></div>
            </div>
            <div className="fg"><label className="fl">Email Address</label><input className="fi" type="email" value={f.email} onChange={e=>set('email',e.target.value)} placeholder="you@email.com" required/></div>
            <div className="fg"><label className="fl">Password</label><input className="fi" type="password" value={f.password} onChange={e=>set('password',e.target.value)} placeholder="Min 6 chars" required minLength={6}/></div>
            <button className="btn btn-p btn-full" type="submit">Continue to Work Details →</button>
          </>}

          {step === 2 && <>
            <div style={{ fontWeight:600, fontSize:14, marginBottom:18 }}>Work Profile <span className="c-m" style={{ fontSize:12 }}>(AI uses this for risk calculation)</span></div>
            <div className="g2">
              <div className="fg"><label className="fl">Platform</label>
                <select className="fsel" value={f.platform} onChange={e=>set('platform',e.target.value)}>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></div>
              <div className="fg"><label className="fl">City</label>
                <select className="fsel" value={f.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="fg"><label className="fl">Zone / Delivery Area</label><input className="fi" value={f.zone} onChange={e=>set('zone',e.target.value)} placeholder="e.g., Andheri West"/></div>
            <div className="g3">
              <div className="fg"><label className="fl">Avg Weekly Earning (₹)</label><input className="fi" type="number" value={f.avgWeeklyEarning} onChange={e=>set('avgWeeklyEarning',e.target.value)} min={500}/></div>
              <div className="fg"><label className="fl">Days/Week</label>
                <select className="fsel" value={f.workingDays} onChange={e=>set('workingDays',e.target.value)}>{[3,4,5,6,7].map(d=><option key={d}>{d}</option>)}</select></div>
              <div className="fg"><label className="fl">Hours/Day</label>
                <select className="fsel" value={f.hoursPerDay} onChange={e=>set('hoursPerDay',e.target.value)}>{[4,5,6,7,8,9,10,12].map(h=><option key={h}>{h}</option>)}</select></div>
            </div>
            <div className="flex gap2" style={{ gap:8 }}>
              <button className="btn btn-s f1" type="button" onClick={()=>setStep(1)}>← Back</button>
              <button className="btn btn-p f1" type="submit" disabled={loading}>
                {loading ? <><span className="spin"/> Processing...</> : '🤖 Get AI Risk Profile'}
              </button>
            </div>
          </>}
        </form>

        <div style={{ textAlign:'center', marginTop:18 }}>
          <span className="c-m" style={{ fontSize:13 }}>Already registered? </span>
          <Link to="/login" style={{ color:'var(--accent)', fontSize:13, fontWeight:600 }}>Sign In</Link>
        </div>
      </div>
    </div>
  );
}
