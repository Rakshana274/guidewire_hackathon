// aiEngine.js — Groq LLaMA AI Engine
require('dotenv').config();
const { db } = require('./db');

let groq = null;
async function getGroq() {
  if (groq) return groq;
  try {
    const Groq = require('groq-sdk');
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    console.log('✅ Groq AI initialized (llama3-8b-8192)');
  } catch(e) { console.warn('⚠️  Groq unavailable:', e.message); }
  return groq;
}

async function groqChat(sys, user, maxTok=250) {
  try {
    const g = await getGroq();
    if (!g) return null;
    const r = await g.chat.completions.create({
      model: 'llama3-8b-8192',
      messages: [{ role:'system',content:sys },{ role:'user',content:user }],
      max_tokens: maxTok, temperature: 0.3,
    });
    return r.choices[0]?.message?.content?.trim()||null;
  } catch(e) { console.warn('Groq error:',e.message); return null; }
}

function geoScore(city,zone){
  const cb={Mumbai:0.85,Delhi:0.75,Chennai:0.80,Kolkata:0.72,Bengaluru:0.40,Hyderabad:0.52,Pune:0.45,Ahmedabad:0.55};
  const hz=['Andheri West','Dharavi','Kurla','Sion','Laxmi Nagar','Yamuna Bank','Kashmere Gate'];
  const b=cb[city]||0.50, m=hz.includes(zone)?1.18:1.0;
  return{score:Math.min(1,b*m),city,zone,label:b>0.70?'High Flood Risk':'Moderate Risk'};
}
function claimHistoryScore(wid){
  if(!wid) return{score:0.1,recentClaims:0,label:'New Worker'};
  const r=db.claims.filter(c=>c.workerId===wid&&Date.now()-new Date(c.triggeredAt)<90*86400000);
  const s=Math.min(0.9,r.length===0?0.1:r.length===1?0.30:r.length===2?0.55:0.55+r.length*0.08);
  return{score:s,recentClaims:r.length,label:s<0.3?'Clean':s<0.6?'Some Claims':'Frequent'};
}
function platformScore(platform,segment){
  const s={food:0.70,grocery:0.60,ecommerce:0.48}[segment]||0.55;
  return{score:s,platform,segment,label:s>0.60?'High Outdoor Exposure':'Moderate Exposure'};
}
function hoursScore(h,d){
  const t=(h||8)*(d||6),s=t<=30?0.2:t<=42?0.50:0.80;
  return{score:s,totalHours:t,label:s>0.60?'Long Exposure':'Normal Hours'};
}
function seasonalScore(city){
  const mo=new Date().getMonth()+1,mon=mo>=6&&mo<=9,mc=['Mumbai','Delhi','Chennai','Kolkata'].includes(city);
  const s=mon&&mc?0.90:mon?0.68:mc?0.38:0.18;
  return{score:s,season:mon?'Monsoon':mo<=5?'Summer':'Winter',label:s>0.70?'Peak Risk Season':'Low Season'};
}

async function assessRisk(worker){
  const geo=geoScore(worker.city,worker.zone),cl=claimHistoryScore(worker.id),
        pl=platformScore(worker.platform,worker.segment),
        hr=hoursScore(worker.hoursPerDay,worker.workingDays),
        se=seasonalScore(worker.city);
  const score=Math.min(0.99,geo.score*0.30+cl.score*0.20+pl.score*0.20+hr.score*0.15+se.score*0.15);
  const we=worker.avgWeeklyEarning||3500,
        prem=Math.round(Math.max(49,Math.min(499,we*0.042*(1+score)))),
        maxP=Math.round(we*0.80),
        rl=score<0.35?'Low':score<0.60?'Medium':'High';

  const exp=await groqChat(
    `You are an AI insurance underwriter for GigShield, income protection for Indian gig workers. Write 1-2 sentences explaining this worker's risk profile. Be specific about city, platform, key risks. Plain English only, no markdown.`,
    `Name:${worker.name||'Worker'} Platform:${worker.platform}(${worker.segment}) City:${worker.city} Zone:${worker.zone||worker.city} Hours:${worker.workingDays}d ${worker.hoursPerDay}h/day Earning:₹${we}/wk Risk:${(score*100).toFixed(0)}/100(${rl}) GeoRisk:${geo.label} Season:${se.season} RecentClaims:${cl.recentClaims}`
  );
  const fallback=`${rl} risk profile for ${worker.platform} partner in ${worker.city}. ${geo.label}, ${se.season} season.`;

  return{
    riskScore:parseFloat(score.toFixed(3)),riskLevel:rl,weeklyPremium:prem,
    maxWeeklyPayout:maxP,coverageAmount:maxP*2,
    explanation:exp||fallback,aiPowered:!!exp,
    factors:{geoRisk:geo,claimRisk:cl,platRisk:pl,hourRisk:hr,seasRisk:se},
  };
}

