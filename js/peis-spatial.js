/* PEIS Spatial: self-contained procedural 3D scene. No external APIs or assets. */
(function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const P={ink:'#e8f2f8',steel:'#8baabe',teal:'#78ddd0',line:'#46657d',dark:'#12273a'};
function valid(s){return s&&Array.isArray(s.nodes)&&s.nodes.length>=3&&s.nodes.length<=8&&Array.isArray(s.edges)&&s.nodes.every(n=>typeof n.id==='string'&&/^[a-z][a-z0-9-]*$/.test(n.id)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.x>=10&&n.x<=90&&n.y>=10&&n.y<=90&&typeof n.label==='string')&&new Set(s.nodes.map(n=>n.id)).size===s.nodes.length&&s.edges.every(e=>Array.isArray(e)&&e.length===2&&e[0]!==e[1]&&e.every(id=>s.nodes.some(n=>n.id===id)));}
function scene(s){
 if(!valid(s))return null;
 // Layout derived from the supplied workflow. All geometry is in world-space coordinates.
 const nodes=s.nodes.map(n=>({id:n.id,label:n.label,x:(n.x-50)*.058,y:(n.y-50)*.058,hub:n.id==='hub'}));
 return {nodes,edges:s.edges,extent:Math.max(2.6,...nodes.map(n=>Math.max(Math.abs(n.x),Math.abs(n.y))+.65))};
}
function camera(w,h,angle,pitch,extent){
 const scale=Math.min(w/(extent*3.08),h/(extent*1.64+1.68));
 const c=Math.cos(angle),s=Math.sin(angle),cp=Math.cos(pitch),sp=Math.sin(pitch);
 return {scale,project:(x,y,z=0)=>{
  const X=x*c-y*s,Y=x*s+y*c;
  const depth=Y*cp+z*sp;const f=9/(9-depth*.19);
  return {x:w*.5+X*scale*f,y:h*.56+(Y*sp-z*cp)*scale*f,d:depth};
 }};
}
function draw(ctx,g,w,h,angle,pitch,selected,phase,moving){
 const {project:p,scale}=camera(w,h,angle,pitch,g.extent);
 ctx.clearRect(0,0,w,h);
 const grad=ctx.createRadialGradient(w*.48,h*.40,0,w*.52,h*.45,w*.72);
 grad.addColorStop(0,'#233e55');grad.addColorStop(.62,'#142c42');grad.addColorStop(1,'#0d2033');
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const poly=(pts,fill,stroke,width=1)=>{
  ctx.beginPath();pts.forEach((v,i)=>{const q=p(...v);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 };
 const line=(pts,color,width=1)=>{ctx.beginPath();pts.forEach((v,i)=>{const q=p(...v);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
 const rect=(x,y,z,a,b)=>[[x-a,y-b,z],[x+a,y-b,z],[x+a,y+b,z],[x-a,y+b,z]];
 const e=g.extent+.12;
 // Architectural platform, beveled edge, etched circuit grid.
 poly(rect(0,0,-.27,e,e),'#0b1929','#29445b');
 const tboard=rect(0,0,0,e,e),bboard=rect(0,0,-.27,e,e);
 const sides=[[0,1],[1,2],[2,3],[3,0]].map(([i,j],k)=>({v:[bboard[i],bboard[j],tboard[j],tboard[i]],d:(p(...bboard[i]).d+p(...bboard[j]).d)/2,k})).sort((a,b)=>a.d-b.d);
 for(const f of sides)poly(f.v,f.k%2?'#192f44':'#142539','#36516a');
 poly(rect(0,0,0,e,e),'#162d42','#52728b',1.2);
 poly(rect(0,0,.01,e-.13,e-.13),null,'#3e5c73',.7);
 for(let j=-Math.floor(e*4);j<=Math.floor(e*4);j++){
 const t=j/4;line([[-e+.15,t,.017],[e-.15,t,.017]],j%4===0?'#345269':'#243e54',.65);
 line([[t,-e+.15,.017],[t,e-.15,.017]],j%4===0?'#345269':'#243e54',.65);
 }
 // Embedded paths and routed signals; depth-aware 3D camera.
 const lookup=Object.fromEntries(g.nodes.map(n=>[n.id,n]));
 g.edges.forEach(([a,b],i)=>{
  const A=lookup[a],B=lookup[b],active=a===selected||b===selected;
  const pts=[[A.x,A.y,.045],[A.x,B.y,.045],[B.x,B.y,.045]];
  line(pts,active?'#69c8c0':'#4a7188',active?2:1);
  if(active&&moving){
   const l1=Math.abs(B.y-A.y),l2=Math.abs(B.x-A.x),d=((phase/2400+i*.17)%1)*(l1+l2);
   const Q=d<l1?{x:A.x,y:mix(A.y,B.y,l1?d/l1:0)}:{x:mix(A.x,B.x,l2?(d-l1)/l2:0),y:B.y};
   const q=p(Q.x,Q.y,.065);ctx.fillStyle='#bff7ec';ctx.shadowColor='#73e5d0';ctx.shadowBlur=9;ctx.beginPath();ctx.arc(q.x,q.y,2.8,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  }
 });
 // Depth-sorted modules: genuine extruded geometry, separate illuminated strata.
 const nodes=[...g.nodes].sort((a,b)=>p(a.x,a.y).d-p(b.x,b.y).d);
 function box(x,y,z,a,b,h,active,hub){
  const top=rect(x,y,z+h,a,b),bot=rect(x,y,z,a,b);
  const faces=[[0,1],[1,2],[2,3],[3,0]].map(([i,j],k)=>({v:[bot[i],bot[j],top[j],top[i]],d:(p(...bot[i]).d+p(...bot[j]).d)/2,k})).sort((a,b)=>a.d-b.d);
  for(const f of faces)poly(f.v,active?['#376e76','#24515e','#1d4758','#2a6471'][f.k]:['#344d62','#23384d','#263e54','#29445c'][f.k],active?'#8edacf':'#637e92',.7);
  poly(top,hub?(active?'#a5e8d9':'#aac2cb'):(active?'#629d9e':'#7692a6'),active?'#b6f5e7':'#a0b7c5',1);
 }
 const anchors=[];
 for(const n of nodes){
  const active=n.id===selected,hub=n.hub, a=hub?.65:.43,b=hub?.65:.43;
  poly(rect(n.x+.035,n.y+.035,.025,a+.11,b+.11),'#0a1c2d99',null);
  box(n.x,n.y,.03,a+.09,b+.09,.10,active,hub);
  const rise=active?(moving?.16+.035*Math.sin(phase/480):.16):0;
  const layers=hub?3:2;
  for(let i=0;i<layers;i++)box(n.x,n.y,.16+i*.16+rise,a-i*.034,b-i*.034,.12,active,hub);
  const z=.16+(layers-1)*.16+.12+rise+.016;
  // Metallic top surface with etched icon-like functional mark.
  const r=hub?.34:.23;
  poly(rect(n.x,n.y,z,r,r),active?'#183b4f':'#293f53',active?'#d1f7e8':'#c1d1d9',1);
  if(hub){
   poly(rect(n.x,n.y,z+.005,.24,.24),'#79b2bc','#def0ee',1);
   poly(rect(n.x,n.y,z+.011,.14,.14),'#b4d9d6','#f3fffa',.8);
   for(const k of [-.23,-.115,0,.115,.23]){
    line([[n.x-r-.12,n.y+k,z],[n.x-r,n.y+k,z]],'#d7ece8',1.6);
    line([[n.x+r,n.y+k,z],[n.x+r+.12,n.y+k,z]],'#d7ece8',1.6);
    line([[n.x+k,n.y-r-.12,z],[n.x+k,n.y-r,z]],'#d7ece8',1.6);
    line([[n.x+k,n.y+r,z],[n.x+k,n.y+r+.12,z]],'#d7ece8',1.6);
   }
  }else{
   const type=g.nodes.indexOf(n)%3;
   if(type===1){for(let j=0;j<3;j++)box(n.x-.13+j*.13,n.y,z+.01,.045,.11,.04+j*.055,active,false);}
   else if(type===2){poly(rect(n.x,n.y,z+.01,.14,.14),null,active?'#d4f8ed':'#d1e1e6',1.4);line([[n.x-.11,n.y,z+.02],[n.x-.025,n.y+.08,z+.02],[n.x+.15,n.y-.10,z+.02]],active?'#d4f8ed':'#d1e1e6',1.5);}
   else for(const k of [-.11,0,.11])line([[n.x-r+.06,n.y+k,z],[n.x+r-.06,n.y+k,z]],active?'#baf8e8':'#cad9e1',1.5);
  }
  if(active){
   poly(rect(n.x,n.y,.035,a+.17,b+.17),null,'#78ddd0',1.8);
   const q=p(n.x,n.y,z+.09);ctx.fillStyle='#dbfff1';ctx.beginPath();ctx.arc(q.x,q.y,2.5,0,Math.PI*2);ctx.fill();
  }
  anchors.push({id:n.id,x:p(n.x,n.y,z+.20).x,y:p(n.x,n.y,z+.20).y,depth:p(n.x,n.y,z).d});
 }
 // Screen-space label leaders remain readable at any viewpoint. A single selected label avoids collisions.
 const a=anchors.find(a=>a.id===selected);
 if(a){
 const label=g.nodes.find(n=>n.id===selected).label;
 ctx.font='600 13px system-ui, sans-serif';const tw=ctx.measureText(label).width+24;
 const lx=clamp(a.x-tw/2,7,w-tw-7),ly=clamp(a.y-42,8,h-33);
 ctx.strokeStyle='#9fe0d9';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(lx+tw/2,ly+27);ctx.stroke();
 ctx.fillStyle='#e4f0f1';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(lx,ly,tw,27,5);else ctx.rect(lx,ly,tw,27);ctx.fill();
 ctx.fillStyle='#142b3c';ctx.textBaseline='middle';ctx.fillText(label,lx+12,ly+13.5);
 }
 return anchors;
}
function mount(root,env=window){
 const doc=root.ownerDocument||env.document,canvas=root.querySelector('canvas'),view=root.querySelector('.spatial-view'),tour=root.querySelector('.spatial-tour'),turn=root.querySelector('.spatial-turn'),buttons=[...root.querySelectorAll('[data-stage]')],details=[...root.querySelectorAll('[data-detail]')];
 let spec;try{spec=JSON.parse(root.dataset.scene);}catch{return null;}
 const g=scene(spec);if(!g||!canvas||!view||!tour||!turn||buttons.length<3||details.length!==buttons.length)return null;
 let ctx;try{ctx=canvas.getContext('2d');}catch{return null;}if(!ctx)return null;
 const mq=env.matchMedia?env.matchMedia('(prefers-reduced-motion: reduce)'):{matches:true};
 let w=0,h=0,angle=-.55,target=-.55,pitch=.57,phase=0,elapsed=0,active=0,auto=!mq.matches,visible=!env.IntersectionObserver,frame=null,last=null,disposed=false,anchors=[],drag=null;
 const raf=env.requestAnimationFrame?.bind(env),caf=env.cancelAnimationFrame?.bind(env);if(!raf||!caf)auto=false;
 function state(){return {active,auto,angle,target,phase,visible,running:frame!==null,w,h,reduced:mq.matches,disposed};}
 function paint(){if(w&&h)anchors=draw(ctx,g,w,h,angle,pitch,buttons[active].dataset.stage,phase,auto&&!mq.matches);}
 function select(i,manual){if(i<0||i>=buttons.length)return;active=i;elapsed=0;
  if(manual)auto=false;
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  details.forEach((d,k)=>d.hidden=k!==i);
  tour.textContent=auto?'Pause tour':'Play tour';tour.setAttribute('aria-pressed',String(auto));
  paint();schedule();
 }
 function canRun(){return !!raf&&!!caf&&!disposed&&w>0&&h>0&&visible&&doc.visibilityState!=='hidden'&&!mq.matches&&(auto||Math.abs(target-angle)>.003);}
 function tick(t){frame=null;if(!canRun()){last=null;return;}const dt=last===null?0:Math.min(80,t-last);last=t;
  if(auto){phase+=dt;elapsed+=dt;if(elapsed>=6500){select((active+1)%buttons.length,false);}}
  angle=mix(angle,target,Math.min(1,dt/170));if(Math.abs(target-angle)<.003)angle=target;
  paint();schedule();
 }
 function schedule(){if(canRun()){if(frame===null)frame=raf(tick);}else{if(frame!==null)caf(frame);frame=null;last=null;}}
 function resize(){const r=view.getBoundingClientRect();w=Math.round(r.width);h=Math.round(r.height);if(w<=0||h<=0){w=h=0;schedule();return;}const dpr=Math.min(2,Math.max(1,env.devicePixelRatio||1),Math.sqrt(1800000/(w*h)));
  canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);paint();schedule();}
 function go(){if(mq.matches||!raf||!caf)return;auto=!auto;elapsed=0;tour.textContent=auto?'Pause tour':'Play tour';tour.setAttribute('aria-pressed',String(auto));paint();schedule();}
 function rotate(){target+=Math.PI/2;if(mq.matches||!raf||!caf){angle=target;paint();}schedule();}
 function down(e){if(e.button!==0&&e.pointerType==='mouse')return;drag={x:e.clientX,y:e.clientY,angle:target,moved:false};canvas.setPointerCapture?.(e.pointerId);}
 function move(e){if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>7)drag.moved=true;if(drag.moved){target=drag.angle+dx*.011;if(mq.matches||!raf||!caf){angle=target;paint();}schedule();}}
 function up(e){if(!drag)return;const d=drag;drag=null;if(d.moved||e.type==='pointercancel')return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=anchors.filter(a=>a.id!=='hub').sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(hit&&Math.hypot(hit.x-x,hit.y-y)<Math.max(24,w*.065)){const i=buttons.findIndex(b=>b.dataset.stage===hit.id);select(i,true);}}
 function reduced(){if(mq.matches){auto=false;angle=target;}tour.disabled=mq.matches||!raf||!caf;select(active,false);schedule();}
 const handlers=buttons.map((b,i)=>{const fn=()=>select(i,true);b.addEventListener('click',fn);return fn;});
 tour.addEventListener('click',go);turn.addEventListener('click',rotate);
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 doc.addEventListener('visibilitychange',schedule);mq.addEventListener?.('change',reduced);
 const ro=env.ResizeObserver?new env.ResizeObserver(resize):null;if(ro)ro.observe(view);else env.addEventListener('resize',resize);
 const io=env.IntersectionObserver?new env.IntersectionObserver(es=>{for(const e of es)if(e.target===view){visible=e.isIntersecting;if(visible)paint();schedule();}},{threshold:.05}):null;io?.observe(view);
 function destroy(){if(disposed)return;disposed=true;schedule();ro?.disconnect();io?.disconnect();if(!ro)env.removeEventListener('resize',resize);doc.removeEventListener('visibilitychange',schedule);mq.removeEventListener?.('change',reduced);buttons.forEach((b,i)=>b.removeEventListener('click',handlers[i]));tour.removeEventListener('click',go);turn.removeEventListener('click',rotate);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);env.removeEventListener('pagehide',hide);env.removeEventListener('pageshow',show);}
 function hide(e){if(e.persisted){visible=false;schedule();}else destroy();}
 function show(e){if(e.persisted){visible=!io;if(io){io.unobserve(view);io.observe(view);}resize();}}
 env.addEventListener('pagehide',hide);env.addEventListener('pageshow',show);
 root.classList.add('spatial-ready');tour.disabled=mq.matches||!raf||!caf;select(0,false);resize();
 return {state,select,resize,destroy};
}
if(typeof module==='object'&&module.exports)module.exports={valid,scene,camera,draw,mount};
else {const init=()=>{const scope=document.getElementById('peis-spatial-preview')||document;scope.querySelectorAll('[data-scene]').forEach(root=>mount(root));};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();}
})();
