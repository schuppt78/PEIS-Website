/**
 * Optional Cloudflare Pages intake endpoint. OFF until the owner has separately
 * qualified real durable storage and the anti-abuse challenge. The public form
 * defaults to local export + manual email; no live provider is required.
 */
const LIMIT=64*1024;
const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,error)=>response(status,{success:false,error});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const keys=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
const text=(v,max,optional=false)=>typeof v==='string'&&v.length<=max&&(optional||v.trim().length>0);
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const caps=['Master Chronology Construction','Evidence Mapping & Provenance','Contradiction & Discrepancy Detection','Notice Compliance Auditing','Schedule Intelligence & CPM Float Analysis','RFI Turnaround Timeline Analysis','Change Event & Mod Reconstruction','Dependency Revalidation Cascades'];
async function readLimited(req){
 const header=req.headers.get('content-length');
 if(header!==null&&(!/^\d+$/.test(header)||Number(header)>LIMIT))throw new RangeError();
 if(!req.body)throw new SyntaxError();
 const reader=req.body.getReader();const chunks=[];let length=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>LIMIT){await reader.cancel();throw new RangeError();}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
function validated(body){
 if(!keys(body,['reference_id','submitted_at','status','applicant','project_profile','evaluation_scope','collaboration_terms','data_governance_notice','turnstile_token']))return null;
 const {applicant:a,project_profile:p,evaluation_scope:s,collaboration_terms:t,data_governance_notice:g}=body;
 if(!keys(a,['name','organization','title','email','industry'])||!keys(p,['type','approx_size','approx_records','status','ground_truth_known'])||!keys(s,['primary_problem','capabilities_of_interest'])||!keys(t,['feedback_commitment','future_paid_interest','comments'])||!keys(g,['confidential_records_submitted','classified_or_phi_submitted','requires_manual_qualification']))return null;
 if(!text(a.name,100)||!text(a.organization,150)||!text(a.title,100)||!text(a.email,150)||!emailPattern.test(a.email.trim())||!text(a.industry,100)||!text(p.type,150)||!text(p.approx_size,50)||!text(p.approx_records,50)||!text(p.status,50)||!text(p.ground_truth_known,100)||!text(s.primary_problem,2000)||!text(t.feedback_commitment,100)||!text(t.future_paid_interest,100)||!(t.comments===undefined||text(t.comments,1000,true)))return null;
 if(!Array.isArray(s.capabilities_of_interest)||!s.capabilities_of_interest.length||s.capabilities_of_interest.length>caps.length||!s.capabilities_of_interest.every(x=>caps.includes(x))||new Set(s.capabilities_of_interest).size!==s.capabilities_of_interest.length)return null;
 if(g.confidential_records_submitted!==false||g.classified_or_phi_submitted!==false||g.requires_manual_qualification!==true)return null;
 const clean=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
 return {applicant:clean(a),project_profile:clean(p),evaluation_scope:clean(s),collaboration_terms:clean(t),data_governance_notice:clean(g)};
}
export async function onRequestPost({request,env}){
 // Fail closed. A real storage binding and challenge verification are prerequisites.
 if(env.BETA_INTAKE_ENABLED!=='true'||!env.BETA_DB||!env.TURNSTILE_SECRET_KEY)return fail(503,'Online application intake is not available. Prepare a local record and contact PEIS manually.');
 const contentType=request.headers.get('content-type')||'';
 if(!/^application\/json(?:\s*;|$)/i.test(contentType))return fail(415,'JSON content is required.');
 let body;try{body=await readLimited(request);}catch(e){return fail(e instanceof RangeError?413:400,e instanceof RangeError?'Application exceeds 64 KB.':'Malformed JSON application.');}
 const data=validated(body);if(!data)return fail(422,'Invalid or incomplete application fields.');
 if(!text(body.turnstile_token,2048))return fail(403,'Anti-abuse verification required.');
 try{
  const params=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:body.turnstile_token});
  const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:params,signal:AbortSignal.timeout(8000)});
  if(!verify.ok||!(await verify.json()).success)return fail(403,'Anti-abuse verification failed.');
 }catch{return fail(503,'Anti-abuse verification unavailable.');}
 const reference_id='PEIS-BETA-'+crypto.randomUUID().toUpperCase(),received_at=new Date().toISOString();
 const record={reference_id,received_at,status:'PENDING_MANUAL_REVIEW',...data};
 try{
  const result=await env.BETA_DB.prepare('INSERT INTO beta_applications (reference_id, received_at, status, org_name, applicant_email, payload_json) VALUES (?, ?, ?, ?, ?, ?)').bind(reference_id,received_at,record.status,record.applicant.organization,record.applicant.email,JSON.stringify(record)).run();
  if(result?.success!==true||result?.meta?.changes!==1)return fail(503,'Application storage could not be confirmed. Keep the local record.');
 }catch{return fail(503,'Application storage could not be confirmed. Keep the local record.');}
 // Storage success is authoritative; a notification is optional, not a receipt claim.
 let notification='NOT_CONFIGURED';
 if(env.NOTIFICATION_WEBHOOK_URL){
  notification='FAILED';
  try{
   const url=new URL(env.NOTIFICATION_WEBHOOK_URL);
   if(url.protocol==='https:'){
    const reply=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'NEW_PEIS_BETA_APPLICATION',ref:reference_id}),signal:AbortSignal.timeout(8000),redirect:'error'});
    if(reply.ok)notification='ACKNOWLEDGED';
   }
  }catch{}
 }
 return response(201,{success:true,reference_id,received_at,storage:'CONFIRMED',notification,message:'Application record stored for manual review. No acceptance or email delivery is implied.'});
}
