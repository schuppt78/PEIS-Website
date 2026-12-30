'use strict';
(()=>{
const root=document.documentElement, page=document.body.dataset.page||'detail';
const styles={alloy:['Cinematic Alloy','Sculpted metallic forms, dramatic light, mechanical movement.'],blueprint:['Holographic Blueprint','Transparent wireframes, connected nodes, technical visualization.'],glass:['Glass Architecture','Layered dimensional panels, reflections, refined spatial motion.'],
reactor:['Precision Reactor','Machined rings, a luminous intelligence core and mechanical separation.'],
portal:['Event Horizon','A deep optical tunnel with travelling light and a cinematic reveal.'],
genesis:['Particle Genesis','Thousands of light points assemble the PEIS identity and re-form.'],
twin:['Digital Twin','A miniature three-dimensional technology campus with animated data routes.'],
fabric:['Neural Fabric','Interwoven flowing data ribbons and intelligent wave motion.'],
orbital:['Orbital Command','A spatial constellation of connected systems orbiting an illuminated core.'],
monument:['Cinematic Monument','A monumental metallic structure unfolds into layered precision architecture.']};
const pageDesigns={home:'reactor',services:'twin',products:'orbital',portfolio:'glass',about:'monument',contact:'fabric',quote:'glass',detail:'orbital'};
const review=new URL(location.href),compare=false;
let design=pageDesigns[page]||'orbital';
if(compare){try{let saved=localStorage.getItem('peis-preview-style');if(styles[saved])design=saved}catch{}}
root.dataset.design=design;root.dataset.experience=compare?'comparison':'flagship';
const pane=document.createElement('div');pane.className='sw-preview';pane.setAttribute('aria-label','Private design comparison');
const label=document.createElement('label');label.htmlFor='sw-style';label.textContent='Preview design';const select=document.createElement('select');select.id='sw-style';for(const [value,style] of Object.entries(styles)){let opt=document.createElement('option');opt.value=value;opt.textContent=(Object.keys(styles).indexOf(value)+1)+'. '+style[0];select.append(opt)}select.value=design;const info=document.createElement('p');info.textContent=styles[design][1];const next=document.createElement('button');next.type='button';next.className='sw-next';next.textContent='Next design';next.addEventListener('click',()=>{const keys=Object.keys(styles);select.value=keys[(keys.indexOf(select.value)+1)%keys.length];setDesign(select.value)});pane.append(label,select,next,info);const header=document.querySelector('header.top,header.corp-header,header');if(compare){if(header)header.after(pane);else document.body.prepend(pane)}
const reviewLink=document.createElement('a');reviewLink.className='sw-review-link';if(compare){review.searchParams.delete('compare');reviewLink.textContent='Return to flagship'}else{review.searchParams.set('compare','1');reviewLink.textContent='Review other design concepts'}reviewLink.href=review.pathname+review.search+review.hash;
/* Private comparison controls retained only in the laboratory version. */
if(page==='home'&&!compare){const transform=document.querySelector('#transform');if(transform){const replay=document.createElement('button');replay.type='button';replay.id='cinema-replay';replay.className='sw-replay';replay.textContent='Replay cinematic';transform.after(replay)}}
if(page!=='home'&&header){const nav=header.querySelector('.corp-nav');const inner=header.querySelector('.corp-header-inner');if(nav&&inner){nav.id='sw-main-nav';const menu=document.createElement('button');menu.type='button';menu.className='sw-menu';menu.textContent='Menu';menu.setAttribute('aria-controls',nav.id);menu.setAttribute('aria-expanded','false');inner.insertBefore(menu,nav);menu.addEventListener('click',()=>{let open=nav.classList.toggle('sw-open');menu.setAttribute('aria-expanded',String(open))});nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('sw-open');menu.setAttribute('aria-expanded','false')}})}}

