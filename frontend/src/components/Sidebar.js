import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LayoutDashboard, FileText, AlertTriangle, Wallet, LogOut, Users, BarChart3, Zap, CloudRain, Activity } from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const isAdmin = user?.role === 'admin';

  const NI = ({ label, icon, path }) => (
    <button className={`ni ${loc.pathname === path ? 'active' : ''}`} onClick={() => nav(path)}>
      {icon} {label}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="s-logo">
        <div className="flex aic gap2" style={{ gap: 10 }}>
          <div style={{ width:32, height:32, background:'var(--aglow)', border:'1px solid rgba(0,229,160,.25)', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Shield size={17} color="var(--accent)" />
          </div>
          <div><div className="logo">GigShield</div><div className="logo-sub">{isAdmin ? 'Admin Console' : 'Income Shield'}</div></div>
        </div>
      </div>

      <nav className="s-nav">
        <div className="nav-sec">Navigation</div>
        {isAdmin ? <>
          <NI label="Overview"    icon={<BarChart3 size={15}/>}      path="/admin" />
          <NI label="Workers"     icon={<Users size={15}/>}          path="/admin/workers" />
          <NI label="Policies"    icon={<FileText size={15}/>}       path="/admin/policies" />
          <NI label="Claims"      icon={<AlertTriangle size={15}/>}  path="/admin/claims" />
          <NI label="Disruptions" icon={<CloudRain size={15}/>}      path="/admin/disruptions" />
          <div className="nav-sec" style={{ marginTop:14 }}>Tools</div>
          <NI label="Simulate Event" icon={<Zap size={15}/>}        path="/admin/simulate" />
        </> : <>
          <NI label="Dashboard" icon={<LayoutDashboard size={15}/>}  path="/dashboard" />
          <NI label="My Policy" icon={<FileText size={15}/>}         path="/policy" />
          <NI label="Claims"    icon={<AlertTriangle size={15}/>}    path="/claims" />
          <NI label="Payouts"   icon={<Wallet size={15}/>}           path="/payouts" />
        </>}
      </nav>

      <div className="s-foot">
        <div className="s-user">
          <div className="s-user-name">{user?.name}</div>
          <div className="s-user-email">{user?.email}</div>
          {!isAdmin && user?.platform && <div className="s-user-plat">⚡ {user.platform} Partner</div>}
        </div>
        <button className="ni" style={{ color:'var(--red)', width:'100%' }} onClick={logout}>
          <LogOut size={15}/> Sign Out
        </button>
      </div>
    </aside>
  );
}
