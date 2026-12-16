import {randomUUID} from 'node:crypto';
import {catalog,plans} from './catalog.mjs';
export const initialState=()=>({leads:{},reports:[],events:[]});
export const now=()=>new Date().toISOString();
export function newLead(name){return {id:randomUUID(),name:String(name||'Demo visitor').slice(0,80),createdAt:now(),status:'new',consent:false,profile:{},messages:[],objections:[],intent:'unknown',summary:'',recommendation:null,pendingBooking:false,followup:null,followupCount:0,bookings:[]};}
export function message(lead,role,text){lead.messages.push({role,text:String(text).slice(0,4000),at:now()});}
export function event(state,type,lead,extra={}){state.events.push({type,leadId:lead?.id||null,at:now(),...extra});}
export function optOut(lead){lead.consent=false;lead.followup=null;lead.optedOut=true;}
export function applyDecision(state,lead,d){
 if(!d||typeof d.reply!=='string'||!d.reply.trim()) throw new Error('Invalid AI response');
 for(const k of ['teamSize','useCase','budget','timeline']) if(typeof d.profile?.[k]==='string'&&d.profile[k].trim()) lead.profile[k]=d.profile[k].slice(0,200);
 if(['unknown','interested','undecided','comparing','ready','not_interested'].includes(d.intent)) lead.intent=d.intent;
 if(typeof d.summary==='string') lead.summary=d.summary.slice(0,600);
 if(typeof d.objection==='string'&&d.objection.trim()) lead.objections=[...new Set([...lead.objections,d.objection.slice(0,160)])].slice(-12);
 if(plans.some(p=>p.id===d.plan)) lead.recommendation=d.plan;
 if(!['converted','lost','escalated'].includes(lead.status)) lead.status=lead.profile.useCase&&lead.profile.teamSize?'qualified':'engaged';
 if(d.action==='opt_out'){optOut(lead);event(state,'opt_out',lead);}
 if(d.action==='escalate'&&lead.status!=='converted'){lead.status='escalated';lead.followup=null;event(state,'escalated',lead);}
 if(d.action==='close_lost'&&lead.status!=='converted'){lead.status='lost';lead.followup=null;event(state,'lost',lead);}
 if(d.action==='offer_booking'&&!['converted','lost','escalated'].includes(lead.status)){lead.pendingBooking=true;}
 if(d.action==='schedule_followup'&&lead.consent&&!lead.optedOut&&!['converted','lost','escalated'].includes(lead.status)&&lead.followupCount<2&&!lead.followup){
 const minutes=Number(process.env.FOLLOWUP_MINUTES)||1440; const delay=minutes!==1440?Math.max(1,minutes):Math.min(10080,Math.max(60,Number(d.followupMinutes)||1440));
 lead.followup={dueAt:new Date(Date.now()+delay*60000).toISOString(),reason:String(d.followupReason||'Check decision').slice(0,240),channel:'in_app'};event(state,'followup_scheduled',lead);
 }
 message(lead,'assistant',d.reply);
}
export function book(state,lead){if(lead.status==='converted')return lead.bookings[0];if(!lead.pendingBooking||['lost','escalated'].includes(lead.status))throw new Error('No pending demo offer');const booking={id:randomUUID(),plan:lead.recommendation,createdAt:now(),type:'simulated demo request'};lead.bookings.push(booking);lead.status='converted';lead.pendingBooking=false;lead.followup=null;message(lead,'assistant','Your simulated demo request is recorded. No real Calendly booking or payment was made.');event(state,'converted',lead);return booking;}
export function metrics(state){const leads=Object.values(state.leads),total=leads.length,converted=leads.filter(l=>l.status==='converted').length;const count=(values)=>values.reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{});const calls=state.events.filter(e=>e.type==='ai_call'||e.type==='ai_failure');const success=calls.filter(e=>e.type==='ai_call');return {total,converted,conversionRate:total?Math.round(1000*converted/total)/10:0,statuses:count(leads.map(l=>l.status)),demand:count(leads.map(l=>l.recommendation||'unassigned')),objections:count(leads.flatMap(l=>l.objections)),pending:leads.filter(l=>l.followup).length,followupsSent:state.events.filter(e=>e.type==='followup_sent').length,aiCalls:calls.length,aiFailures:calls.length-success.length,avgLatencyMs:success.length?Math.round(success.reduce((s,e)=>s+e.latency,0)/success.length):0,inputTokens:success.reduce((s,e)=>s+(e.inputTokens||0),0),outputTokens:success.reduce((s,e)=>s+(e.outputTokens||0),0)};}
export function createReport(state){const m=metrics(state);const top=Object.entries(m.objections).sort((a,b)=>b[1]-a[1])[0];const insights=[top?`Most frequent objection: ${top[0]} (${top[1]}). Review sales messaging and approved product documentation.`:'No objections recorded yet; collect more interactions.',m.aiFailures?`${m.aiFailures} AI errors recorded. Review provider availability and recovery logs.`:'No AI failures recorded.',m.pending?`${m.pending} leads have scheduled follow-ups; monitor completion.`:'No pending follow-ups.',m.total?`Demo request conversion is ${m.conversionRate}%; this is not paid revenue.`:'No leads yet.'];return {id:randomUUID(),at:now(),date:now().slice(0,10),metrics:m,insights};}
export async function runJobs(state,{deliver=async()=>({mode:'in_app'})}={}){let sent=0;for(const lead of Object.values(state.leads)){if(!lead.followup||new Date(lead.followup.dueAt)>new Date())continue;const job=lead.followup;lead.followup=null;if(!lead.consent||lead.optedOut||['converted','lost','escalated'].includes(lead.status)||lead.followupCount>=2)continue;const p=plans.find(p=>p.id===lead.recommendation);message(lead,'assistant',`Following up on our previous discussion${p?' about '+p.name:''}. ${lead.profile.useCase?'You mentioned '+lead.profile.useCase+'. ':''}Are you still interested in exploring a plan or requesting a demo? You can opt out at any time.`);lead.followupCount++;sent++;event(state,'followup_sent',lead,{reason:job.reason});}const date=now().slice(0,10);let report=state.reports.find(r=>r.date===date);if(!report){report=createReport(state);state.reports.unshift(report);}const emailConfigured = Boolean(
    process.env.RESEND_API_KEY &&
    process.env.REPORT_FROM &&
    process.env.REPORT_TO
);

if (report.delivery?.mode === 'in_app' && emailConfigured) {
    const fresh = createReport(state);

    Object.assign(report, {
        at: fresh.at,
        metrics: fresh.metrics,
        insights: fresh.insights
    });
}

if (!report.delivery ||
    report.delivery.mode === 'failed' ||
    (report.delivery.mode === 'in_app' && emailConfigured)) {try{report.delivery=await deliver(report);}catch(e){report.delivery={mode:'failed',error:String(e.message).slice(0,200)};}}return {sent,report};}
export {catalog};
