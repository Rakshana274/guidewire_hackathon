# 🛡️ GigShield — AI-Powered Parametric Insurance for India's Gig Economy

> **Guidewire DEVTrails 2026** — Team TrioNova  
> Persona: Food Delivery Partners (Zomato / Swiggy)

---

## 🚀 Quick Start (Run Locally)

### Prerequisites
- Node.js v18+ installed
- npm v9+

### 1. Install & Start Backend (Terminal 1)
```bash
cd gigshield/backend
npm install
npm start
```
API runs at → **http://localhost:5000**  
Health check → http://localhost:5000/health

### 2. Install & Start Frontend (Terminal 2)
```bash
cd gigshield/frontend
npm install
npm start
```
App opens at → **http://localhost:3000**

---

## 🔑 Demo Credentials

| Role   | Email                  | Password     |
|--------|------------------------|--------------|
| Worker | rajan@example.com      | password123  |
| Worker | priya@example.com      | password123  |
| Worker | amit@example.com       | password123  |
| Admin  | admin@gigshield.in     | admin123     |

---

## 🎯 What to Demo (Walkthrough)

### As a Worker:
1. Login → See personal dashboard with active policy
2. View **My Policy** — AI risk profile, weekly premium, coverage details
3. Go to **Claims** → Click "Report Disruption" → Submit a claim → Watch fraud check run
4. See payout in **Payouts** page

### As Admin:
1. Login → See platform-wide analytics with Recharts
2. Go to **Claims** → Click any row → See AI fraud signal breakdown → Approve/Reject flagged claims
3. Go to **Simulate Event** → Choose "Heavy Rainfall" in Mumbai → Click Trigger
4. Watch auto-claims process for all Mumbai workers with active policies
5. See disruption log update in real-time

---

## 🏗️ Architecture

```
gigshield/
├── backend/
│   ├── server.js       ← Express entry point + weekly cron
│   ├── db.js           ← In-memory database + seed data
│   ├── aiEngine.js     ← AI risk scoring + fraud detection
│   └── routes.js       ← All REST API endpoints
│
└── frontend/
    └── src/
        ├── App.js                    ← Routing (worker + admin)
        ├── context/AuthContext.js    ← JWT auth state
        ├── services/api.js           ← Axios API layer
        ├── components/Sidebar.js     ← Navigation
        └── pages/
            ├── Login.js              ← Auth
            ├── Register.js           ← 2-step onboarding + AI profile
            ├── WorkerDashboard.js    ← Worker home
            ├── PolicyPage.js         ← Policy details + AI factors
            ├── Claims.js             ← Claims + manual submission
            ├── Payouts.js            ← Payout history
            ├── AdminDashboard.js     ← Analytics + charts
            ├── AdminWorkers.js       ← Worker management
            ├── AdminPolicies.js      ← Policy management
            ├── AdminClaims.js        ← Fraud review interface
            ├── AdminDisruptions.js   ← Disruption log
            └── SimulateDisruption.js ← Parametric event simulator
```

---

## 🤖 AI/ML Features

### 1. Dynamic Risk Assessment (Premium Calculation)
Weighted scoring across 5 dimensions:
- **Geographic Risk (30%)** — City flood history + zone vulnerability map
- **Claim History (20%)** — Personal claim frequency in last 90 days
- **Platform Exposure (20%)** — Food > Grocery > E-commerce outdoor risk
- **Working Hours (15%)** — Weekly hour intensity
- **Seasonal Risk (15%)** — Monsoon season multiplier

Premium range: **₹49 – ₹499/week** based on score

### 2. Intelligent Fraud Detection
5 signals scored per claim:
| Signal | Weight | Logic |
|--------|--------|-------|
| Location Validation | 35% | GPS city + zone proximity check |
| Activity Check | 25% | Was worker active before claiming? |
| Duplicate Detection | 40% | Same event type in last 7 days |
| Claim Velocity | 20% | >4 claims in 30 days |
| Disruption Corroboration | 30% | Active disruption record exists? |

Fraud score > 50% → Flagged for manual admin review

### 3. Parametric Trigger Engine
Auto-triggers with thresholds:
| Event | Trigger Threshold |
|-------|------------------|
| Heavy Rain | ≥ 50mm rainfall |
| Flood | Severity ≥ 0.7 |
| Extreme Heat | ≥ 43°C |
| Curfew / Strike | Coverage ≥ 0.5 |
| Pollution | AQI ≥ 400 |

---

## 📋 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register worker + get AI risk profile |
| POST | /api/auth/login | Login (worker/admin) |
| GET  | /api/workers/me | Current worker data |
| GET  | /api/workers | All workers (admin) |
| GET  | /api/policies | Policies |
| POST | /api/policies/activate | Pay weekly premium |
| POST | /api/policies/renew | Renew for new week |
| GET  | /api/claims | Claims list |
| POST | /api/claims | Submit claim (fraud check runs) |
| POST | /api/claims/admin/review | Approve/reject flagged claim |
| GET  | /api/disruptions | All disruptions |
| POST | /api/disruptions/simulate | Trigger a parametric event |
| POST | /api/disruptions/:id/resolve | Resolve disruption |
| GET  | /api/analytics/dashboard | Admin analytics |
| GET  | /api/analytics/worker | Worker analytics |

---

## 💡 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6 |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Auth | JWT (jsonwebtoken) |
| Passwords | bcryptjs |
| Scheduling | node-cron (weekly renewal) |
| Database | In-memory (production: PostgreSQL) |
| Payment Mock | UPI simulator (TXN IDs generated) |
| Weather | Mock API (replace with OpenWeatherMap) |

---

## 🔒 Coverage Constraints Satisfied

- ✅ **INCOME LOSS ONLY** — No health, life, accident, or vehicle repair payouts
- ✅ **Weekly Pricing** — All premiums structured per week
- ✅ **Food Delivery Persona** — Zomato/Swiggy focused, supports grocery/ecommerce too
- ✅ **Parametric Automation** — Zero-touch claim processing
- ✅ **Fraud Detection** — 5-signal AI scoring system
- ✅ **Analytics Dashboard** — Worker + Admin views
