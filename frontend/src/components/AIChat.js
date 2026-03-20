import React, { useState, useRef, useEffect } from 'react';
import { chatWithAI } from '../services/api';
import { Brain, X, Send, Zap, MessageCircle } from 'lucide-react';

const STARTERS = [
  'What does my policy cover?',
  'How is my weekly premium calculated?',
  'When do I get a payout?',
  'What triggers an automatic claim?',
];

export default function AIChat() {
  const [open, setOpen]       = useState(false);
  const [msgs, setMsgs]       = useState([
    { role: 'ai', text: 'Hi! I\'m GigShield\'s AI assistant powered by Groq LLaMA. Ask me anything about your income protection policy! 🛡️' }
  ]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef             = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }); }, [msgs]);

  const send = async (q) => {
    const question = q || input.trim();
    if (!question) return;
    setMsgs(m => [...m, { role:'user', text:question }]);
    setInput('');
    setLoading(true);
    try {
      const r = await chatWithAI(question);
      setMsgs(m => [...m, { role:'ai', text:r.data.answer, aiPowered:r.data.aiPowered }]);
    } catch {
      setMsgs(m => [...m, { role:'ai', text:'Sorry, I couldn\'t reach the AI right now. Please try again.' }]);
    } finally { setLoading(false); }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position:'fixed', bottom:24, right:24, zIndex:1000,
          width:52, height:52, borderRadius:'50%',
          background:'var(--accent)', border:'none', cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 4px 20px rgba(0,229,160,0.4)',
          transition:'transform .2s',
        }}
        title="Ask AI Assistant"
      >
        {open ? <X size={22} color="#000"/> : <MessageCircle size={22} color="#000"/>}
      </button>

      {/* Chat window */}
      {open && (
        <div style={{
          position:'fixed', bottom:88, right:24, zIndex:999,
          width:360, height:480,
          background:'var(--surface)', border:'1px solid var(--border)',
          borderRadius:16, display:'flex', flexDirection:'column',
          boxShadow:'0 8px 40px rgba(0,0,0,0.5)',
          overflow:'hidden',
        }}>
          {/* Header */}
          <div style={{ padding:'14px 16px', background:'var(--bg3)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:32,height:32,background:'var(--aglow)',border:'1px solid rgba(0,229,160,.25)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center' }}>
              <Brain size={16} color="var(--accent)"/>
            </div>
            <div>
              <div style={{ fontWeight:700,fontSize:13 }}>GigShield AI</div>
              <div style={{ fontSize:10.5, color:'var(--text3)', display:'flex',alignItems:'center',gap:4 }}>
                <span style={{width:6,height:6,borderRadius:'50%',background:'var(--accent)',display:'inline-block'}}/>
                Powered by Groq LLaMA3
              </div>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex:1, overflowY:'auto', padding:'14px 14px 8px' }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display:'flex', justifyContent:m.role==='user'?'flex-end':'flex-start', marginBottom:10 }}>
                <div style={{
                  maxWidth:'82%', padding:'9px 13px', borderRadius:m.role==='user'?'12px 12px 2px 12px':'12px 12px 12px 2px',
                  background:m.role==='user'?'var(--accent)':'var(--bg3)',
                  color:m.role==='user'?'#000':'var(--text)',
                  fontSize:13, lineHeight:1.5,
                  border:m.role==='ai'?'1px solid var(--border)':'none',
                }}>
                  {m.text}
                  {m.aiPowered && <div style={{fontSize:9.5,marginTop:4,opacity:.6,display:'flex',alignItems:'center',gap:3}}><Zap size={9}/>Groq AI</div>}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display:'flex', justifyContent:'flex-start', marginBottom:10 }}>
                <div style={{ padding:'10px 14px', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'12px 12px 12px 2px' }}>
                  <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                    {[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:'var(--accent)',animation:`pulse ${0.6+i*0.15}s infinite`}}/>)}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Starters */}
          {msgs.length <= 1 && (
            <div style={{ padding:'0 14px 8px', display:'flex', flexWrap:'wrap', gap:5 }}>
              {STARTERS.map(s => (
                <button key={s} onClick={()=>send(s)}
                  style={{ padding:'4px 10px', borderRadius:20, border:'1px solid var(--border)', background:'var(--bg3)', color:'var(--text2)', fontSize:11.5, cursor:'pointer', transition:'all .14s' }}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{ padding:'10px 14px', borderTop:'1px solid var(--border)', display:'flex', gap:8 }}>
            <input
              style={{ flex:1, background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:8, padding:'8px 12px', color:'var(--text)', fontSize:13, outline:'none' }}
              placeholder="Ask about your coverage..."
              value={input}
              onChange={e=>setInput(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&send()}
              disabled={loading}
            />
            <button
              onClick={()=>send()}
              disabled={loading||!input.trim()}
              style={{ width:36, height:36, borderRadius:8, background:'var(--accent)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', opacity:loading||!input.trim()?0.5:1 }}>
              <Send size={15} color="#000"/>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
