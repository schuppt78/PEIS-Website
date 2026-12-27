/* Synthetic browser-DOM test of the beta handler; no network or actual submission. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/beta-form.js'),'utf8');
const fields=['applicant_name','organization_name','job_title','business_email','industry','project_type','project_size','record_count','evaluation_problem','project_status','ground_truth','structured_feedback','future_paid_interest','comments'];
const values=Object.fromEntries(fields.map(x=>[x,x==='business_email'?'synthetic@example.test':'Synthetic']));
function element(value=''){return {value,textContent:'',disabled:false,events:{},classList:{add(){},remove(){}},addEventListener(k,f){this.events[k]=f},focus(){},scrollIntoView(){},setAttribute(){},removeAttribute(){}}}
async function execute({preview=false,auto=false,token=true,reply,invalid=false,capabilities=true}={}){
 const vals={...values};if(invalid)vals.business_email='not-an-email';
 const map=Object.fromEntries(fields.map(k=>[k,element(vals[k])]));
 const ids=Object.fromEntries(['founding-beta-form','beta-modal','modal-close-btn','modal-ref-number','modal-summary-text','modal-title','copy-record-btn','download-record-btn','capabilities-group'].map(k=>[k,element()]));
 const submitBtn=element();
 const form=ids['founding-beta-form'];form.querySelector=(q)=>q.includes('[name="')?map[q.match(/\[name="([^"]+)"/)[1]]:q.includes('button')?submitBtn:null;
 form.querySelectorAll=(q)=>q==='input[name="capabilities"]:checked'?(capabilities?[element('Scope')]:[]):Object.values(map);
 form.reset=()=>{resets++};
 let requests=0,record=null,resets=0;
 const document={getElementById:k=>ids[k],querySelector:q=>q.includes('peis-owner-preview')?(preview?{}:null):(auto?{}:null),addEventListener:(e,f)=>f()};
 const context={document,FormData:function(){this.get=k=>k==='turnstile_token'?(token?'synthetic-challenge':null):vals[k]},fetch:async()=>{requests++;if(reply instanceof Error)throw reply;return reply},navigator:{clipboard:{writeText:async v=>record=JSON.parse(v)}},setTimeout:()=>{},alert:()=>{},Date,Math,JSON,console};
 vm.runInNewContext(source,context);
 await form.events.submit({preventDefault(){}});
 if(ids['modal-summary-text'].textContent)await ids['copy-record-btn'].events.click();
 return {requests,record,title:ids['modal-title'].textContent,message:ids['modal-summary-text'].textContent,submitDisabled:submitBtn.disabled,resets};
}
(async()=>{
 const cases=[
 [{preview:true,auto:true,reply:new Error('unexpected')},0,'OWNER_PREVIEW_ONLY','Preview record prepared'],
 [{auto:true,reply:new Error('offline')},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,reply:{ok:false}},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,reply:{ok:true,json:async()=>{throw Error('HTML fallback')}}},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,reply:{ok:true,json:async()=>({success:true,reference_id:'INVALID'})}},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,reply:{ok:true,json:async()=>({success:false,reference_id:'PEIS-BETA-FAKE'})}},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,reply:{ok:true,json:async()=>({success:true,reference_id:'PEIS-BETA-VALID',storage:'CONFIRMED'})}},1,'SERVER_ACKNOWLEDGED','Endpoint acknowledged — review pending'],
 [{auto:true,reply:{ok:true,json:async()=>({success:true,reference_id:'PEIS-BETA-VALID'})}},1,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{reply:new Error('should not post')},0,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{auto:true,token:false,reply:new Error('should not post')},0,'LOCAL_EXPORT_ONLY','Application prepared locally'],
 [{invalid:true},0,null,''],
 [{capabilities:false},0,null,'']
 ];
 for(const [config,count,status,title] of cases){
   const r=await execute(config);assert.equal(r.requests,count);assert.equal(r.record?.status??null,status);assert.equal(r.title,title);assert.equal(r.submitDisabled,false);
   if(status==='SERVER_ACKNOWLEDGED')assert.equal(r.record.reference_id,'PEIS-BETA-VALID');
   if(status==='LOCAL_EXPORT_ONLY')assert.match(r.message,/No online delivery is confirmed/);
   if(status==='OWNER_PREVIEW_ONLY')assert.match(r.message,/No application was sent/);
   assert.equal(r.resets,status==='SERVER_ACKNOWLEDGED'?1:0);
 } console.log(cases.length+'/'+cases.length+' synthetic beta-handler scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1});
