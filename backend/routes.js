// routes.js — All API Routes
const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { db, calcPremium, getDisruptionLabel, getWeekStart, getWeekEnd, CITY_COORDS } = require('./db');
const { assessRisk, detectFraud, evaluateTrigger, calcPayout } = require('./aiEngine');

const SECRET = process.env.JWT_SECRET || 'gigshield_dev_secret_2026';

// ── Middleware ────────────────────────────────────────────────────────────────
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ error: 'Invalid token' }); }
}
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// ── AUTH ──────────────────────────────────────────────────────────────────────
router.post('/auth/register', async (req, res) => {
  try {
    const { name, phone, email, password, platform, segment, city, zone, avgWeeklyEarning, workingDays, hoursPerDay } = req.body;
    if (!name || !phone || !email || !password || !platform || !city)
      return res.status(400).json({ error: 'Missing required fields' });
    if (db.workers.find(w => w.email===email || w.phone===phone))
      return res.status(409).json({ error: 'Already registered with this email or phone' });

    const segMap = { Zomato:'food', Swiggy:'food', Zepto:'grocery', Blinkit:'grocery', Amazon:'ecommerce', Flipkart:'ecommerce', Dunzo:'food' };
    const coords = CITY_COORDS[city] || CITY_COORDS.Mumbai;

    const worker = {
      id: uuidv4(), name, phone, email,
      password: await bcrypt.hash(password, 10),
      platform, segment: segment || segMap[platform] || 'food',
      city, zone: zone||city,
      lat: coords.lat+(Math.random()-0.5)*0.04,
      lng: coords.lng+(Math.random()-0.5)*0.04,
      avgWeeklyEarning: parseInt(avgWeeklyEarning)||3500,
      workingDays: parseInt(workingDays)||6,
      hoursPerDay: parseInt(hoursPerDay)||8,
      riskScore:0, joinedAt:new Date().toISOString(),
      walletBalance:0, totalEarningsProtected:0,
      claimCount:0, fraudScore:0, role:'worker',
    };

    // Real AI risk assessment via Groq
    const risk = await assessRisk(worker);
    worker.riskScore = risk.riskScore;
    db.workers.push(worker);

    const policy = {
      id:uuidv4(), workerId:worker.id, workerName:worker.name,
      platform, segment:worker.segment, city, zone:worker.zone,
      status:'pending_payment',
      weeklyPremium:risk.weeklyPremium, coverageAmount:risk.coverageAmount, maxWeeklyPayout:risk.maxWeeklyPayout,
      triggers:['heavy_rain','flood','extreme_heat','curfew','strike'],
      startDate:null, currentWeekStart:null, renewalDate:null, totalPremiumsPaid:0,
      riskScore:risk.riskScore, riskLevel:risk.riskLevel,
      riskFactors:risk.factors, explanation:risk.explanation, keyRisks:risk.keyRisks,
      aiProvider:risk.aiProvider, createdAt:new Date().toISOString(),
    };
    db.policies.push(policy);

    const token = jwt.sign({ id:worker.id, role:'worker', name:worker.name }, SECRET, { expiresIn:'7d' });
    const { password:_, ...pub } = worker;
    res.status(201).json({ message:'Registered', worker:pub, policy, riskAssessment:risk, token });
  } catch(e) { console.error(e); res.status(500).json({ error:'Registration failed: '+e.message }); }
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.workers.find(w => w.email===email);
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ error:'Invalid credentials' });
  const token = jwt.sign({ id:user.id, role:user.role, name:user.name }, SECRET, { expiresIn:'7d' });
  const { password:_, ...pub } = user;
  res.json({ token, user:pub });
});

// ── WORKERS ───────────────────────────────────────────────────────────────────
router.get('/workers/me', auth, (req, res) => {
  const worker = db.workers.find(w => w.id===req.user.id);
  if (!worker) return res.status(404).json({ error:'Not found' });
  const { password, ...pub } = worker;
  res.json({ worker:pub, policy:db.policies.find(p=>p.workerId===worker.id), claims:db.claims.filter(c=>c.workerId===worker.id), payouts:db.payouts.filter(p=>p.workerId===worker.id) });
});