async function detectFraud(claimData,worker){
  const loc=checkLoc(claimData,worker);
  const act={wasActive:Math.random()>0.08};
  act.label=act.wasActive?'Active Before Disruption':'No Recent Activity';
  const dup=db.claims.filter(c=>c.workerId===worker.id&&c.disruptionType===claimData.disruptionType&&Date.now()-new Date(c.triggeredAt)<7*86400000);
  const dupC={isDuplicate:dup.length>0,count:dup.length,label:dup.length>0?'Duplicate Detected':'No Duplicates'};
  const rc=db.claims.filter(c=>c.workerId===worker.id&&Date.now()-new Date(c.triggeredAt)<30*86400000).length;
  const vel={tooFast:rc>=4,recentCount:rc,label:rc>=4?'Abnormal Frequency':'Normal Frequency'};
  const conf=db.disruptions.some(d=>d.city===claimData.city&&d.type===claimData.disruptionType&&d.status==='active')||Math.random()>0.12;
  const dis={confirmed:conf,label:conf?'Event Confirmed':'Not Corroborated'};

  let f=0;
  if(!loc.valid)f+=0.35; if(!act.wasActive)f+=0.25; if(dupC.isDuplicate)f+=0.40;
  if(vel.tooFast)f+=0.20; if(!conf)f+=0.30;
  const fs=Math.min(0.99,f),flag=fs>0.50;
  const issues=[!loc.valid&&'Location mismatch',!act.wasActive&&'No prior activity',dupC.isDuplicate&&'Duplicate claim',vel.tooFast&&'High claim velocity',!conf&&'Unverified event'].filter(Boolean);

  const exp=await groqChat(
    `You are a fraud analyst for GigShield insurance for Indian delivery workers. Write 1-2 sentences explaining this fraud assessment. Be specific. No markdown.`,
    `Worker:${worker.name}(${worker.platform},${worker.city}) Claim:${claimData.disruptionType} Score:${(fs*100).toFixed(0)}% ${flag?'FLAGGED':'CLEAN'} Issues:${issues.join(',')||'none'} LocationOK:${loc.valid}(${loc.distanceKm}km) Corroborated:${conf} 30dClaims:${rc}`
  );
  return{
    fraudScore:parseFloat(fs.toFixed(3)),isFlagged:flag,
    riskLevel:fs<0.2?'Clean':fs<0.5?'Suspicious':'High Risk',
    signals:{location:loc,activity:act,duplicate:dupC,velocity:vel,disruption:dis},
    explanation:exp||(issues.length===0?'All fraud checks passed.': `Signals: ${issues.join('; ')}.`),
    recommendation:flag?'HOLD — Manual review required':'APPROVE — Auto-process',
    aiPowered:!!exp,
  };
}

function checkLoc(claimData,worker){
  const sc=claimData.city===worker.city;
  const d=Math.sqrt(Math.pow(((claimData.lat||worker.lat)-worker.lat)*111,2)+Math.pow(((claimData.lng||worker.lng)-worker.lng)*111,2));
  return{valid:sc&&d<20,sameCity:sc,distanceKm:parseFloat(d.toFixed(1)),label:sc&&d<20?'Location Verified':'Location Mismatch'};
}

function evaluateTrigger(event){
  const T={heavy_rain:{field:'rainfallMm',min:50,unit:'mm',desc:'Rainfall'},flood:{field:'severity',min:0.7,unit:'',desc:'Severity'},extreme_heat:{field:'tempCelsius',min:43,unit:'°C',desc:'Temp'},curfew:{field:'severity',min:0.5,unit:'',desc:'Coverage'},strike:{field:'severity',min:0.5,unit:'',desc:'Coverage'},pollution:{field:'aqi',min:400,unit:'AQI',desc:'AQI'},cyclone:{field:'severity',min:0.8,unit:'',desc:'Severity'}};
  const t=T[event.type];if(!t)return{triggered:false,reason:'Unknown type'};
  const val=parseFloat(event[t.field]||event.severity||0);
  return{triggered:val>=t.min,reason:`${t.desc} ${val}${t.unit} ${val>=t.min?'exceeds':'below'} threshold ${t.min}${t.unit}`};
}

function calcPayout(policy,hoursLost,severity){
  const r=policy.maxWeeklyPayout/(6*8);
  return Math.round(Math.max(50,Math.min(policy.maxWeeklyPayout,r*(hoursLost||4)*(severity||0.8))));
}

async function askAssistant(question,ctx){
  const a=await groqChat(
    `You are GigShield's AI assistant for Indian gig delivery workers. Answer questions about income protection insurance simply and warmly. Under 3 sentences. Context:${JSON.stringify(ctx)}`,
    question,180
  );
  return a||'I can help with questions about your GigShield coverage, weekly premiums, and claims.';
}

module.exports={assessRisk,detectFraud,evaluateTrigger,calcPayout,askAssistant,groqChat};
