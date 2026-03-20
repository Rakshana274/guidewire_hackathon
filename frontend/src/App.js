import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import AIChat from './components/AIChat';
import Login from './pages/Login';
import Register from './pages/Register';
import WorkerDashboard from './pages/WorkerDashboard';
import PolicyPage from './pages/PolicyPage';
import Claims from './pages/Claims';
import Payouts from './pages/Payouts';
import AdminDashboard from './pages/AdminDashboard';
import AdminWorkers from './pages/AdminWorkers';
import AdminPolicies from './pages/AdminPolicies';
import AdminClaims from './pages/AdminClaims';
import AdminDisruptions from './pages/AdminDisruptions';
import SimulateDisruption from './pages/SimulateDisruption';
import './index.css';

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading"><div className="spin"/><p style={{color:'var(--text3)',marginTop:8,fontSize:13}}>Loading GigShield...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return (
    <div className="layout">
      <Sidebar />
      <main className="main">{children}</main>
      {user.role !== 'admin' && <AIChat />}
    </div>
  );
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading"><div className="spin"/></div>;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={<PublicOnly><Login/></PublicOnly>} />
          <Route path="/register" element={<PublicOnly><Register/></PublicOnly>} />
          <Route path="/dashboard" element={<Protected><WorkerDashboard/></Protected>} />
          <Route path="/policy"    element={<Protected><PolicyPage/></Protected>} />
          <Route path="/claims"    element={<Protected><Claims/></Protected>} />
          <Route path="/payouts"   element={<Protected><Payouts/></Protected>} />
          <Route path="/admin"               element={<Protected adminOnly><AdminDashboard/></Protected>} />
          <Route path="/admin/workers"        element={<Protected adminOnly><AdminWorkers/></Protected>} />
          <Route path="/admin/policies"       element={<Protected adminOnly><AdminPolicies/></Protected>} />
          <Route path="/admin/claims"         element={<Protected adminOnly><AdminClaims/></Protected>} />
          <Route path="/admin/disruptions"    element={<Protected adminOnly><AdminDisruptions/></Protected>} />
          <Route path="/admin/simulate"       element={<Protected adminOnly><SimulateDisruption/></Protected>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