router.get('/workers', auth, adminOnly, (req, res) => {
  res.json({ workers:db.workers.filter(w=>w.role==='worker').map(({password,...p})=>p), total:db.workers.filter(w=>w.role==='worker').length });
});

// ── POLICIES ──────────────────────────────────────────────────────────────────
router.get('/policies', auth, (req, res) => {
  if (req.user.role==='admin') return res.json({ policies:db.policies, total:db.policies.length });
  res.json({ policy:db.policies.find(p=>p.workerId===req.user.id) });
});

router.post('/policies/activate', auth, (req, res) => {
  const policy = db.policies.find(p=>p.workerId===req.user.id);
  if (!policy) return res.status(404).json({ error:'Policy not found' });
  if (policy.status==='active') return res.status(400).json({ error:'Already active' });
  const now = new Date();
  Object.assign(policy, { status:'active', startDate:now.toISOString(), currentWeekStart:getWeekStart(now).toISOString(), renewalDate:getWeekEnd(now).toISOString(), totalPremiumsPaid:policy.totalPremiumsPaid+policy.weeklyPremium });
  res.json({ message:'Policy activated', policy });
});

router.post('/policies/renew', auth, async (req, res) => {
  const policy = db.policies.find(p=>p.workerId===req.user.id);
  if (!policy) return res.status(404).json({ error:'Policy not found' });
  const worker = db.workers.find(w=>w.id===req.user.id);
  const risk = await assessRisk(worker);
  const now = new Date();
  Object.assign(policy, { status:'active', weeklyPremium:risk.weeklyPremium, maxWeeklyPayout:risk.maxWeeklyPayout, coverageAmount:risk.coverageAmount, riskScore:risk.riskScore, riskLevel:risk.riskLevel, explanation:risk.explanation, keyRisks:risk.keyRisks, aiProvider:risk.aiProvider, currentWeekStart:getWeekStart(now).toISOString(), renewalDate:getWeekEnd(now).toISOString(), totalPremiumsPaid:policy.totalPremiumsPaid+risk.weeklyPremium });
  res.json({ message:'Policy renewed', policy, riskAssessment:risk });
});

// ── CLAIMS ────────────────────────────────────────────────────────────────────
router.get('/claims', auth, (req, res) => {
  if (req.user.role==='admin') return res.json({ claims:db.claims, total:db.claims.length });
  res.json({ claims:db.claims.filter(c=>c.workerId===req.user.id), total:db.claims.filter(c=>c.workerId===req.user.id).length });
});

router.post('/claims', auth, async (req, res) => {
  const { disruptionType, hoursLost, notes } = req.body;
  const worker = db.workers.find(w=>w.id===req.user.id);
  const policy = db.policies.find(p=>p.workerId===req.user.id);
  if (!worker||!policy) return res.status(404).json({ error:'Worker or policy not found' });
  if (policy.status!=='active') return res.status(400).json({ error:'No active policy. Please activate your policy first.' });

  const claimData = { disruptionType, city:worker.city, zone:worker.zone, lat:worker.lat, lng:worker.lng, hoursLost:hoursLost||4 };
  const fraud = await detectFraud(claimData, worker);
  const payout = calcPayout(policy, hoursLost||4, 0.80);

  // Get Groq claim explanation
  let claimExplanation = '';
  try {
    const { groqClaimExplanation } = require('./groqService');
    claimExplanation = await groqClaimExplanation({ ...claimData, disruptionLabel:getDisruptionLabel(disruptionType), payoutAmount:fraud.isFlagged?0:payout, status:fraud.isFlagged?'flagged':'paid', fraudScore:fraud.fraudScore }, policy);
  } catch {}

  const claim = {
    id:uuidv4(), policyId:policy.id, workerId:worker.id, workerName:worker.name,
    disruptionType, disruptionLabel:getDisruptionLabel(disruptionType),
    city:worker.city, zone:worker.zone, lat:worker.lat, lng:worker.lng,
    status:fraud.isFlagged?'flagged':'paid',
    hoursLost:hoursLost||4, payoutAmount:fraud.isFlagged?0:payout,
    fraudScore:fraud.fraudScore, fraudFlag:fraud.isFlagged,
    fraudSignals:fraud.signals, fraudExplanation:fraud.explanation,
    fraudConfidence:fraud.confidence, aiProvider:fraud.aiProvider,
    aiVerified:!fraud.isFlagged, claimExplanation,
    triggeredAt:new Date().toISOString(), processedAt:new Date().toISOString(),
    paidAt:fraud.isFlagged?null:new Date().toISOString(),
    notes:notes||'', source:'manual',
  };
  db.claims.push(claim);
  worker.claimCount=(worker.claimCount||0)+1;

  if (!fraud.isFlagged) {
    const payoutRec = { id:uuidv4(), claimId:claim.id, workerId:worker.id, workerName:worker.name, amount:payout, method:'UPI', upiId:`${worker.phone}@paytm`, status:'success', transactionId:`TXN${Date.now()}`, processedAt:new Date().toISOString() };
    db.payouts.push(payoutRec);
    worker.walletBalance=(worker.walletBalance||0)+payout;
    worker.totalEarningsProtected=(worker.totalEarningsProtected||0)+payout;
    claim.payoutId=payoutRec.id;
    return res.json({ message:'Claim approved, payout processed', claim, payout:payoutRec, fraudResult:fraud });
  }
  res.json({ message:'Claim flagged for manual review', claim, fraudResult:fraud });
});

