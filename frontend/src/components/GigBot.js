import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { MessageCircle, X, Send, Bot, User, Sparkles, Minimize2 } from 'lucide-react';
import API from '../services/api';

const STARTERS = [
  "What does my policy cover?",
  "How do I get a payout?",
  "What is parametric insurance?",
  "When will my claim be processed?",
];

export default function GigBot() {
  const { user } = useAuth();
  const [open, setOpen]       = useState(false);
  const [msgs, setMsgs]       = useState([
    { role:'assistant', content:`Namaste! 👋 I'm GigBot, your GigShield assistant. Ask me anything about your income protection policy, claims, or payouts!` }
  ]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef             = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [msgs, open]);

  if (!user || user.role === 'admin') return null;

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput('');
    const newMsgs = [...msgs, { role:'user', content:msg }];
    setMsgs(newMsgs);
    setLoading(true);
    try {
      const r = await API.post('/chat', { messages: newMsgs.map(m=>({ role:m.role, content:m.content })) });
      setMsgs(prev => [...prev, { role:'assistant', content:r.data.reply }]);
    } catch {
      setMsgs(prev => [...prev, { role:'assistant', content:"Sorry, I'm having trouble connecting. Please try again!" }]);
    } finally { setLoading(false); }
  };

  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button onClick={()=>setOpen(true)} style={{
          position:'fixed', bottom:24, right:24, zIndex:1000,
          width:52, height:52, borderRadius:'50%',
          background:'var(--accent)', border:'none', cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 4px 20px rgba(0,229,160,.4)',
          animation:'float 3s ease-in-out infinite',
        }}>
          <MessageCircle size={24} color="#000"/>
          <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}`}</style>
        </button>
      )}

      {/* Chat Window */}
      {open && (
        <div style={{
          position:'fixed', bottom:24, right:24, zIndex:1000,
          width:360, height:520, display:'flex', flexDirection:'column',
          background:'var(--surface)', border:'1px solid var(--border)',
          borderRadius:18, boxShadow:'0 8px 40px rgba(0,0,0,.5)',
          overflow:'hidden',
        }}>
          {/* Header */}
          <div style={{ padding:'14px 16px', background:'var(--bg2)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:34, height:34, background:'var(--aglow)', border:'1px solid rgba(0,229,160,.25)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Bot size={18} color="var(--accent)"/>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700, fontSize:14, fontFamily:'var(--ff)' }}>GigBot</div>
              <div style={{ fontSize:11, color:'var(--accent)', display:'flex', alignItems:'center', gap:4 }}>
                <span className="ddot"/> Powered by Groq + Llama 3.3
              </div>
            </div>
            <button onClick={()=>setOpen(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)', padding:4 }}>
              <X size={18}/>
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'14px 14px 8px' }}>
            {msgs.map((m,i)=>(
              <div key={i} style={{ display:'flex', gap:8, marginBottom:14, flexDirection:m.role==='user'?'row-reverse':'row', alignItems:'flex-start' }}>
                <div style={{ width:26, height:26, borderRadius:8, background:m.role==='user'?'var(--bord2)':'var(--aglow)', border:`1px solid ${m.role==='user'?'var(--border)':'rgba(0,229,160,.2)'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  {m.role==='user'?<User size={13} color="var(--text2)"/>:<Bot size={13} color="var(--accent)"/>}
                </div>
                <div style={{ maxWidth:'80%', padding:'10px 13px', borderRadius:m.role==='user'?'12px 4px 12px 12px':'4px 12px 12px 12px', background:m.role==='user'?'var(--sur2)':'var(--bg3)', border:`1px solid ${m.role==='user'?'var(--bord2)':'var(--border)'}`, fontSize:13, lineHeight:1.55, color:'var(--text)' }}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display:'flex', gap:8, marginBottom:14, alignItems:'flex-start' }}>
                <div style={{ width:26, height:26, borderRadius:8, background:'var(--aglow)', border:'1px solid rgba(0,229,160,.2)', display:'flex', alignItems:'center', justifyContent:'center' }}><Bot size={13} color="var(--accent)"/></div>
                <div style={{ padding:'12px 14px', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'4px 12px 12px 12px' }}>
                  <div style={{ display:'flex', gap:4 }}>{[0,1,2].map(i=><div key={i} style={{ width:6, height:6, borderRadius:'50%', background:'var(--accent)', animation:`bounce 1.2s ${i*0.2}s infinite`, opacity:.7 }}/>)}</div>
                  <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
                </div>
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Quick starters (show only at start) */}
          {msgs.length <= 1 && (
            <div style={{ padding:'0 12px 10px', display:'flex', flexWrap:'wrap', gap:6 }}>
              {STARTERS.map(s=>(
                <button key={s} onClick={()=>send(s)} style={{ padding:'5px 10px', borderRadius:20, background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text2)', fontSize:11.5, cursor:'pointer', transition:'all .14s' }}
                  onMouseEnter={e=>{e.target.style.borderColor='var(--accent)';e.target.style.color='var(--accent)';}}
                  onMouseLeave={e=>{e.target.style.borderColor='var(--border)';e.target.style.color='var(--text2)';}}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding:'10px 12px', borderTop:'1px solid var(--border)', display:'flex', gap:8 }}>
            <input
              style={{ flex:1, background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:10, padding:'9px 13px', color:'var(--text)', fontSize:13, outline:'none', fontFamily:'var(--fb)' }}
              placeholder="Ask GigBot anything..."
              value={input}
              onChange={e=>setInput(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&!loading&&send()}
              onFocus={e=>e.target.style.borderColor='var(--accent)'}
              onBlur={e=>e.target.style.borderColor='var(--border)'}
            />
            <button onClick={()=>send()} disabled={loading||!input.trim()} style={{ width:38, height:38, borderRadius:10, background:input.trim()?'var(--accent)':'var(--sur2)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .14s', opacity:input.trim()?1:0.5 }}>
              <Send size={16} color={input.trim()?'#000':'var(--text3)'}/>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
