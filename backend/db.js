// db.js
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const db = {
  workers: [],
  policies: [],
  claims: [],
  payouts: [],
  disruptions: [],
  auditLogs: [],
};

const CITY_COORDS = {
  Mumbai: { lat: 19.076, lng: 72.877 },
  Delhi: { lat: 28.613, lng: 77.209 },
  Bengaluru: { lat: 12.971, lng: 77.594 },
  Chennai: { lat: 13.082, lng: 80.270 },
  Hyderabad: { lat: 17.385, lng: 78.486 },
  Kolkata: { lat: 22.572, lng: 88.363 },
  Pune: { lat: 18.520, lng: 73.856 },
  Ahmedabad: { lat: 23.022, lng: 72.571 },
};

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff); d.setHours(0, 0, 0, 0); return d;
}

function getWeekEnd(date) {
  const s = getWeekStart(date);
  const e = new Date(s); e.setDate(s.getDate() + 6); e.setHours(23, 59, 59, 999); return e;
}

function getDisruptionLabel(type) {
  return { heavy_rain: 'Heavy Rainfall', flood: 'Flooding', extreme_heat: 'Extreme Heat', curfew: 'Curfew', strike: 'Local Strike', pollution: 'Severe Pollution', cyclone: 'Cyclone Warning' }[type] || type;
}

function calcPremium(w) {
  const cityFloodRisk = { Mumbai: 0.20, Delhi: 0.15, Chennai: 0.18, Kolkata: 0.17, Bengaluru: 0.05, Hyderabad: 0.10, Pune: 0.08, Ahmedabad: 0.07 };
  const segRisk = { food: 0.70, grocery: 0.60, ecommerce: 0.50 };
  const highZones = ['Andheri West', 'Dharavi', 'Kurla', 'Sion', 'Laxmi Nagar', 'Yamuna Bank'];

  let risk = 0.20;
  risk += (cityFloodRisk[w.city] || 0.10);
  risk += (segRisk[w.segment] || 0.55) * 0.3;
  if (highZones.includes(w.zone)) risk += 0.10;
  if ((w.hoursPerDay || 8) >= 9) risk += 0.05;

  risk = Math.min(0.95, risk);
  const weeklyPremium = Math.round(Math.max(49, Math.min(499, w.avgWeeklyEarning * 0.042 * (1 + risk))));
  const maxWeeklyPayout = Math.round(w.avgWeeklyEarning * 0.80);
  const coverageAmount = maxWeeklyPayout * 2;

  return {
    weeklyPremium, maxWeeklyPayout, coverageAmount, riskScore: risk,
    riskLevel: risk < 0.35 ? 'Low' : risk < 0.60 ? 'Medium' : 'High',
    riskFactors: {
      cityFloodRisk: (cityFloodRisk[w.city] || 0.10) > 0.15 ? 'High' : 'Medium',
      zoneRisk: highZones.includes(w.zone) ? 'High' : 'Low',
      platformExposure: (segRisk[w.segment] || 0.55) > 0.60 ? 'High' : 'Medium',
      workingHours: (w.hoursPerDay || 8) >= 9 ? 'High' : 'Normal',
      overallRiskScore: parseFloat(risk.toFixed(3)),
    },
  };
}

