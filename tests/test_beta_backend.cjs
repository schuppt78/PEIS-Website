/* Runs the exact proposed Cloudflare endpoint in Node against isolated mocks.
 * No network call, database, email, provider, or real personal data is used. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=fs.readFileSync(path.resolve(__dirname,'../functions/api/beta-apply.js'),'utf8');
(async()=>{
const {onRequestPost}=await import('data:text/javascript;base64,'+Buffer.from(file).toString('base64'));
const originalFetch=global.fetch;let fetches=[],writes=[],dbMode,challenge,webhook;
global.fetch=async(url,opts)=>{fetches.push({url:String(url),body:opts.body});if(String(url).includes('turnstile')){if(challenge==='throw')throw Error('synthetic outage');return new Response(JSON.stringify({success:challenge!=='reject'}),{status:200})}if(webhook==='throw')throw Error('synthetic outage');return new Response('{}',{status:webhook==='reject'?500:200})};
const data={reference_id:'untrusted-client-id',submitted_at:'2026-12-26',status:'LOCAL_EXPORT_ONLY',applicant:{name:'Synthetic QA',organization:'Test Company',title:'Reviewer',email:'sample@example.test',industry:'Commercial Construction'},project_profile:{type:'Demo building',approx_size:'Under $10M',approx_records:'100 - 500 documents',status:'Active / Ongoing Construction',ground_truth_known:'Not Applicable'},evaluation_scope:{primary_problem:'Synthetic evaluation',capabilities_of_interest:['Master Chronology Construction']},collaboration_terms:{feedback_commitment:'Moderate',future_paid_interest:'Maybe',comments:'Test only'},data_governance_notice:{confidential_records_submitted:false,classified_or_phi_submitted:false,requires_manual_qualification:true},turnstile_token:'synthetic-token'};
const envBase={BETA_INTAKE_ENABLED:'true',TURNSTILE_SECRET_KEY:'synthetic-only',BETA_DB:{prepare(sql){return {bind(...args){return {async run(){writes.push(args);if(dbMode==='throw')throw Error('synthetic failure');return dbMode==='zero'?{success:true,meta:{changes:0}}:dbMode==='false'?{success:false}:{success:true,meta:{changes:1}}}}}}}}};
let count=0;
async function run(name,{env=envBase,body=data,raw,contentType='application/json',expected,writeCount,fetchCount,stored=false,db='ok',verify='ok',hook='ok'}={}){
 fetches=[];writes=[];dbMode=db;challenge=verify;webhook=hook;
 const req=new Request('https://example.test/api/beta-apply',{method:'POST',headers:{'Content-Type':contentType},body:raw??JSON.stringify(body)});
 const res=await onRequestPost({request:req,env});const result=await res.json();
 assert.equal(res.status,expected,name);assert.equal(result.success,stored,name);assert.equal(writes.length,writeCount,name);assert.equal(fetches.length,fetchCount,name);
 assert.equal(res.headers.get('cache-control'),'no-store');
 if(stored){assert.equal(result.storage,'CONFIRMED');assert.match(result.reference_id,/^PEIS-BETA-[A-Z0-9-]+$/);assert.notEqual(result.reference_id,data.reference_id);const record=JSON.parse(writes[0][5]);assert.equal(record.applicant.email,'sample@example.test');assert.equal(record.reference_id,result.reference_id);assert.ok(!('turnstile_token' in record));assert.ok(!('client_ip_hash' in record));}
 else{assert.ok(!result.reference_id);assert.ok(!result.storage);}
 count++;return result;
}
try{
 await run('disabled default',{env:{},expected:503,writeCount:0,fetchCount:0});
 await run('storage absent',{env:{...envBase,BETA_DB:undefined},expected:503,writeCount:0,fetchCount:0});
 await run('challenge absent',{env:{...envBase,TURNSTILE_SECRET_KEY:undefined},expected:503,writeCount:0,fetchCount:0});
 await run('wrong type',{contentType:'text/plain',expected:415,writeCount:0,fetchCount:0});
 await run('malformed JSON',{raw:'{',expected:400,writeCount:0,fetchCount:0});
 await run('64KB guard',{raw:'x'.repeat(65537),expected:413,writeCount:0,fetchCount:0});
 for(const [name,body] of [['null',null],['type confusion',{...data,applicant:{...data.applicant,name:123}}],['blank required',{...data,project_profile:{...data.project_profile,type:' '}}],['invalid email',{...data,applicant:{...data.applicant,email:'invalid'}}],['wrong capabilities',{...data,evaluation_scope:{...data.evaluation_scope,capabilities_of_interest:'no'}}],['unknown capability',{...data,evaluation_scope:{...data.evaluation_scope,capabilities_of_interest:['unknown']}}],['duplicate scope',{...data,evaluation_scope:{...data.evaluation_scope,capabilities_of_interest:['Master Chronology Construction','Master Chronology Construction']}}],['disallowed nested property',{...data,applicant:{...data.applicant,password:'not-a-real-secret'}}],['attachment',{...data,attachments:['synthetic']}],['unconfirmed data boundary',{...data,data_governance_notice:{...data.data_governance_notice,confidential_records_submitted:true}}],['too long',{...data,evaluation_scope:{...data.evaluation_scope,primary_problem:'x'.repeat(2001)}}]])await run(name,{body,expected:422,writeCount:0,fetchCount:0});
 await run('no token',{body:{...data,turnstile_token:''},expected:403,writeCount:0,fetchCount:0});
 await run('challenge rejected',{verify:'reject',expected:403,writeCount:0,fetchCount:1});
 await run('challenge outage',{verify:'throw',expected:503,writeCount:0,fetchCount:1});
 for(const mode of ['throw','zero','false'])await run('storage '+mode,{db:mode,expected:503,writeCount:1,fetchCount:1});
 const stored=await run('confirmed storage',{expected:201,writeCount:1,fetchCount:1,stored:true});assert.equal(stored.notification,'NOT_CONFIGURED');
 for(const [mode,label] of [['ok','ACKNOWLEDGED'],['reject','FAILED'],['throw','FAILED']]){
  const received=await run('notification '+mode,{env:{...envBase,NOTIFICATION_WEBHOOK_URL:'https://example.test/mock'},hook:mode,expected:201,writeCount:1,fetchCount:2,stored:true});assert.equal(received.notification,label);
  const notification=JSON.parse(fetches[1].body);assert.deepEqual(Object.keys(notification),['event','ref']);assert.equal(notification.ref,received.reference_id);
 }
 console.log(count+'/'+count+' server-endpoint scenarios passed; all provider calls mocked');
}finally{global.fetch=originalFetch;}
})().catch(e=>{console.error(e);process.exit(1)});
