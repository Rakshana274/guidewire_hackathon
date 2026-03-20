// server.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const cron    = require('node-cron');
const { seedDatabase, db, getWeekStart, getWeekEnd } = require('./db');
const routes  = require('./routes');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/api', routes);

app.get('/health', (_, res) => res.json({
  status: '✅ GigShield API Running',
  groq: process.env.GROQ_API_KEY ? '✅ Groq API Connected (llama-3.3-70b-versatile)' : '⚠️ No Groq key — using rule-based fallback',
  timestamp: new Date().toISOString(),
  workers: db.workers.filter(w=>w.role==='worker').length,
  policies: db.policies.length,
  claims: db.claims.length,
  disruptions: db.disruptions.length,
}));

// Weekly auto-renewal every Monday 6am
cron.schedule('0 6 * * 1', () => {
  const now = new Date();
  db.policies.forEach(p => {
    if (p.status==='active') {
      p.currentWeekStart  = getWeekStart(now).toISOString();
      p.renewalDate       = getWeekEnd(now).toISOString();
      p.totalPremiumsPaid += p.weeklyPremium;
    }
  });
  console.log('🔄 Weekly policies auto-renewed');
});

seedDatabase();
app.listen(PORT, () => {
  console.log(`\n🛡️  GigShield API     → http://localhost:${PORT}`);
  console.log(`❤️   Health check     → http://localhost:${PORT}/health`);
  console.log(`🤖  Groq AI (Llama 3) → ${process.env.GROQ_API_KEY ? '✅ Connected' : '⚠️  Not configured'}`);
  console.log('\n  Demo logins:');
  console.log('  Worker : rajan@example.com  / password123');
  console.log('  Worker : priya@example.com  / password123');
  console.log('  Admin  : admin@gigshield.in / admin123\n');
});
