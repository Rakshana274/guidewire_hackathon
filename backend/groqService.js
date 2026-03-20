// groqService.js — Real AI via Groq (llama-3.3-70b-versatile)
require('dotenv').config();
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

// ── Helper: call Groq and parse JSON ──────────────────────────────────────────
async function askGroq(systemPrompt, userPrompt, fallback) {
  try {
    const chat = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 800,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
    });
    const raw = chat.choices[0]?.message?.content || '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return fallback;
  } catch (err) {
    console.error('[Groq] Error:', err.message);
    return fallback;
  }
}

// ── 1. AI Risk Assessment ─────────────────────────────────────────────────────
async function groqRiskAssessment(worker) {
  const system = `You are an insurance actuary AI specializing in parametric income protection for Indian gig workers.
Analyze the worker profile and return ONLY a JSON object — no markdown, no explanation outside JSON.`;

  const user = `Worker profile:
- Name: ${worker.name}
- Platform: ${worker.platform} (${worker.segment} delivery)
- City: ${worker.city}, Zone: ${worker.zone || worker.city}
- Avg Weekly Earning: ₹${worker.avgWeeklyEarning}
- Working ${worker.workingDays} days/week, ${worker.hoursPerDay} hours/day

Calculate a weekly premium (₹49–₹499), risk score (0.0–1.0), and provide human-readable explanation.

Respond ONLY with this JSON:
{
  "riskScore": 0.42,
  "riskLevel": "Medium",
  "weeklyPremium": 185,
  "maxWeeklyPayout": 2800,
  "coverageAmount": 5600,
  "explanation": "2-3 sentence explanation of risk factors specific to this worker",
  "keyRisks": ["risk 1", "risk 2", "risk 3"]
}`;

  const avgEarning = worker.avgWeeklyEarning || 3500;
  const fallback = {
    riskScore: 0.40,
    riskLevel: 'Medium',
    weeklyPremium: Math.round(avgEarning * 0.045),
    maxWeeklyPayout: Math.round(avgEarning * 0.80),
    coverageAmount: Math.round(avgEarning * 1.60),
    explanation: `${worker.platform} delivery partner in ${worker.city}. Risk assessed based on city weather patterns and platform exposure.`,
    keyRisks: ['Weather disruption risk', 'Urban delivery zone exposure', 'Seasonal income variance'],
  };

  const result = await askGroq(system, user, fallback);
  // Ensure numeric fields
  result.riskScore      = parseFloat(result.riskScore)      || fallback.riskScore;
  result.weeklyPremium  = parseInt(result.weeklyPremium)    || fallback.weeklyPremium;
  result.maxWeeklyPayout= parseInt(result.maxWeeklyPayout)  || fallback.maxWeeklyPayout;
  result.coverageAmount = parseInt(result.coverageAmount)   || fallback.coverageAmount;
  return result;
}

// ── 2. AI Fraud Detection ─────────────────────────────────────────────────────
async function groqFraudDetection(claimData, worker, signals) {
  const system = `You are an insurance fraud detection AI for a parametric income insurance platform for Indian gig workers.
Analyze signals and return ONLY a JSON object.`;

  const user = `Claim analysis:
- Worker: ${worker.name}, Platform: ${worker.platform}, City: ${worker.city}
- Claimed disruption: ${claimData.disruptionType} in ${claimData.city}
- Hours lost: ${claimData.hoursLost || 4}

Fraud signals detected:
- Location match: ${signals.location?.valid ? 'VALID' : 'MISMATCH'} (${signals.location?.distanceKm || 0}km from registered zone)
- Worker was active before claim: ${signals.activity?.wasActive ? 'YES' : 'NO'}
- Duplicate claim (same event this week): ${signals.duplicate?.isDuplicate ? 'YES - ' + signals.duplicate.count + ' found' : 'NO'}
- Claim velocity (claims in 30 days): ${signals.velocity?.recentCount || 0}
- Disruption corroborated by external data: ${signals.disruption?.confirmed ? 'YES' : 'NO'}

Respond ONLY with this JSON:
{
  "fraudScore": 0.12,
  "isFlagged": false,
  "riskLevel": "Clean",
  "verdict": "APPROVE",
  "reasoning": "2-3 sentence natural language explanation of the fraud assessment",
  "confidence": 0.92
}`;

  const baseScore = (
    (!signals.location?.valid ? 0.35 : 0) +
    (!signals.activity?.wasActive ? 0.25 : 0) +
    (signals.duplicate?.isDuplicate ? 0.40 : 0) +
    (signals.velocity?.recentCount >= 4 ? 0.20 : 0) +
    (!signals.disruption?.confirmed ? 0.30 : 0)
  );
  const fallback = {
    fraudScore: Math.min(0.99, baseScore),
    isFlagged: baseScore > 0.50,
    riskLevel: baseScore < 0.2 ? 'Clean' : baseScore < 0.5 ? 'Suspicious' : 'High Risk',
    verdict: baseScore > 0.50 ? 'HOLD' : 'APPROVE',
    reasoning: baseScore < 0.2 ? 'All fraud checks passed. Claim appears legitimate based on location, activity, and disruption corroboration.' : 'Multiple fraud signals detected. Flagged for manual review.',
    confidence: 0.85,
  };

  const result = await askGroq(system, user, fallback);
  result.fraudScore = parseFloat(result.fraudScore) || fallback.fraudScore;
  result.isFlagged  = result.fraudScore > 0.50 || result.verdict === 'HOLD';
  return result;
}