function seedDatabase() {
  const hash = bcrypt.hashSync('password123', 10);
  const adminHash = bcrypt.hashSync('admin123', 10);

  const workerSeed = [
    { name: 'Rajan Kumar',   phone: '9876543210', email: 'rajan@example.com',   platform: 'Zomato',   segment: 'food',      city: 'Mumbai',    zone: 'Andheri West',  avgWeeklyEarning: 4200, workingDays: 6, hoursPerDay: 8 },
    { name: 'Priya Sharma',  phone: '8765432109', email: 'priya@example.com',   platform: 'Swiggy',   segment: 'food',      city: 'Delhi',     zone: 'Laxmi Nagar',   avgWeeklyEarning: 3800, workingDays: 5, hoursPerDay: 7 },
    { name: 'Amit Yadav',    phone: '7654321098', email: 'amit@example.com',    platform: 'Zepto',    segment: 'grocery',   city: 'Bengaluru', zone: 'Koramangala',   avgWeeklyEarning: 3500, workingDays: 6, hoursPerDay: 9 },
    { name: 'Sunita Devi',   phone: '6543210987', email: 'sunita@example.com',  platform: 'Blinkit',  segment: 'grocery',   city: 'Mumbai',    zone: 'Dharavi',       avgWeeklyEarning: 3200, workingDays: 6, hoursPerDay: 8 },
    { name: 'Ravi Shankar',  phone: '5432109876', email: 'ravi@example.com',    platform: 'Amazon',   segment: 'ecommerce', city: 'Chennai',   zone: 'Anna Nagar',    avgWeeklyEarning: 3600, workingDays: 5, hoursPerDay: 8 },
  ];

  const workers = workerSeed.map((s, i) => {
    const prem = calcPremium(s);
    const coords = CITY_COORDS[s.city] || CITY_COORDS.Mumbai;
    return {
      id: uuidv4(), ...s,
      password: hash,
      lat: coords.lat + (Math.random() - 0.5) * 0.05,
      lng: coords.lng + (Math.random() - 0.5) * 0.05,
      riskScore: prem.riskScore,
      joinedAt: new Date(Date.now() - (90 - i * 15) * 86400000).toISOString(),
      walletBalance: 500 + i * 350,
      totalEarningsProtected: prem.maxWeeklyPayout * (i + 2),
      claimCount: i + 1,
      fraudScore: 0.03 + i * 0.02,
      role: 'worker',
    };
  });

  const admin = { id: uuidv4(), name: 'Admin User', email: 'admin@gigshield.in', password: adminHash, role: 'admin', phone: '0000000000' };
  db.workers.push(...workers, admin);

  workers.forEach((w, wi) => {
    const prem = calcPremium(w);
    const policy = {
      id: uuidv4(), workerId: w.id, workerName: w.name, platform: w.platform,
      segment: w.segment, city: w.city, zone: w.zone, status: 'active',
      weeklyPremium: prem.weeklyPremium, coverageAmount: prem.coverageAmount,
      maxWeeklyPayout: prem.maxWeeklyPayout,
      triggers: ['heavy_rain', 'flood', 'extreme_heat', 'curfew', 'strike'],
      startDate: w.joinedAt,
      currentWeekStart: getWeekStart(new Date()).toISOString(),
      renewalDate: getWeekEnd(new Date()).toISOString(),
      totalPremiumsPaid: Math.floor((Date.now() - new Date(w.joinedAt)) / (7 * 86400000)) * prem.weeklyPremium,
      riskScore: prem.riskScore, riskLevel: prem.riskLevel,
      riskFactors: prem.riskFactors,
      explanation: `Risk based on ${w.city} flood history, ${w.segment} platform exposure, and ${w.zone} zone profile.`,
      createdAt: w.joinedAt,
    };
    db.policies.push(policy);

    const disTypes = ['heavy_rain', 'flood', 'curfew', 'strike', 'extreme_heat'];
    for (let ci = 0; ci < w.claimCount; ci++) {
      const dtype = disTypes[ci % disTypes.length];
      const daysAgo = (ci + 1) * 12 + wi * 3;
      const payout = Math.round(prem.maxWeeklyPayout * (0.35 + Math.random() * 0.40));
      const claim = {
        id: uuidv4(), policyId: policy.id, workerId: w.id, workerName: w.name,
        disruptionType: dtype, disruptionLabel: getDisruptionLabel(dtype),
        city: w.city, zone: w.zone, lat: w.lat, lng: w.lng,
        status: 'paid', hoursLost: 4 + Math.floor(Math.random() * 5),
        payoutAmount: payout, fraudScore: 0.04 + Math.random() * 0.12,
        fraudFlag: false, aiVerified: true,
        triggeredAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        processedAt: new Date(Date.now() - daysAgo * 86400000 + 180000).toISOString(),
        paidAt: new Date(Date.now() - daysAgo * 86400000 + 360000).toISOString(),
        source: 'parametric_auto', notes: '',
      };
      db.claims.push(claim);
      db.payouts.push({
        id: uuidv4(), claimId: claim.id, workerId: w.id, workerName: w.name,
        amount: payout, method: 'UPI', upiId: `${w.phone}@paytm`,
        status: 'success', transactionId: `TXN${Date.now()}${wi}${ci}`,
        processedAt: claim.paidAt,
      });
    }
  });

  const seedDisruptions = [
    { type: 'heavy_rain', city: 'Mumbai', zone: 'Andheri West', severity: 0.82, status: 'active',   workersAffected: 2, claimsTriggered: 2 },
    { type: 'flood',      city: 'Delhi',  zone: 'Laxmi Nagar',  severity: 0.91, status: 'active',   workersAffected: 1, claimsTriggered: 1 },
    { type: 'curfew',     city: 'Chennai',zone: 'Anna Nagar',   severity: 0.70, status: 'resolved', workersAffected: 1, claimsTriggered: 1 },
    { type: 'strike',     city: 'Pune',   zone: 'Kothrud',      severity: 0.65, status: 'resolved', workersAffected: 0, claimsTriggered: 0 },
  ];

  seedDisruptions.forEach((d, i) => {
    const coords = CITY_COORDS[d.city] || CITY_COORDS.Mumbai;
    db.disruptions.push({
      id: uuidv4(), ...d, label: getDisruptionLabel(d.type),
      lat: coords.lat, lng: coords.lng,
      detectedAt: new Date(Date.now() - i * 3 * 86400000).toISOString(),
      resolvedAt: d.status === 'resolved' ? new Date(Date.now() - i * 86400000).toISOString() : null,
      source: 'WeatherAPI Mock',
    });
  });

  console.log('✅ Database seeded');
}

module.exports = { db, seedDatabase, calcPremium, getDisruptionLabel, getWeekStart, getWeekEnd, CITY_COORDS };
