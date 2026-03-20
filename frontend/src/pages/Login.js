import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Zap, AlertCircle } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [pass, setPass]   = useState('');
  const [err, setErr]     = useState('');
  const [loading, setL]   = useState(false);
  const { login }         = useAuth();
  const nav               = useNavigate();

  const go = async (e, p) => { e?.preventDefault(); setL(true); setErr('');
    try { const u = await login(e ? email : e, p || pass); nav(u.role === 'admin' ? '/admin' : '/dashboard'); }
    catch (x) { setErr(x.response?.data?.error || 'Login failed'); }
    finally { setL(false); }
  };

  const demo = async (em, pw) => { setEmail(em); setPass(pw); setL(true); setErr('');
    try { const u = await login(em, pw); nav(u.role === 'admin' ? '/admin' : '/dashboard'); }
    catch { setErr('Demo login failed'); } finally { setL(false); }
  };

  return (
    <div className="auth-pg">
      <div className="auth-card">
        <div style={{ textAlign:'center', marginBottom:30 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:54, height:54, background:'var(--aglow)', border:'1px solid rgba(0,229,160,.2)', borderRadius:15, marginBottom:14 }}>
            <Shield size={26} color="var(--accent)" />
          </div>
          <div className="logo" style={{ fontSize:27, marginBottom:4 }}>GigShield</div>
          <div className="c-m" style={{ fontSize:13 }}>AI-Powered Parametric Income Protection</div>
        </div>

        {err && <div className="alert a-err" style={{ marginBottom:18 }}><AlertCircle size={15}/> {err}</div>}

        <form onSubmit={e => go(e)}>
          <div className="fg"><label className="fl">Email</label>
            <input className="fi" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" required /></div>
          <div className="fg"><label className="fl">Password</label>
            <input className="fi" type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" required /></div>
          <button className="btn btn-p btn-full btn-lg" type="submit" disabled={loading}>
            {loading ? <span className="spin"/> : <><Zap size={15}/> Sign In</>}
          </button>
        </form>

        <div className="div"/>
        <div style={{ marginBottom:14 }}>
          <div className="c-m" style={{ fontSize:11.5, textAlign:'center', marginBottom:10 }}>Quick Demo Access</div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-s btn-sm f1" onClick={() => demo('rajan@example.com','password123')}>🧑‍💼 Worker Demo</button>
            <button className="btn btn-s btn-sm f1" onClick={() => demo('priya@example.com','password123')}>👩 Worker Demo 2</button>
            <button className="btn btn-s btn-sm f1" onClick={() => demo('admin@gigshield.in','admin123')}>🛡️ Admin</button>
          </div>
        </div>

        <div style={{ textAlign:'center', marginTop:18 }}>
          <span className="c-m" style={{ fontSize:13 }}>New delivery partner? </span>
          <Link to="/register" style={{ color:'var(--accent)', fontSize:13, fontWeight:600 }}>Register Free</Link>
        </div>
      </div>
    </div>
  );
}