router.post('/claims/admin/review', auth, adminOnly, (req, res) => {
  const { claimId, approve } = req.body;
  const claim = db.claims.find(c=>c.id===claimId);
  if (!claim) return res.status(404).json({ error:'Claim not found' });
  if (approve) {
    claim.status='approved'; claim.paidAt=new Date().toISOString();
    const worker=db.workers.find(w=>w.id===claim.workerId);
    if (worker) { worker.walletBalance+=claim.payoutAmount; worker.totalEarningsProtected+=claim.payoutAmount; }
    db.payouts.push({ id:uuidv4(), claimId:claim.id, workerId:claim.workerId, workerName:claim.workerName, amount:claim.payoutAmount, method:'UPI', status:'success', transactionId:`ADM${Date.now()}`, processedAt:new Date().toISOString() });
  } else { claim.status='rejected'; }
  res.json({ message:`Claim ${approve?'approved':'rejected'}`, claim });
});

// ── DISRUPTIONS ───────────────────────────────────────────────────────────────
router.get('/disruptions', auth, (req, res) => res.json({ disruptions:db.disruptions }));

router.post('/disruptions/simulate', auth, async (req, res) => {
  const { type, city, zone, severity, rainfallMm, tempCelsius, aqi } = req.body;
  const event = { type, city, zone:zone||city, severity:parseFloat(severity)||0.80, rainfallMm, tempCelsius, aqi, confirmed:true };
  const triggerResult = evaluateTrigger(event);
  const coords = CITY_COORDS[city]||CITY_COORDS.Mumbai;

  const disruption = { id:uuidv4(), type, label:getDisruptionLabel(type), city, zone:zone||city, lat:coords.lat, lng:coords.lng, severity:event.severity, status:'active', detectedAt:new Date().toISOString(), resolvedAt:null, source:'Manual Simulation', triggerResult, claimsTriggered:0, workersAffected:0, narrative:'' };
  db.disruptions.push(disruption);

  const autoTriggeredClaims = [];

  if (triggerResult.triggered) {
    const affected = db.workers.filter(w=>w.city===city&&w.role==='worker');
    for (const worker of affected) {
      const policy = db.policies.find(p=>p.workerId===worker.id&&p.status==='active');
      if (!policy||!policy.triggers.includes(type)) continue;
      const alreadyClaimed = db.claims.find(c=>c.workerId===worker.id&&c.disruptionType===type&&Date.now()-new Date(c.triggeredAt)<3*3600000);
      if (alreadyClaimed) continue;

      const fraud = await detectFraud({ disruptionType:type, city, zone:zone||city, lat:worker.lat, lng:worker.lng, hoursLost:5 }, worker);
      const hoursLost = 3+Math.floor(Math.random()*5);
      const payout = calcPayout(policy, hoursLost, event.severity);

      const claim = {
        id:uuidv4(), policyId:policy.id, workerId:worker.id, workerName:worker.name,
        disruptionType:type, disruptionLabel:getDisruptionLabel(type),
        city, zone:zone||city, lat:worker.lat, lng:worker.lng,
        status:fraud.isFlagged?'flagged':'paid',
        hoursLost, payoutAmount:fraud.isFlagged?0:payout,
        fraudScore:fraud.fraudScore, fraudFlag:fraud.isFlagged,
        aiVerified:!fraud.isFlagged, aiProvider:fraud.aiProvider,
        triggeredAt:new Date().toISOString(), processedAt:new Date().toISOString(),
        paidAt:fraud.isFlagged?null:new Date().toISOString(),
        source:'parametric_auto', disruptionId:disruption.id, notes:'',
      };
      db.claims.push(claim);
      worker.claimCount=(worker.claimCount||0)+1;

      if (!fraud.isFlagged) {
        db.payouts.push({ id:uuidv4(), claimId:claim.id, workerId:worker.id, workerName:worker.name, amount:payout, method:'UPI', upiId:`${worker.phone}@paytm`, status:'success', transactionId:`AUTO${Date.now()}${worker.id.slice(0,4)}`, processedAt:new Date().toISOString() });
        worker.walletBalance=(worker.walletBalance||0)+payout;
        worker.totalEarningsProtected=(worker.totalEarningsProtected||0)+payout;
        disruption.workersAffected++;
      }
      disruption.claimsTriggered++;
      autoTriggeredClaims.push(claim);
    }

    // Generate AI narrative for this disruption
    try {
      const { groqDisruptionNarrative } = require('./groqService');
      const totalPayout = autoTriggeredClaims.filter(c=>!c.fraudFlag).reduce((s,c)=>s+c.payoutAmount,0);
      disruption.narrative = await groqDisruptionNarrative(disruption, disruption.workersAffected, totalPayout);
    } catch {}
  }

  res.json({ message:triggerResult.triggered?`Disruption triggered! ${autoTriggeredClaims.length} workers auto-processed.`:'Disruption recorded but threshold not met.', disruption, triggerResult, autoTriggeredClaims });
});

