const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=process.argv[2]||require('path').resolve(__dirname,'../project-quote.html');
const src=fs.readFileSync(path,'utf8'),ids=[...src.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const results=[],assertions={count:0};
const equal=(a,b,m)=>{assertions.count++;assert.deepEqual(a,b,m)};
const ok=(a,m)=>{assertions.count++;assert.ok(a,m)};
const throws=(fn,m)=>{assertions.count++;assert.throws(fn,m)};
equal(new Set(ids).size,ids.length,'Duplicate static IDs');
let downloads=[],printCount=0,confirmAnswer=true,lastBlob;const events={};
class Elem{
 constructor(tag){this.tagName=tag;this.attrs={};this.children=[];this.listeners={};this.textContent='';this.value='';this.checked=false;this.disabled=false;this.validity={valid:true};this.className='';this.parentNode=null;this.open=false;this.readOnly=false;}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='value')this.value=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 append(...a){for(const x of a)if(x instanceof Elem)x.parentNode=this;this.children.push(...a)}
 replaceChildren(...a){this.children=[];this.append(...a)}
 addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(x=>x!==this)}
 click(){if(this.tagName==='a'&&this.attrs.download)downloads.push({name:this.attrs.download,blob:lastBlob});this.emit('click')}
 emit(k){let promises=[];for(const x of this.listeners[k]||[])promises.push(x({target:this}));return promises}
 focus(){}
 all(){return this.children.flatMap(x=>x instanceof Elem?[x,...x.all()]:[])}
 matches(sel){if(sel==='details[open]')return this.tagName==='details'&&this.open;if(sel==='.details-card')return this.className.split(/\s+/).includes('details-card');if(sel==='input')return this.tagName==='input';const m=sel.match(/^input\[name="([^"]+)"\]\[value="([^"]+)"\]$/);return m&&this.tagName==='input'&&this.attrs.name===m[1]&&this.attrs.value===m[2];}
 querySelectorAll(sel){return this.all().filter(x=>this.matches.call(x,sel))}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
}
const map=new Map(ids.map(id=>[id,new Elem('div')])),doc={getElementById:id=>map.get(id)||null,createElement:tag=>new Elem(tag),body:new Elem('body')};
let calls=[],nextResponse;
const ctx={crypto:require('crypto').webcrypto,AbortController,fetch:async(url,options)=>{calls.push({url,options});if(!nextResponse)throw Error('Unplanned submission in test');return nextResponse();},document:doc,console,Intl,Date,URL:{createObjectURL(b){lastBlob=b;return 'blob:mock'},revokeObjectURL(){}},Blob,window:{print(){printCount++},confirm(){return confirmAnswer},addEventListener(k,f){(events[k]??=[]).push(f)}},setTimeout(){},clearTimeout,assert:{equal,deepEqual:equal,ok,throws},record:(name,count)=>results.push({name,cases:count}),downloads};
vm.createContext(ctx);
const script=src.match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInContext(script,ctx,{filename:'configurator.js'});
vm.runInContext(`
const eq=(a,b,m)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),m);
const testEqual=(id,expected)=>assert.equal($(id).textContent,expected,id);
const radio=(root,val)=>$(root).all().find(x=>x.type==='radio'&&x.attrs.value===val);
const select=(root,val)=>{const e=radio(root,val);assert.ok(e,root+':'+val);e.checked=true;e.emit('change')};
const input=(root,label)=>$(root).all().find(x=>x.attrs['aria-label']===label);
const check=(root,label,on=true)=>{const e=input(root,label);assert.ok(e,label);e.checked=on;e.emit('change')};
const qchange=(root,label,v)=>{const e=input(root,label);assert.ok(e,label);e.value=String(v);e.emit('input');e.emit('change')};
const field=(id,v)=>{$(id).value=v;$(id).emit('input')};
const fillModule=(type,r)=>{for(const [k] of moduleSpecs[type])r[k]=k==='name'?(r.name||'Test item'):'Synthetic '+k+' answer';};
const reset=()=>{state={category:'website',packageId:'',add:{},guide:{},maintenance:'none',custom:false,complexity:[],ack:false,form:{},auto:{},features:[],screens:[],workflows:[],purchases:initialPurchases()};for(const k of baseFields)$(k).value='';$('ack').checked=false;$('customFlag').checked=false;renderPricing();drawModules('feature','features','extraFeatures');drawModules('screen','screens','screens');drawModules('workflow','workflows','workflows');drawPurchases();update()};
testEqual('total','Choose a package');testEqual('deposit','—');
select('packages','site2');testEqual('total','$500–$750');
check('featureChoices','Select Scheduling integration');qchange('featureChoices','Quantity for Scheduling integration',2);testEqual('total','$800–$1,350');
assert.equal(selectedFeatures().filter(x=>x.id.includes(':scheduling:')).length,2);
state.auto['feature:website:scheduling:1'].purpose='Existing requirement 1';state.auto['feature:website:scheduling:2'].purpose='Existing requirement 2';
check('assistChoices','Select Domain registration walkthrough');check('assistChoices','Select Hosting setup walkthrough');testEqual('assistTotal','$125');testEqual('total','$925–$1,475');testEqual('deposit','$462.50–$737.50');testEqual('balance','$462.50–$737.50');
select('packages','site4');testEqual('addTotal','$150–$300');testEqual('total','$1,275–$1,925');eq(state.add.scheduling,'1');assert.equal(state.auto['feature:website:scheduling:1'].purpose,'Existing requirement 1');assert.equal(state.auto['feature:website:scheduling:2'].purpose,'Existing requirement 2');
assert.equal(selectedFeatures().filter(x=>x.id.includes(':scheduling:')).length,2);
check('featureChoices','Select extra Scheduling integration',false);testEqual('addTotal','$0');testEqual('total','$1,125–$1,625');
`,ctx);
vm.runInContext(`
record('Interactive package, quantity, inclusion conversion and setup fees',1);
check('featureChoices','Select extra Custom online form');qchange('featureChoices','Quantity for Custom online form',2);testEqual('addTotal','$150–$300');assert.equal(selectedFeatures().filter(x=>x.id.includes(':forms:')).length,3);
check('featureChoices','Select extra Custom online form',false);
for(const bad of ['',0,-1,1.5,100,'1e2','abc','Infinity']){check('featureChoices','Select extra Scheduling integration');qchange('featureChoices','Quantity for Scheduling integration',bad);testEqual('total','Check quantities');testEqual('deposit','—');assert.ok(totalState().invalid.includes('Scheduling integration'));check('featureChoices','Select extra Scheduling integration',false);}
for(const good of [1,2,99]){check('featureChoices','Select extra Scheduling integration');qchange('featureChoices','Quantity for Scheduling integration',good);assert.equal(totalState().features[0],150*good);assert.equal(totalState().features[1],300*good);check('featureChoices','Select extra Scheduling integration',false);}
check('assistChoices','Select Additional setup assistance');qchange('assistChoices','Quantity for Additional setup assistance',1.1);testEqual('total','Check quantities');testEqual('balance','—');check('assistChoices','Select Additional setup assistance',false);
record('Invalid and boundary quantities for feature and guided services',12);
select('maintenanceChoices','web2');testEqual('monthly','$50/mo');testEqual('total','$1,125–$1,625');
select('packages','site8');testEqual('total','$3,625–$5,125');assert.ok(totalState().unpriced);assert.ok($('depositLabel').textContent.includes('priced portion'));
select('categories','private');testEqual('total','Choose a package');testEqual('monthly','$0/mo');testEqual('assistTotal','$125');
select('packages','app4');assert.ok(!radio('maintenanceChoices','private'));select('maintenanceChoices','mobile');testEqual('monthly','$150/mo');select('packages','app1');testEqual('monthly','$0/mo');assert.ok(!radio('maintenanceChoices','mobile'));select('maintenanceChoices','private');testEqual('monthly','$100/mo');
select('packages','app6');testEqual('total','Individual quote');testEqual('deposit','—');testEqual('balance','—');
record('Maintenance compatibility, category switch and advanced/custom portal tier',1);
reset();select('packages','site2');
const vendor=(i,required,frequency,amount,provider='Test vendor')=>{Object.assign(state.purchases[i],{required,frequency,amount,provider});update();};
vendor(0,'Already owned','Annual','26');testEqual('vendorAnnual','$26');testEqual('total','$500–$750');
vendor(1,'Required','Monthly','10.25');testEqual('vendorMonthly','$10.25');
vendor(2,'Required','One-time','0');testEqual('vendorOne','$0');assert.equal(vendorResult(state.purchases[2]).open,false);
vendor(3,'Required','Usage-based','7.25');assert.equal(vendorResult(state.purchases[3]).kind,'usage');assert.ok(vendorResult(state.purchases[3]).open);testEqual('vendorOne','$0');
vendor(4,'Not required','Annual','200');testEqual('vendorAnnual','$26');
vendor(5,'Required','No additional cost','777');testEqual('vendorOne','$0');assert.equal(vendorResult(state.purchases[5]).open,false);
vendor(6,'Required','Monthly','0.1');testEqual('vendorMonthly','$10.35');
$('addPurchase').emit('click');const extra=state.purchases[state.purchases.length-1];Object.assign(extra,{name:'Additional vendor',required:'Required',frequency:'Monthly',amount:'0.20',provider:'Vendor ABC'});update();testEqual('vendorMonthly','$10.55');
for(const bad of ['-1','0.001','NaN','Infinity','1e3','100000001']){extra.amount=bad;update();assert.ok(vendorResult(extra).invalid);assert.equal(totalState().vendor.monthly,10.35);assert.ok(update().missing.includes('Correct invalid vendor cost inputs'));}
extra.amount='0.20';update();assert.ok(!vendorResult(extra).invalid);testEqual('vendorMonthly','$10.55');testEqual('total','$500–$750');
record('Vendor controls: owned renewal, no charge, usage, excluded costs, decimal precision, added vendor and invalid amounts',14);
for(const k of REQUIRED_BASE)field(k,k==='email'?'synthetic@example.test':'Synthetic '+k+' answer');$('ack').checked=true;$('ack').emit('change');
state.auto['package:site2'].purpose='Only purpose';assert.ok(update().missing.some(x=>x.includes('Selected feature details')));assert.ok(update().missing.some(x=>x.includes('At least one page')));assert.ok(update().missing.some(x=>x.includes('At least one workflow')));
fillModule('feature',state.auto['package:site2']);$('addScreen').emit('click');$('addWorkflow').emit('click');assert.ok(update().missing.some(x=>x.includes('Page/screen details')));assert.ok(update().missing.some(x=>x.includes('Workflow details')));
fillModule('screen',state.screens[0]);fillModule('workflow',state.workflows[0]);assert.equal(update().missing.length,0);assert.ok($('readiness').textContent.includes('ready for PEIS review'));
field('email','invalid');assert.ok(update().missing.includes('Valid email address'));field('email','synthetic@example.test');$('ack').checked=false;$('ack').emit('change');assert.ok(update().missing.includes('Client responsibility acknowledgment'));$('ack').checked=true;$('ack').emit('change');
$('addFeature').emit('click');assert.ok(update().missing.some(x=>x.includes('Custom feature details')));fillModule('feature',state.features[0]);assert.equal(update().missing.length,0);assert.ok(totalState().unpriced);assert.ok($('depositLabel').textContent.includes('priced portion'));
const c=$('complexityOptions').all().find(x=>x.attrs['aria-label']===COMPLEXITY[0][1]);c.checked=true;c.emit('change');assert.ok(state.complexity.includes('sensitive'));assert.ok(totalState().unpriced);
assert.equal(update().missing.length,0);
record('Full intake readiness and unanswered field/role/workflow/acknowledgment validation',1);
const saved=exportData();assert.equal(saved.schema,SCHEMA);assert.equal(saved.status,'READY_FOR_PEIS_REVIEW');eq(saved.estimate.knownOneTimeRange,[500,750]);eq(saved.estimate.estimatedDepositRange,[250,375]);assert.equal(saved.estimate.clientPaidVendorEstimates.annual,26);assert.equal(saved.estimate.clientPaidVendorEstimates.monthly,10.55);assert.equal(saved.intake.screens.length,1);assert.equal(saved.intake.workflows.length,1);assert.equal(saved.intake.customFeatures.length,1);assert.equal(saved.intake.purchases.length,8);assert.ok(saved.readableSummary.includes('CLIENT-PAID THIRD-PARTY PURCHASES'));assert.ok(saved.readableSummary.includes('priced portion only'));assert.ok(saved.readableSummary.includes('Synthetic steps answer'));
$('downloadJson').emit('click');$('downloadText').emit('click');assert.equal(downloads.length,2);assert.ok(downloads[0].name.endsWith('_REVIEW.json'));assert.ok(downloads[1].name.endsWith('_REVIEW.txt'));
$('print').emit('click');assert.ok($('printReport').textContent.includes('Synthetic steps answer'));
const tampered=JSON.parse(JSON.stringify(saved));tampered.estimate.knownOneTimeRange=[1,1];tampered.estimate.estimatedDepositRange=[1,1];importState(tampered);testEqual('total','$500–$750');assert.equal(state.screens[0].name,saved.state.screens[0].name);assert.equal(state.purchases.length,8);assert.ok(state.complexity.includes('sensitive'));assert.equal(update().missing.length,0);
const bad=JSON.parse(JSON.stringify(saved));bad.state.add.evil=4;const before=JSON.stringify(state);assert.throws(()=>importState(bad));assert.equal(JSON.stringify(state),before);assert.throws(()=>importState({schema:'unknown'}));
const malformed=JSON.parse(JSON.stringify(saved));malformed.state.screens=[{name:123}];assert.throws(()=>importState(malformed));assert.equal(JSON.stringify(state),before);
const many=JSON.parse(JSON.stringify(saved));many.state.screens=Array.from({length:101},(_,i)=>({name:'Screen '+i,content:'Data'}));importState(many);assert.equal(state.screens.length,101);assert.equal(state.screens[100].name,'Screen 100');assert.ok(update().missing.some(x=>x.includes('Page/screen details')));
const legacy={schema:'PEIS-client-intake-v1',state:{category:'website',packageId:'site2',add:{scheduling:2,forms:0},guide:{domain:1},maintenance:'web1',custom:false,ack:false,form:{project:'Legacy'},auto:{'package:site2':{name:'Old package',purpose:'Old answer'},'add:scheduling':{name:'Scheduling',purpose:'Legacy booking'}},features:[],screens:[],workflows:[],purchases:[{name:'Domain name',required:'Already owned',frequency:'Annual',amount:'26'}]}};
importState(legacy);testEqual('total','$850–$1,400');assert.equal(state.auto['feature:website:scheduling:1'].purpose,'Legacy booking');assert.equal(totalState().vendor.annual,26);assert.equal(state.form.project,'Legacy');assert.ok(update().missing.length>0);
record('End-to-end export, print data, resume, malicious price change, invalid import, 101 records and legacy import',1);
`,ctx);
vm.runInContext(`
const oraclePackages=[
['website','site1',300,400],['website','site2',500,750],['website','site3',750,1250],['website','site4',1000,1500],['website','site5',1500,2500],['website','site6',1250,2500],['website','site7',400,1000],['website','site8',3500,5000],
['desktop','desk1',350,750],['desktop','desk2',150,500],['desktop','desk3',500,1000],['desktop','desk4',1000,2000],['desktop','desk5',1500,3000],
['private','app1',750,1500],['private','app2',1250,2500],['private','app3',1500,2500],['private','app4',2000,3500],['private','app5',3000,5000],['private','app6',null,null]];
const oracleA={pages:[75,75,['website']],forms:[75,150,['website','private']],payments:[150,300,['website','desktop','private']],scheduling:[150,300,['website','desktop','private']],email:[100,250,['website','desktop','private']],sms:[150,300,['website','desktop','private']],dashboard:[350,750,['website','desktop','private']],database:[250,750,['website','desktop','private']],pdf:[150,350,['website','desktop','private']]};
const oracleG={domain:50,hosting:75,developer:100,billing:75,service:75,time:60};
const oracleIncluded={site4:['scheduling','forms'],site5:['dashboard'],site6:['payments'],site8:['forms','scheduling','dashboard','email'],desk4:['database'],desk5:['database','pdf'],app3:['scheduling']};
const oracleMaint={none:0,web1:25,web2:50,web3:75,desk:75,private:100,mobile:150};
assert.equal(P.length,oraclePackages.length);assert.equal(A.length,Object.keys(oracleA).length);assert.equal(G.length,Object.keys(oracleG).length);assert.equal(M.length,Object.keys(oracleMaint).length);
let combinations=0,guideCombinations=0,quantityCases=0,maintenanceCases=0;
for(const [category,id,low,high] of oraclePackages){
 reset();state.category=category;state.packageId=id;state.add={};state.guide={};const p=pkg();eq([p.low,p.high],[low,high]);eq([...(p.included||[])].sort(),[...(oracleIncluded[id]||[])].sort());
 const allowed=Object.keys(oracleA).filter(key=>oracleA[key][2].includes(category));
 for(let mask=0;mask<(1<<allowed.length);mask++){
  state.add={};let elow=low??0,ehigh=high??0,alow=0,ahigh=0;for(let j=0;j<allowed.length;j++)if(mask&(1<<j)){const a=allowed[j];state.add[a]='1';alow+=oracleA[a][0];ahigh+=oracleA[a][1];}
  const t=totalState();eq(t.known,[elow+alow,ehigh+ahigh]);eq(t.features,[alow,ahigh]);assert.equal(t.ready,low!==null);assert.equal(t.lines.filter(l=>l.kind==='Included').length,(oracleIncluded[id]||[]).length);combinations++;
 }
 state.add={};const keys=Object.keys(oracleG);
 for(let mask=0;mask<(1<<keys.length);mask++){state.guide={};let fee=0;for(let i=0;i<keys.length;i++)if(mask&(1<<i)){const k=keys[i];state.guide[k]='1';fee+=oracleG[k];}const t=totalState();eq(t.guide,[fee,fee]);eq(t.known,[(low??0)+fee,(high??0)+fee]);guideCombinations++;}
 state.guide={};
 for(const a of allowed){for(const n of [1,2,3,10,50,99]){state.add={[a]:String(n)};const t=totalState();eq(t.features,[oracleA[a][0]*n,oracleA[a][1]*n]);eq(t.known,[(low??0)+oracleA[a][0]*n,(high??0)+oracleA[a][1]*n]);quantityCases++;}}
 state.add={};for(const m of M){state.maintenance=m.id;let expected=0;if(m.allowed.includes(category)){expected=oracleMaint[m.id];if(category==='private'&&['app4','app5'].includes(id)&&m.id!=='mobile'&&m.id!=='none')expected=0;if(category==='private'&&['app1','app2','app3'].includes(id)&&m.id!=='private'&&m.id!=='none')expected=0;}assert.equal(totalState().maint,expected);eq(totalState().known,[low??0,high??0]);maintenanceCases++;}
}
reset();state.category='website';state.packageId='site1';for(const a of Object.keys(oracleG))for(const n of [1,2,3,10,50,99]){state.guide={[a]:String(n)};eq(totalState().guide,[oracleG[a]*n,oracleG[a]*n]);quantityCases++;}
record('All package/add-on combinations at one unit',combinations);record('Every guided setup subset for each package',guideCombinations);record('Boundary quantity price calculations',quantityCases);record('Maintenance/package cross-checks',maintenanceCases);
`,ctx);
vm.runInContext(`
function completeViaUi(category,id){
 reset();select('categories',category);select('packages',id);
 for(const k of REQUIRED_BASE)field(k,k==='email'?'synthetic@example.test':'Synthetic '+k+' response');
 $('ack').checked=true;$('ack').emit('change');
 for(const rootId of ['requiredFeatures'])for(const card of $(rootId).querySelectorAll('.details-card'))for(const item of card.all().filter(i=>['input','textarea'].includes(i.tagName)&&!i.readOnly)){item.value='Complete answer';item.emit('input');}
 $('addScreen').emit('click');$('addWorkflow').emit('click');
 for(const rootId of ['screens','workflows'])for(const card of $(rootId).querySelectorAll('.details-card'))for(const item of card.all().filter(i=>['input','textarea'].includes(i.tagName)&&!i.readOnly)){item.value='Complete '+rootId+' answer';item.emit('input');}
 for(const name of purchases){const e=input('purchases',name+' required');assert.ok(e);e.value='Not required';e.emit('change');}
 assert.equal(update().missing.length,0,'End-to-end readiness '+id);assert.equal(exportData().status,'READY_FOR_PEIS_REVIEW');
 assert.ok(exportData().intake.selectedFeatures.every(r=>!fieldMissing('feature',r).length));
}
completeViaUi('website','site8');assert.ok(totalState().unpriced);testEqual('total','$3,500–$5,000');
completeViaUi('desktop','desk2');testEqual('total','$150–$500');
completeViaUi('private','app5');testEqual('total','$3,000–$5,000');
// Real interface control callbacks (using mock DOM) for added vendor and owned renewal.
const req=input('purchases','Domain name required'),freq=input('purchases','Domain name frequency'),amt=input('purchases','Domain name estimated cost');
req.value='Already owned';req.emit('change');freq.value='Annual';freq.emit('change');amt.value='12.34';amt.emit('input');testEqual('vendorAnnual','$12.34');req.value='Not required';req.emit('change');assert.ok(amt.disabled);testEqual('vendorAnnual','$0');
$('addPurchase').emit('click');const n=input('purchases','Additional purchase 1 name');assert.ok(n);n.value='Custom provider';n.emit('input');const vr=input('purchases','Additional purchase 1 required');vr.value='Required';vr.emit('change');const vf=input('purchases','Additional purchase 1 frequency');vf.value='Monthly';vf.emit('change');const va=input('purchases','Additional purchase 1 estimated cost');va.value='2.50';va.emit('input');testEqual('vendorMonthly','$2.50');
$('addScreen').emit('click');const cards=$('screens').querySelectorAll('.details-card');const second=cards[cards.length-1];second.querySelector('input').value='Remove me';second.querySelector('input').emit('input');const remove=second.all().find(e=>e.tagName==='button'&&e.textContent==='Remove');window.confirm=()=>false;remove.emit('click');assert.equal(state.screens.length,2);window.confirm=()=>true;remove.emit('click');assert.equal(state.screens.length,1);
reset();$('downloadJson').emit('click');assert.equal(exportData().status,'DRAFT');assert.ok(downloads[downloads.length-1].name.endsWith('_DRAFT.json'));
record('Full form input handlers for website, spreadsheet and mobile app; vendor status, remove confirmation and draft export',3);
`,ctx);
(async()=>{
 const data=JSON.parse(await downloads[0].blob.text());equal(data.schema,'PEIS-client-intake-v2');equal(data.status,'READY_FOR_PEIS_REVIEW');ok((await downloads[1].blob.text()).includes('CLIENT-PAID THIRD-PARTY PURCHASES'));equal(printCount,1);
 // Real handler-level import: use same synthetic downloaded Blob via file-input API.
 const fileElem=map.get('importFile');fileElem.files=[{size:downloads[0].blob.size,text:()=>downloads[0].blob.text()}];await Promise.all(fileElem.emit('change'));
 equal(map.get('total').textContent,'$500–$750');equal(map.get('exportStatus').textContent,'Saved intake resumed.');
 fileElem.files=[{size:11,text:async()=>'{not json'}];await Promise.all(fileElem.emit('change'));ok(map.get('exportStatus').textContent.startsWith('Unable to resume:'));equal(map.get('total').textContent,'$500–$750');
 fileElem.files=[{size:26*1024*1024,text:async()=>'{ }'}];await Promise.all(fileElem.emit('change'));ok(map.get('exportStatus').textContent.includes('25 MB'));equal(map.get('total').textContent,'$500–$750');
 // Print via direct browser beforeprint listener should populate the current report.
 for(const fn of events.beforeprint||[])fn();ok(map.get('printReport').textContent.includes('Synthetic steps answer'));
 results.push({name:'Download payloads, file-input resume/error handling and beforeprint event',cases:1});
 // Copy/paste alternative uses the same import schema, limits and recalculation as files.
 map.get('showJson').emit('click');const pasted=map.get('transferData').value;const parsed=JSON.parse(pasted);
 equal(parsed.status,'READY_FOR_PEIS_REVIEW');equal(parsed.estimate.knownOneTimeRange,[500,750]);
 map.get('showSummary').emit('click');ok(map.get('transferData').value.includes('CLIENT-PAID THIRD-PARTY PURCHASES'));
 map.get('transferData').value='bad JSON';map.get('restorePasted').emit('click');ok(map.get('transferStatus').textContent.startsWith('Unable to resume:'));equal(map.get('total').textContent,'$500–$750');
 const forged=JSON.parse(pasted);forged.estimate.knownOneTimeRange=[1,1];map.get('transferData').value=JSON.stringify(forged);map.get('restorePasted').emit('click');equal(map.get('total').textContent,'$500–$750');equal(map.get('transferStatus').textContent,'Saved intake resumed.');
 map.get('transferData').value='x'.repeat(26*1024*1024);map.get('restorePasted').emit('click');ok(map.get('transferStatus').textContent.includes('25 MB'));
 if(process.env.PEIS_QA_FIXTURE_PATH)fs.writeFileSync(process.env.PEIS_QA_FIXTURE_PATH,pasted);
 results.push({name:'Copy/paste alternative, readable preview, tamper-resistant restoration, invalid and oversized data',cases:5});


 // Submission transport is mocked; no real network or customer data.
 const clickSend=()=>Promise.all(map.get('sendInquiry').emit('click'));
 const status=()=>map.get('inquiryStatus').textContent;
 const setField=(k,v)=>{map.get(k).value=v;map.get(k).emit('input')};
 const checkField=(k,v)=>{map.get(k).checked=v;map.get(k).emit('change')};
 const accepted=()=>({ok:true,json:async()=>({success:'true',message:'The form was submitted successfully.'})});
 const recent=()=>JSON.parse(calls[calls.length-1].options.body);
 vm.runInContext('reset()',ctx);checkField('sendConsent',false);
 equal(calls.length,0,'No network send during UI or export/import tests');
 await clickSend();equal(calls.length,0);ok(status().includes('Permission to submit'));
 for(const [k,v] of Object.entries({business:'Fictional QA LLC',contact:'QA Example',email:'wrong',objective:'Need a simple public website',phone:'555-0100',contactPreference:'Email mornings'}))setField(k,v);
 checkField('ack',true);checkField('sendConsent',true);
 await clickSend();equal(calls.length,0);ok(status().includes('Valid email address'));
 setField('email','qa@example.test');checkField('sendConsent',false);
 await clickSend();equal(calls.length,0);ok(status().includes('Permission'));
 checkField('sendConsent',true);map.get('inquiryHoney').value='bot';
 await clickSend();equal(calls.length,0);ok(status().includes('not submitted'));
 map.get('inquiryHoney').value='';
 nextResponse=()=>({ok:true,json:async()=>({success:'false',message:'This form needs Activation.'})});
 await clickSend();equal(calls.length,1);ok(status().includes('could not confirm'));equal(recent().package,'Not selected — recommend during consultation');equal(recent().email,'qa@example.test');ok(recent().project_intake.includes('Need a simple public website'));ok(recent().project_intake.includes('Not answered'));ok(recent().project_intake.includes('Email mornings'));
 const stableRef=recent().reference;ok(/^PEIS-REQ-[0-9]{8}-[0-9A-F]{16}$/.test(stableRef));
 nextResponse=()=>({ok:false,json:async()=>({success:true,message:'The form was submitted successfully.'})});
 await clickSend();equal(calls.length,2);ok(status().includes('could not confirm'));equal(recent().reference,stableRef);
 nextResponse=()=>({ok:true,json:async()=>{throw Error('invalid JSON')}});
 await clickSend();equal(calls.length,3);ok(status().includes('could not confirm'));equal(recent().reference,stableRef);
 nextResponse=()=>{throw Error('network timeout')};
 await clickSend();equal(calls.length,4);ok(status().includes('could not confirm'));ok(map.get('objective').value.includes('Need a simple'));
 nextResponse=()=>({ok:true,json:async()=>({success:'true',message:'Activation required'})});
 await clickSend();equal(calls.length,5);ok(status().includes('could not confirm'));
 nextResponse=()=>({ok:true,json:async()=>({success:'true'})});
 await clickSend();equal(calls.length,6);ok(status().includes('could not confirm'));
 let release;nextResponse=()=>new Promise(resolve=>{release=resolve});
 const sending=clickSend();await Promise.resolve();ok(map.get('sendInquiry').disabled);
 await clickSend();equal(calls.length,7);release(accepted());await sending;ok(status().includes('accepted for email delivery'));ok(status().includes(stableRef));ok(map.get('sendInquiry').disabled);
 await clickSend();equal(calls.length,7);
 setField('objective','Edited project');ok(!map.get('sendInquiry').disabled);
 vm.runInContext("select('packages','site2');check('assistChoices','Select Domain registration walkthrough')",ctx);
 nextResponse=accepted;await clickSend();equal(calls.length,8);equal(recent().preliminary_estimate,'$550–$800');ok(recent().project_intake.includes('$275–$400'));ok(recent().project_intake.includes('Client purchases, owns'));ok(recent().reference!==stableRef);
 equal(calls[7].options.method,'POST');equal(calls[7].options.credentials,'omit');equal(calls[7].options.redirect,'error');equal(calls[7].options.headers.Accept,'application/json');
 // New or restored answers require fresh consent; never automatically send.
 map.get('showJson').emit('click');const saved=map.get('transferData').value;map.get('restorePasted').emit('click');equal(map.get('sendConsent').checked,false);equal(calls.length,8);
 checkField('sendConsent',true);setField('objective','x'.repeat(85*1024));await clickSend();equal(calls.length,8);ok(status().includes('too large'));
 // Old hidden/inactive feature answers must not be sent; selected feature detail is preserved.
 vm.runInContext('reset()',ctx);
 for(const [k,v] of Object.entries({business:'QA2',contact:'QA2',email:'qa2@example.test',objective:'Workflow test'}))setField(k,v);
 checkField('ack',true);checkField('sendConsent',true);
 vm.runInContext("select('packages','site2');state.auto['package:site2'].purpose='ACTIVE REQUIREMENT';state.auto['package:desk1']={purpose:'INACTIVE PRIVATE DRAFT'}",ctx);
 nextResponse=accepted;await clickSend();equal(calls.length,9);ok(recent().project_intake.includes('ACTIVE REQUIREMENT'));ok(!recent().project_intake.includes('INACTIVE PRIVATE DRAFT'));
 if(process.env.PEIS_INQUIRY_PAYLOAD_PATH)fs.writeFileSync(process.env.PEIS_INQUIRY_PAYLOAD_PATH, JSON.stringify(JSON.parse(calls[7].options.body),null,2));
 results.push({name:'Explicit preliminary inquiry submission, minimal validation, consent, honeypot, activation refusal, HTTP/JSON/timeout failure, ambiguous retry, duplicate lock, changed inquiry, actual pricing, resume consent, payload limit, inactive answer isolation',cases:17});
 console.log(JSON.stringify({assertions:assertions.count,cases:results.reduce((a,b)=>a+b.cases,0),results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