function setDesign(v){if(!styles[v])return;design=v;root.dataset.design=v;info.textContent=styles[v][1];try{localStorage.setItem('peis-preview-style',v)}catch{}document.dispatchEvent(new Event('peis-design-change'))}
select.addEventListener('change',()=>setDesign(select.value));
const data={
services:{caption:'Three development disciplines — connected architecture',links:[['Website development','#websites'],['Desktop applications','#desktop'],['Private applications','#private']],shape:'services'},
products:{caption:'Seven initiatives — conceptual intelligence network',links:[['PEIS','#peis'],['Lucevia','#lucevia'],['AIAA','#aiaa'],['Palinode','#palinode'],['Coventrail','#coventrail'],['Inspection','#inspection'],['Healthcare','#healthcare']],shape:'products'},
portfolio:{caption:'Responsive website, estimating tool and private portal',links:[['Website example','#web-example'],['Estimating tool','#desktop-example'],['Private portal','#portal-example'],['Before / after','#portfolio-comparison']],shape:'portfolio'},
about:{caption:'Evidence, human oversight, accountable development',links:[['Our mission','#mission'],['Our vision','#vision']],shape:'about'},
contact:{caption:'A direct path from inquiry to collaboration',links:[['Project inquiry','project-quote.html'],['Contact channels','#main-content']],shape:'contact'},
quote:{caption:'Visual project architecture — selected services update the model',links:[['Project packages','#pricing'],['Review and submit','#review']],shape:'quote'},
detail:{caption:'A connected evidence and evaluation workflow',links:[['All products','products.html'],['Services','services.html']],shape:'products'}
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver'in window&&!reduced.matches&&page!=='home'){
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pending');observer.unobserve(e.target)}}),{threshold:.08});
document.querySelectorAll('.corp-service-card,.corp-detail-card,.corp-product').forEach(e=>{e.classList.add('sw-reveal','pending');observer.observe(e)});
}
if(page==='portfolio'){
 const slider=document.querySelector('#compare-range'),compare=document.querySelector('#compare-stage');if(slider&&compare){function show(){compare.style.setProperty('--split',(100-Number(slider.value))+'%')}slider.addEventListener('input',show);let drag=false;function move(e){let r=compare.getBoundingClientRect();slider.value=String(Math.round(100-100*(e.clientX-r.left)/r.width));show()}compare.addEventListener('pointerdown',e=>{drag=true;compare.setPointerCapture(e.pointerId);move(e)});compare.addEventListener('pointermove',e=>{if(drag)move(e)});compare.addEventListener('pointerup',()=>drag=false);compare.addEventListener('pointercancel',()=>drag=false)}
}
if(page==='home')return;
const config=data[page],intro=document.querySelector(page==='quote'?'.quote-intro .shell':'.corp-page-intro .corp-wrap');
if(!config||!intro)return;
intro.classList.add('sw-interior-hero');
const copy=document.createElement('div');copy.className='sw-intro-copy';
for(const node of [...intro.childNodes]){if(node.nodeType===1&&node.matches('figure.design-photo')){node.classList.add('sw-original-art');intro.parentElement.after(node);continue}copy.append(node)}
intro.replaceChildren(copy);
const linkRow=document.createElement('nav');linkRow.className='sw-links';linkRow.setAttribute('aria-label','Explore '+page);
for(const [text,href] of config.links){let a=document.createElement('a');a.href=href;a.textContent=text;linkRow.append(a)}if(page!=='services')copy.append(linkRow);
const figure=document.createElement('figure');figure.className='sw-scene';
const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label',config.caption+'; interactive conceptual three-dimensional visualization.');
const cap=document.createElement('figcaption');const capText=document.createElement('span');capText.textContent=config.caption;const controls=document.createElement('div');controls.className='sw-controls';const rotate=document.createElement('button');rotate.type='button';rotate.textContent='Rotate';const pause=document.createElement('button');pause.type='button';pause.textContent=reduced.matches?'Play motion':'Pause motion';pause.setAttribute('aria-pressed',String(reduced.matches));controls.append(rotate,pause);cap.append(capText,controls);figure.append(canvas,cap);intro.append(figure);
const ctx=canvas.getContext('2d');if(!ctx){canvas.hidden=true;capText.textContent=config.caption+' — graphics unavailable on this device.';rotate.disabled=pause.disabled=true;return}
let width=0,height=0,dpr=1,angle=.55,target=.55,stopped=reduced.matches,visible=true,raf=0,last=0,selectedCount=3;
const TAU=Math.PI*2;let pointer=null;
function resize(){const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(2,Math.max(1.5,devicePixelRatio||1),Math.sqrt(750000/(width*height)));canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);request()}
function request(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}
function project(x,y,z){let ax=x*Math.cos(angle)+z*Math.sin(angle),az=-x*Math.sin(angle)+z*Math.cos(angle),ay=y*Math.cos(-.27)-az*Math.sin(-.27),zz=y*Math.sin(-.27)+az*Math.cos(-.27);let f=3.9/(3.9-zz),s=Math.min(width*.31,height*.40);return [width/2+ax*s*f,height*.47+ay*s*f,zz,f]}
function poly(points,fill,stroke,w=1){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(points[i][0],points[i][1]):ctx.moveTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function line(a,b,stroke='#72b5fa88',w=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
const geometry=[];
function cube(x,y,z,sx,sy,sz,kind='module'){let v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>project(x+a*sx,y+b*sy,z+c*sz));let ff=[[0,1,2,3],[4,5,6,7],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]];for(let i=0;i<6;i++){let p=ff[i].map(j=>v[j]);geometry.push({p,z:p.reduce((a,v)=>a+v[2],0)/4,i,kind})}}
function node(x,y,z,r=.13){let a=project(x,y,z),s=Math.min(width*.31,height*.40)*a[3]*r;let g=ctx.createRadialGradient(a[0]-s*.3,a[1]-s*.3,s*.05,a[0],a[1],s);g.addColorStop(0,'#f1f9ff');g.addColorStop(.35,'#82c8ff');g.addColorStop(1,'#264267');ctx.beginPath();ctx.arc(a[0],a[1],s,0,TAU);ctx.fillStyle=design==='blueprint'?'#184064':g;ctx.fill();ctx.strokeStyle='#b0ddff';ctx.lineWidth=1.2;ctx.stroke()}
function orbit(radius,tilt=0){let prev;for(let i=0;i<=72;i++){let t=i/72*TAU,p=project(Math.cos(t)*radius,Math.sin(t)*radius*Math.sin(tilt),Math.sin(t)*radius*Math.cos(tilt));if(prev)line(prev,p,design==='blueprint'?'#82bef58f':'#87b5d55c');prev=p}}
function labels(x,y,z,text){let p=project(x,y,z);ctx.fillStyle='#d7ebff';ctx.font='600 '+Math.max(9,Math.min(12,width*.025))+'px system-ui';ctx.textAlign='center';ctx.fillText(text,p[0],p[1])}
function draw(t){raf=0;let dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!stopped&&!reduced.matches)target+=dt*.20;angle+=(target-angle)*Math.min(1,dt*9);if(stopped&&Math.abs(target-angle)<.005)angle=target;ctx.clearRect(0,0,width,height);
const halo=ctx.createRadialGradient(width/2,height*.45,0,width/2,height*.45,Math.min(width,height)*.7);halo.addColorStop(0,design==='glass'?'#9fceff55':'#5d9ffb55');halo.addColorStop(1,'#09172b00');ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
if(design==='blueprint'){ctx.strokeStyle='#7bb5e32a';ctx.lineWidth=1;for(let x=0;x<width;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke()}for(let y=0;y<height;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke()}}
orbit(1.25,.10);orbit(1.43,.1);geometry.length=0;
if(config.shape==='services'){for(let i=0;i<3;i++){let x=(i-1)*.86;cube(x,.1,0,.36,.60,.30,'device');cube(x,-.07,.33,.28,.39,.025,'screen');for(let j=0;j<3;j++)cube(x,.44-j*.16,.38,.22,.04,.035,'screen')}}
else if(config.shape==='portfolio'){cube(-.42,-.04,.05,.72,.52,.055,'device');cube(-.42,-.06,.12,.63,.42,.015,'screen');cube(-.42,.56,.01,.9,.05,.38,'device');cube(.67,.18,.13,.29,.55,.065,'device');cube(.67,.16,.21,.24,.44,.012,'screen');cube(-.4,-.16,.15,.48,.035,.012,'module');cube(-.4,.05,.15,.47,.045,.012,'module')}
else if(config.shape==='products'){for(let i=0;i<7;i++){let a=i*TAU/7,x=Math.cos(a)*1.03,z=Math.sin(a)*1.03;let p=project(x,0,z),o=project(0,0,0);line(o,p,'#89cbff66',2);cube(x,0,z,.17,.24,.17,'module')}cube(0,0,0,.30,.30,.30,'core');orbit(.68,.75);orbit(.9,1.2)}
else if(config.shape==='about'){let vectors=[[-.7,-.45,0],[.7,-.45,0],[0,.55,0],[0,-.15,.65]];for(let i=0;i<vectors.length;i++)for(let j=i+1;j<vectors.length;j++)line(project(...vectors[i]),project(...vectors[j]),'#98c9f996',2);for(const p of vectors)cube(...p,.18,.18,.18,'module');cube(0,0,0,.29,.28,.29,'core')}
else if(config.shape==='contact'){for(let i=0;i<4;i++){let r=.27+i*.23;for(let j=0;j<4;j++){let a=j*TAU/4;cube(Math.cos(a)*r,0,Math.sin(a)*r,.10,.09,.10,'module')}}cube(0,-.05,0,.28,.32,.28,'core');orbit(1,1.2)}
else if(config.shape==='quote'){const n=Math.min(7,Math.max(3,selectedCount));for(let i=0;i<n;i++){let x=(i%3-1)*.72,y=(Math.floor(i/3)-.7)*.54;cube(x,y,0,.31,.22,.23,'module')}cube(0,.76,0,.96,.07,.42,'device')}
geometry.sort((a,b)=>a.z-b.z);for(const f of geometry){let base=design==='glass'?['#a9c6e86b','#d9edffb5','#7f9fbc8a','#243f5c85','#7eaccb99','#5a82baca']:['#597792','#bfd8e8','#6c8eab','#263e59','#46647f','#879eb3'];let p=f.p,a=p[0],c=p[2],g=ctx.createLinearGradient(a[0],a[1],c[0]+.001,c[1]+.001);g.addColorStop(0,base[f.i]);g.addColorStop(1,design==='glass'?'#2545617a':'#19334c');let fill=design==='blueprint'?'#1d518e27':f.kind==='screen'?'#244f7f':f.kind==='core'?'#518ec2':g;poly(p,fill,design==='blueprint'?'#a2d3ff':design==='glass'?'#e2f2ffb9':'#b7d1e88a',design==='blueprint'?1.5:.8)}
if(config.shape==='products'){node(0,-.05,0,.16);for(let i=0;i<7;i++){let a=i*TAU/7;node(Math.cos(a)*1.03,-.28,Math.sin(a)*1.03,.06)}}if(config.shape==='contact')node(0,-.07,0,.14);
if(config.shape==='services')for(let i=0;i<3;i++)labels((i-1)*.86,.9,0,['Web','Desktop','Private apps'][i]);if(config.shape==='portfolio')labels(0,.8,0,'Responsive project display');
if((!stopped&&!reduced.matches)||Math.abs(target-angle)>.005)request()
}
rotate.addEventListener('click',()=>{target+=Math.PI/3;request()});pause.addEventListener('click',()=>{stopped=!stopped;pause.textContent=stopped?'Play motion':'Pause motion';pause.setAttribute('aria-pressed',String(stopped));request()});
canvas.addEventListener('pointerdown',e=>{pointer=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(pointer!==null){target+=(e.clientX-pointer)*.012;pointer=e.clientX;request()}});canvas.addEventListener('pointerup',()=>pointer=null);canvas.addEventListener('pointercancel',()=>pointer=null);
new ResizeObserver(resize).observe(canvas);new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible)request()}).observe(canvas);document.addEventListener('visibilitychange',request);document.addEventListener('peis-design-change',request);reduced.addEventListener('change',()=>{stopped=reduced.matches;pause.textContent=stopped?'Play motion':'Pause motion';pause.setAttribute('aria-pressed',String(stopped));request()});
if(page==='quote'){const selected=document.getElementById('featureChoices');const packages=document.getElementById('packages');function sync(){selectedCount=3+(selected?.querySelectorAll('input[type=checkbox]:checked').length||0);const pkg=packages?.querySelector('input:checked');capText.textContent=pkg?pkg.getAttribute('aria-label')+' — '+(selectedCount-3)+' additional '+(selectedCount===4?'feature':'features'):'Visual project architecture — selected services update the model';request()}const form=document.querySelector('main');if(form){form.addEventListener('change',sync);new MutationObserver(sync).observe(packages,{childList:true,subtree:true});sync()}}
resize();
})();