router.post('/disruptions/:id/resolve', auth, (req, res) => {
  const d = db.disruptions.find(x=>x.id===req.params.id);
  if (!d) return res.status(404).json({ error:'Not found' });
  d.status='resolved'; d.resolvedAt=new Date().toISOString();
  res.json({ message:'Resolved', disruption:d });
});

// ── GIGBOT CHAT ───────────────────────────────────────────────────────────────
router.post('/chat', auth, async (req, res) => {
  try {
    const { messages } = req.body;
    const worker = db.workers.find(w=>w.id===req.user.id);
    const policy = db.policies.find(p=>p.workerId===req.user.id);
    const claims = db.claims.filter(c=>c.workerId===req.user.id);

    const context = {
      name: worker?.name,
      platform: worker?.platform,
      city: worker?.city,
      policyStatus: policy?.status,
      weeklyPremium: policy?.weeklyPremium,
      maxPayout: policy?.maxWeeklyPayout,
      walletBalance: worker?.walletBalance,
      totalClaims: claims.length,
      riskLevel: policy?.riskLevel,
    };

    const { groqChatBot } = require('./groqService');
    const reply = await groqChatBot(messages, context);
    res.json({ reply, timestamp: new Date().toISOString() });
  } catch(e) {
    res.status(500).json({ error:'Chat unavailable: '+e.message });
  }
});