// ── 3. GigBot Chat Assistant ──────────────────────────────────────────────────
async function groqChatBot(messages, workerContext) {
  const system = `You are GigBot, a friendly AI assistant for GigShield — an income protection insurance platform for Indian gig delivery workers (Zomato, Swiggy, Zepto, Amazon etc.).

Worker context: ${JSON.stringify(workerContext)}

Your role:
- Help workers understand their insurance policy, coverage, and payouts
- Explain parametric insurance in simple Hindi-English (Hinglish is fine)
- Clarify what disruptions are covered (weather, floods, curfews, strikes)
- Guide workers on how to check claims and payouts
- Keep responses SHORT (2-4 sentences max), friendly and practical
- NEVER advise on health insurance, vehicle repairs, or accidents — that's out of scope
- If asked about premium or payout numbers, use the worker's actual data from context`;

  try {
    const chat = await groq.chat.completions.create({
      model: MODEL,
      temperature: 0.6,
      max_tokens: 300,
      messages: [
        { role: 'system', content: system },
        ...messages,
      ],
    });
    return chat.choices[0]?.message?.content || "Sorry, I couldn't process that. Please try again.";
  } catch (err) {
    console.error('[Groq Chat] Error:', err.message);
    return "GigBot is temporarily unavailable. Please try again in a moment.";
  }
}

// ── 4. Disruption Impact Narrative ────────────────────────────────────────────
async function groqDisruptionNarrative(disruption, workersAffected, totalPayout) {
  const system = `You are an insurance platform AI writing brief disruption impact summaries. Return only plain text, 2-3 sentences.`;
  const user = `Disruption: ${disruption.label} in ${disruption.city} (${disruption.zone}).
Severity: ${(disruption.severity * 100).toFixed(0)}%. Workers affected: ${workersAffected}. Total payout: ₹${totalPayout.toLocaleString('en-IN')}.
Write a 2-sentence impact summary for the admin dashboard.`;

  try {
    const chat = await groq.chat.completions.create({
      model: MODEL, temperature: 0.4, max_tokens: 150,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    });
    return chat.choices[0]?.message?.content || `${disruption.label} in ${disruption.city} affected ${workersAffected} workers. Auto-payouts of ₹${totalPayout.toLocaleString('en-IN')} processed.`;
  } catch {
    return `${disruption.label} in ${disruption.city} affected ${workersAffected} workers. Auto-payouts of ₹${totalPayout.toLocaleString('en-IN')} processed.`;
  }
}

// ── 5. Claim Explanation for Worker ──────────────────────────────────────────
async function groqClaimExplanation(claim, policy) {
  const system = `You are GigShield's claim processing AI. Write a short, friendly explanation for a gig worker about their claim outcome. Use simple language. 2-3 sentences max.`;
  const user = `Claim details:
- Disruption: ${claim.disruptionLabel} in ${claim.city}
- Hours lost: ${claim.hoursLost}
- Payout: ₹${claim.payoutAmount}
- Status: ${claim.status}
- Fraud score: ${(claim.fraudScore * 100).toFixed(0)}%
Write a friendly message explaining the outcome to the worker.`;

  try {
    const chat = await groq.chat.completions.create({
      model: MODEL, temperature: 0.5, max_tokens: 150,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    });
    return chat.choices[0]?.message?.content || '';
  } catch {
    return '';
  }
}

module.exports = { groqRiskAssessment, groqFraudDetection, groqChatBot, groqDisruptionNarrative, groqClaimExplanation };
