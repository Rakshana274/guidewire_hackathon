import React, { useEffect, useState } from 'react';
import { getMe } from '../services/api';
import { Wallet, CheckCircle, Clock } from 'lucide-react';
const fmt = n => `₹${(n||0).toLocaleString('en-IN')}`;
export default function Payouts() {
  const [data, setData] = useState(null);
  useEffect(() => { getMe().then(r=>setData(r.data)).catch(()=>{}); }, []);
  if (!data) return <div className="loading"><div className="spin"/></div>;
  const { payouts, worker } = data;
  const total = payouts.reduce((s,p)=>s+p.amount,0);
  return (
    <div>
      <div className="ph"><h1 className="pt">Payouts</h1><p className="ps">Income protection payouts received</p></div>
      <div className="g3" style={{marginBottom:22}}>
        <div className="sc g"><div className="sc-ico"><Wallet size={19}/></div><div className="sc-label">Total Received</div><div className="sc-val c-acc">{fmt(total)}</div><div className="sc-sub">{payouts.length} payouts</div></div>
        <div className="sc b"><div className="sc-label">Wallet Balance</div><div className="sc-val" style={{color:'var(--blue)'}}>{fmt(worker.walletBalance)}</div><div className="sc-sub">Available to withdraw</div></div>
        <div className="sc o"><div className="sc-label">Avg Per Payout</div><div className="sc-val" style={{color:'var(--orange)'}}>{payouts.length>0?fmt(Math.round(total/payouts.length)):'—'}</div><div className="sc-sub">Per claim</div></div>
      </div>
      <div className="card">
        <div className="sh"><div className="st">Payout History</div></div>
        {payouts.length===0
          ? <div style={{textAlign:'center',padding:'40px',color:'var(--text3)'}}><Clock size={30} style={{marginBottom:8,opacity:.4}}/><p>No payouts yet.</p></div>
          : <div className="tw"><table>
              <thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>UPI/Account</th><th>Transaction ID</th><th>Status</th></tr></thead>
              <tbody>{[...payouts].reverse().map(p=>(
                <tr key={p.id}>
                  <td className="c-2">{new Date(p.processedAt).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</td>
                  <td style={{fontWeight:700,color:'var(--accent)'}}>{fmt(p.amount)}</td>
                  <td>{p.method}</td>
                  <td className="mono c-2" style={{fontSize:12}}>{p.upiId||'—'}</td>
                  <td className="mono c-m" style={{fontSize:11}}>{p.transactionId?.slice(0,18)}...</td>
                  <td><span className="badge bg"><CheckCircle size={10}/> SUCCESS</span></td>
                </tr>
              ))}</tbody>
            </table></div>
        }
      </div>
    </div>
  );
}