// ── ANALYTICS ─────────────────────────────────────────────────────────────────
router.get('/analytics/dashboard', auth, adminOnly, (req, res) => {
  const workers        = db.workers.filter(w=>w.role==='worker');
  const activePolicies = db.policies.filter(p=>p.status==='active');
  const allClaims      = db.claims;
  const allPayouts     = db.payouts.filter(p=>p.status==='success');
  const activeD        = db.disruptions.filter(d=>d.status==='active');

  const totalPremiums  = activePolicies.reduce((s,p)=>s+p.totalPremiumsPaid,0);
  const totalPayouts   = allPayouts.reduce((s,p)=>s+p.amount,0);
  const lossRatio      = totalPremiums>0?parseFloat((totalPayouts/totalPremiums*100).toFixed(1)):0;
  const flagged        = allClaims.filter(c=>c.fraudFlag);
  const fraudSaved     = flagged.reduce((s,c)=>s+(c.payoutAmount||500),0);

  const claimsByType = allClaims.reduce((a,c)=>{a[c.disruptionType]=(a[c.disruptionType]||0)+1;return a;},{});
  const claimsByCity = allClaims.reduce((a,c)=>{a[c.city]=(a[c.city]||0)+1;return a;},{});

  const weeklyPayouts = Array.from({length:6},(_,i)=>{
    const wS=new Date(Date.now()-(5-i)*7*86400000), wE=new Date(wS.getTime()+7*86400000);
    const wP=allPayouts.filter(p=>{const d=new Date(p.processedAt);return d>=wS&&d<wE;});
    return { week:`W${i+1}`, payouts:wP.reduce((s,p)=>s+p.amount,0), count:wP.length };
  });
  const weeklyPremiums = Array.from({length:6},(_,i)=>({
    week:`W${i+1}`, premiums:Math.round(activePolicies.reduce((s,p)=>s+p.weeklyPremium,0)*(0.8+Math.random()*0.4))
  }));

  const groqClaims = allClaims.filter(c=>c.aiProvider==='groq-llama3').length;
  const rulesClaims = allClaims.filter(c=>c.aiProvider==='rules-fallback').length;

  res.json({
    summary:{ totalWorkers:workers.length, activePolicies:activePolicies.length, totalClaims:allClaims.length, pendingClaims:allClaims.filter(c=>c.status==='flagged').length, totalPremiumsCollected:totalPremiums, totalPayoutsProcessed:totalPayouts, lossRatio, activeDisruptions:activeD.length, fraudPrevented:flagged.length, fraudPreventedAmount:fraudSaved, groqPoweredClaims:groqClaims, rulesFallbackClaims:rulesClaims },
    claimsByType, claimsByCity, weeklyPayouts, weeklyPremiums,
    activeDisruptions:activeD,
    recentClaims:[...allClaims].reverse().slice(0,12),
    highRiskWorkers:workers.filter(w=>w.riskScore>0.55).map(({password,...w})=>w),
  });
});

router.get('/analytics/worker', auth, (req, res) => {
  const worker  = db.workers.find(w=>w.id===req.user.id);
  const policy  = db.policies.find(p=>p.workerId===req.user.id);
  const claims  = db.claims.filter(c=>c.workerId===req.user.id);
  const payouts = db.payouts.filter(p=>p.workerId===req.user.id);
  const totalProtected = payouts.filter(p=>p.status==='success').reduce((s,p)=>s+p.amount,0);
  res.json({
    worker:{ name:worker?.name, city:worker?.city, platform:worker?.platform, walletBalance:worker?.walletBalance, avgWeeklyEarning:worker?.avgWeeklyEarning },
    policy:{ status:policy?.status, weeklyPremium:policy?.weeklyPremium, maxPayout:policy?.maxWeeklyPayout, renewalDate:policy?.renewalDate, riskLevel:policy?.riskLevel, keyRisks:policy?.keyRisks, aiProvider:policy?.aiProvider },
    stats:{ totalClaims:claims.length, totalPayouts:payouts.length, totalAmountProtected:totalProtected, totalPremiumsPaid:policy?.totalPremiumsPaid||0, netBenefit:totalProtected-(policy?.totalPremiumsPaid||0) },
    recentClaims:[...claims].reverse().slice(0,6),
    recentPayouts:[...payouts].reverse().slice(0,6),
  });
});

module.exports = router;

// ── AI Chat Assistant ──────────────────────────────────────────────────────────
router.post('/ai/chat', auth, async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: 'Question required' });
    const worker = db.workers.find(w => w.id === req.user.id);
    const policy = db.policies.find(p => p.workerId === req.user.id);
    const ctx = {
      name: worker?.name, platform: worker?.platform, city: worker?.city,
      policyStatus: policy?.status, weeklyPremium: policy?.weeklyPremium,
      maxPayout: policy?.maxWeeklyPayout, riskLevel: policy?.riskLevel,
    };
    const { askAssistant } = require('./aiEngine');
    const answer = await askAssistant(question, ctx);
    res.json({ answer, aiPowered: true });
  } catch(e) { res.status(500).json({ error: 'Chat failed', answer: 'Sorry, I could not process that question right now.' }); }
});
