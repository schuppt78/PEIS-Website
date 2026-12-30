/* PEIS experimental real-time cinematic renderer.
 * All geometry, lighting and particles are procedural. No remote assets,
 * model API, animation framework or paid render service needed. */
(()=>{
'use strict';
const advanced=new Set(['reactor','portal','genesis','twin','fabric','orbital','monument']);
const mode=()=>document.documentElement.dataset.design||'reactor';
const page=document.body.dataset.page||'detail';
const combined=()=>document.documentElement.dataset.experience==='flagship';
const home=page==='home',source=document.querySelector(home?'#machine':'.sw-scene canvas');
if(!source)return;
const isAdvanced=()=>advanced.has(mode())||(combined()&&page==='portfolio'&&mode()==='glass');
const host=source.parentElement;
let revealedNav=null;
if(home){revealedNav=document.createElement('nav');revealedNav.className='advanced-navigation';revealedNav.setAttribute('aria-label','Explore PEIS capabilities');revealedNav.hidden=true;for(const [title,href] of [['Services','services.html'],['Products','products.html'],['Portfolio','portfolio.html'],['About','about.html'],['Contact','contact.html'],['Configure','project-quote.html']]){let link=document.createElement('a');link.href=href;link.textContent=title;revealedNav.append(link)}host.append(revealedNav)}

const canvas=document.createElement('canvas');canvas.className='peis-advanced-scene';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Procedural real-time cinematic visualization');canvas.hidden=true;
source.after(canvas);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
function fallbackNotice(){let el=document.querySelector('.sw-gpu-notice');if(!el){el=document.createElement('span');el.className='sw-gpu-notice';document.querySelector('.sw-preview')?.append(el)}if(el){el.textContent='Simplified graphics on this device.';el.hidden=!advanced.has(mode())}document.documentElement.dataset.gpu='fallback';}
if(!gl){canvas.remove();fallbackNotice();document.addEventListener('peis-design-change',fallbackNotice);return}
const VS=`attribute vec3 aPos;
attribute vec3 aNormal;
uniform vec3 uOffset,uScale,uRotate;
uniform vec2 uView;
uniform float uAspect,uZoom,uPoint,uMorph;
varying vec3 vN,vP;
vec3 rot(vec3 p,vec3 a){
float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy);
return vec3(p.x*cz-p.y*sz,p.x*sz+p.y*cz,p.z);}
void main(){
vec3 original=aPos;if(uMorph>=0.){original=mix(aPos,aNormal,uMorph);original.z+=sin(aNormal.x*5.+aNormal.y*3.)*sin(uMorph*3.14159)*.6;}vec3 p=rot(original*uScale,uRotate)+uOffset;
p=rot(p,vec3(uView.x,uView.y,0.));
vec3 n=rot(aNormal/max(abs(uScale),vec3(.0001)),uRotate);n=rot(n,vec3(uView.x,uView.y,0.));
vN=normalize(n);vP=p;
vec3 q=p-vec3(0.,0.,6.6);
float f=uZoom;
gl_Position=vec4(q.x*f/uAspect,q.y*f,(-1.004*q.z-.2004),-q.z);
gl_PointSize=uPoint*(6.6/max(1.,-q.z));
}`;
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uColor;
uniform float uMetal,uGlow,uAlpha,uKind;
varying vec3 vN,vP;
void main(){
if(uKind>1.5){vec2 uv=gl_PointCoord-.5;float d=length(uv);if(d>.5)discard;float halo=1.-smoothstep(.20,.50,d);gl_FragColor=vec4(uColor*(.9+uGlow),halo*uAlpha);return;}
if(uKind>.5){gl_FragColor=vec4(uColor*(1.+uGlow),uAlpha);return;}
vec3 N=normalize(vN);
vec3 V=normalize(vec3(0.,0.,6.6)-vP);
vec3 L=normalize(vec3(-3.8,4.4,4.0)),L2=normalize(vec3(3.5,-1.,1.5)),L3=normalize(vec3(1.,2.5,-4.));
float diff=max(dot(N,L),0.)+.28*max(dot(N,L2),0.)+.3*max(dot(N,L3),0.);
float fres=pow(1.-max(dot(N,V),0.),3.0);
vec3 R=reflect(-V,N);
float rim=pow(max(dot(R,normalize(vec3(-.6,.8,.6))),0.),11.);
float sharp=pow(max(dot(N,normalize(L+V)),0.),48.);
float soft=pow(max(dot(N,normalize(L2+V)),0.),10.);
float fill=max(dot(N,normalize(vec3(0.,-4.,2.))),0.);
vec3 env=vec3(.10,.15,.21)+vec3(.34,.40,.48)*fres+vec3(.84,.89,.96)*rim;
vec3 col=uColor*(.22+.84*diff+.10*fill)+.68*vec3(.95,.97,1.)*sharp+.19*vec3(.63,.78,.96)*soft;
col=mix(col,col*.62+env*.68,uMetal);
col+=vec3(.07,.13,.23)*fres+uColor*uGlow;
gl_FragColor=vec4(min(col,vec3(1.)),uAlpha);
}`;
function shader(type,src){let x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x}
let program;
try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))}catch(e){canvas.remove();fallbackNotice();document.addEventListener('peis-design-change',fallbackNotice);return}
gl.useProgram(program);const A={pos:gl.getAttribLocation(program,'aPos'),normal:gl.getAttribLocation(program,'aNormal')},U={};for(let n of ['Offset','Scale','Rotate','View','Aspect','Zoom','Point','Morph','Color','Metal','Glow','Alpha','Kind'])U[n]=gl.getUniformLocation(program,'u'+n);
const rgb=(r,g,b)=>[r,g,b],silver=rgb(.78,.81,.86),dark=rgb(.12,.19,.29),blue=rgb(.14,.38,.72),ice=rgb(.57,.79,1.),white=rgb(.85,.95,1.),navy=rgb(.072,.14,.24);
const TAU=Math.PI*2;
let resources=[];
function mesh(verts,primitive=gl.TRIANGLES){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);let m={b,n:verts.length/6,primitive};resources.push(m);return m}
function tri(out,a,b,c,na,nb,nc){out.push(...a,...na,...b,...nb,...c,...nc)}
function surface(fn,uN,vN){let out=[];for(let j=0;j<vN;j++)for(let i=0;i<uN;i++){let a=fn(i/uN,j/vN),b=fn((i+1)/uN,j/vN),c=fn((i+1)/uN,(j+1)/vN),d=fn(i/uN,(j+1)/vN);tri(out,a[0],b[0],c[0],a[1],b[1],c[1]);tri(out,a[0],c[0],d[0],a[1],c[1],d[1])}return mesh(out)}
const sphere=surface((u,v)=>{let p=v*Math.PI,t=u*TAU,n=[Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)];return[n,n]},48,28);
function torus(r0,r1,segments=52,span=TAU){return surface((u,v)=>{let a=u*span,b=v*TAU,c=Math.cos(a),s=Math.sin(a),n=[c*Math.cos(b),s*Math.cos(b),Math.sin(b)];return[[(r0+r1*Math.cos(b))*c,(r0+r1*Math.cos(b))*s,r1*Math.sin(b)],n]},segments,12)}
const ring=torus(1,.075,64),fineRing=torus(1,.016,64),thickRing=torus(1,.17,64),segment=torus(1,.115,12,TAU/12*.82),arc=torus(1,.035,44,TAU*.65);
const box=(()=>{let out=[],p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces=[[[0,3,2,1],[0,0,-1]],[[4,5,6,7],[0,0,1]],[[0,1,5,4],[0,-1,0]],[[3,7,6,2],[0,1,0]],[[0,4,7,3],[-1,0,0]],[[1,2,6,5],[1,0,0]]];for(let [f,n]of faces){tri(out,p[f[0]],p[f[1]],p[f[2]],n,n,n);tri(out,p[f[0]],p[f[2]],p[f[3]],n,n,n)}return mesh(out)})();
const bevelBox=(()=>{const out=[],coords=[-1,-.92,-.78,.78,.92,1],r=.12;for(let a=0;a<3;a++)for(const side of [-1,1]){const b=(a+1)%3,c=(a+2)%3;function vertex(u,v){let p=[0,0,0];p[a]=side;p[b]=u;p[c]=v;let q=p.map(x=>Math.max(-1+r,Math.min(1-r,x))),n=p.map((x,i)=>x-q[i]),len=Math.hypot(...n)||1;n=n.map(x=>x/len);return[q.map((x,i)=>x+n[i]*r),n]}for(let i=0;i<coords.length-1;i++)for(let j=0;j<coords.length-1;j++){let A=vertex(coords[i],coords[j]),B=vertex(coords[i+1],coords[j]),C=vertex(coords[i+1],coords[j+1]),D=vertex(coords[i],coords[j+1]);tri(out,A[0],B[0],C[0],A[1],B[1],C[1]);tri(out,A[0],C[0],D[0],A[1],C[1],D[1])}}return mesh(out)})();
const gem=(()=>{let out=[],a=[0,1,0],b=[0,-1,0],pts=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];function face(x,y,z){let u=y.map((q,i)=>q-x[i]),v=z.map((q,i)=>q-x[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...n);n=n.map(x=>x/d);tri(out,x,y,z,n,n,n)}for(let i=0;i<4;i++){face(a,pts[(i+1)%4],pts[i]);face(b,pts[i],pts[(i+1)%4])}return mesh(out)})();
const tube=surface((u,v)=>{let t=(u-.5)*4.8,a=v*TAU,yy=Math.sin(t*1.5)*.55,zz=Math.cos(t*1.2)*.48;return[[t,yy+Math.cos(a)*.06,zz+Math.sin(a)*.06],[0,Math.cos(a),Math.sin(a)]]},48,6);
const ribbon=surface((u,v)=>{let x=(u-.5)*4.8,w=(v-.5)*.48,y=Math.sin(x*1.35)*.62+w*Math.cos(x*1.3),z=Math.cos(x*1.17)*.43+w*Math.sin(x*1.3);return [[x,y,z],[0,-Math.sin(x*1.3),Math.cos(x*1.3)]]},56,6);
let seed=377;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const dust=(()=>{let a=[];for(let i=0;i<100;i++){let x=(rnd()-.5)*7,y=(rnd()-.5)*5,z=(rnd()-.5)*6;a.push(x,y,z,0,0,1)}return mesh(a,gl.POINTS)})();
const stars=(()=>{let a=[];for(let i=0;i<1600;i++){let r=.65+rnd()*1.4,t=rnd()*TAU,p=Math.acos(2*rnd()-1);a.push(Math.sin(p)*Math.cos(t)*r,Math.cos(p)*r,Math.sin(p)*Math.sin(t)*r,0,0,1)}return mesh(a,gl.POINTS)})();
const pageWords={home:'PEIS',services:'BUILD',products:'PEIS',portfolio:'DESIGN',about:'PURPOSE',contact:'CONNECT',quote:'SCOPE',detail:'PEIS'};
const textDots=(()=>{let c=document.createElement('canvas');c.width=500;c.height=160;let d=c.getContext('2d');d.fillStyle='white';let word=pageWords[page]||'PEIS',size=word.length>5?105:140;d.font='800 '+size+'px system-ui';d.textAlign='center';d.textBaseline='middle';d.fillText(word,250,80);let pix=d.getImageData(0,0,500,160).data,a=[];for(let y=0;y<160;y+=3)for(let x=0;x<500;x+=3)if(pix[(y*500+x)*4+3]>100){let theta=rnd()*TAU,phi=Math.acos(2*rnd()-1),r=.55+rnd()*1.55;a.push(Math.cos(theta)*Math.sin(phi)*r,Math.cos(phi)*r,Math.sin(theta)*Math.sin(phi)*r,(x-250)/100,(80-y)/100,(rnd()-.5)*.05)}return mesh(a,gl.POINTS)})();
const tiles=Array.from({length:49},(_,i)=>({x:(i%7-3)*.48,z:(Math.floor(i/7)-3)*.48,h:.18+rnd()*.75}));
const variants={home:0,services:1,products:2,portfolio:3,about:4,contact:5,quote:6,detail:2};const variant=variants[page]||0;
const views={glass:'Three-dimensional device and interface architecture',reactor:'Precision-engineered intelligence core',portal:'Spatial tunnel and optical reveal',genesis:'Identity formed from connected particles',twin:'Three-dimensional digital ecosystem',fabric:'Interwoven streams of information',orbital:'Connected systems in orbital space',monument:'Architectural intelligence monument'};
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
let quality=1,slow=0;let W=0,H=0,DPR=1,visible=true,raf=0,last=0,elapsed=0,manualRotation=0,rotationTarget=0,stopped=motion.matches,enabled=false,contextLost=false,pointer=null,progress=0;
function drawMesh(m,offset=[0,0,0],scale=[1,1,1],rotate=[0,0,0],color=silver,metal=.75,glow=0,alpha=1,kind=0,point=2,morph=-1){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.enableVertexAttribArray(A.pos);gl.vertexAttribPointer(A.pos,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(A.normal);gl.vertexAttribPointer(A.normal,3,gl.FLOAT,false,24,12);gl.uniform3fv(U.Offset,offset);gl.uniform3fv(U.Scale,scale);gl.uniform3fv(U.Rotate,rotate);gl.uniform3fv(U.Color,color);gl.uniform1f(U.Metal,metal);gl.uniform1f(U.Glow,glow);gl.uniform1f(U.Alpha,alpha);gl.uniform1f(U.Kind,kind);gl.uniform1f(U.Point,point*DPR);gl.uniform1f(U.Morph,morph);gl.depthMask(alpha>.98);gl.drawArrays(m.primitive,0,m.n);gl.depthMask(true)}
function radials(n,r,z,t,sc=.06,color=ice){for(let i=0;i<n;i++){let a=TAU*i/n+t;drawMesh(box,[Math.cos(a)*r,Math.sin(a)*r,z],[sc,sc*.42,sc*.5],[0,0,a],color,.7,.15)}}
function dotMesh(m,off,scale,rot,c,alpha,point){drawMesh(m,off,scale,rot,c,0,.3,alpha,2,point)}
function pauseNow(){return stopped||motion.matches}
function zoomFor(m){return m==='genesis'?2.65:m==='twin'?2.25:m==='fabric'?2.45:m==='monument'?2.55:m==='glass'?3.18:2.48}
function render(t){
raf=0;if(!enabled||!visible||contextLost||document.hidden)return;let raw=last?Math.max(.001,(t-last)/1000):.016;let dt=Math.min(.25,raw);last=t;if(raw>.028&&!pauseNow()){slow++;if(slow>6&&quality>.62){quality=Math.max(.62,quality*.86);slow=0;requestAnimationFrame(resize)}}else slow=Math.max(0,slow-1);
if(!pauseNow())elapsed+=raw;manualRotation+=(rotationTarget-manualRotation)*Math.min(1,dt*8);
let target=0;if(home){const section=document.querySelector('.opening'),scene=document.querySelector('.sticky-scene'),pressed=document.querySelector('#transform')?.getAttribute('aria-pressed')==='true';target=pressed?1:Math.max(0,Math.min(1,-section.getBoundingClientRect().top/Math.max(240,section.offsetHeight-scene.offsetHeight)))}else target=stopped?.10:.18;
progress+=(target-progress)*(1-Math.exp(-dt*8));let p=progress,a=elapsed*.30,rot=manualRotation,m=mode(),wide=W/H;
const cinematic=home&&combined()&&!motion.matches;const intro=cinematic&&elapsed<2.65&&target<.5;
if(intro)m='genesis';const assembly=cinematic?smooth((elapsed-2.35)/1.20):1;
if(home)document.documentElement.dataset.cinemaPhase=intro?'identity':p>.78?'navigation':assembly<1?'assembly':'reactor';
gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U.Aspect,wide);gl.uniform1f(U.Zoom,zoomFor(m)*Math.min(1,wide/1.10));
let viewX=.06,viewY=.07+rot;if(m==='glass'){viewX=.13;viewY=.24+rot+.12*Math.sin(a*.6)}if(m==='twin')viewX=.55;if(m==='fabric')viewX=.16;if(m==='monument')viewX=.18;gl.uniform2f(U.View,viewX,viewY);
dotMesh(dust,[0,0,-1],[1,1,1],[0,a*.035,0],ice,.10,1.1);
switch(m){
case 'reactor':{
let core= .56+.025*Math.sin(a*2);drawMesh(sphere,[0,0,0],[core,core,core],[0,a,0],blue,.9,.32);
drawMesh(sphere,[0,0,0],[.30,.30,.30],[0,a,0],white,.3,.6);
for(let i=0;i<3;i++){let s=(1.02+i*.24+Math.sin(p*Math.PI)*.16)*(.52+.48*assembly);let tilt=[.14+i*.62+variant*.06+(1-assembly)*1.4,a*(i%2?-.8:.8),i*.7+a*.12];drawMesh(thickRing,[0,0,0],[s,s,s],tilt,i===1?dark:silver,.95);drawMesh(fineRing,[0,0,.15],[s*1.02,s*1.02,s*1.02],tilt,ice,.1,.48);drawMesh(fineRing,[0,0,-.15],[s*.88,s*.88,s*.88],tilt,blue,.2,.5)}
for(let i=0;i<12;i++){let k=i*TAU/12+a*.32,sc=(1.60+p*.36)*(.63+.37*assembly);drawMesh(segment,[0,0,(i%2?1:-1)*p*.45],[sc,sc,sc],[.15,.03,k],i%3===0?dark:silver,.96)}
radials(12,(1.69+p*.3)*(.63+.37*assembly),.15,a*.32,.045,ice);
drawMesh(fineRing,[0,-1.30,0],[1.85,1.85,1.85],[Math.PI/2,0,0],blue,.3,.35,.7);break
}
case 'portal':{
for(let i=6;i>=0;i--){let z=-3.8+i*.64+p*.4;let radius=1.15+i*.07+Math.sin(a*2-i*.6+variant*.3)*.035;drawMesh(i%3===0?thickRing:ring,[0,0,z],[radius,radius,radius],[0,0,a*.15+i*.15],i%3===0?silver:dark,.92);drawMesh(fineRing,[0,0,z+.065],[radius*.94,radius*.94,radius*.94],[0,0,0],ice,0,.6,.82)}
for(let i=0;i<3;i++){let a1=i*TAU/3+a*.2;drawMesh(arc,[0,0,.56],[1.66,1.66,1.66],[.03,.03,a1],blue,.64,.18,.6)}
let r=.22+.11*Math.sin(a*1.4);drawMesh(sphere,[0,0,-1.6+p*1.4],[r,r,r],[0,a,0],white,.12,.95);dotMesh(stars,[0,0,-.8],[.88,.88,1.3],[0,0,a*.3],ice,.38,2.0);break
}
case 'genesis':{
let blend=home?Math.max(p,(Math.cos(elapsed*.68)+1)*.5):((Math.cos(elapsed*.6)+1)*.5);
let collapse=intro?smooth((elapsed-1.35)/1.25):0;
let ease=intro?smooth(elapsed/.95):motion.matches?1:blend*blend*(3-2*blend);
let size=1-.76*collapse;dotMesh(stars,[0,0,-.12],[size,size,size],[a*.4,a*.56,a*.17],ice,.16*(1-ease)+.035,2.0);
drawMesh(textDots,[0,0,.12],[.94*size,.94*size,size],[.02*Math.sin(a),.10*Math.sin(a*.4),0],white,0,.45,1-.68*collapse,2,3.0,ease*(1-collapse));
if(intro&&collapse>.02){let r=.56*collapse;drawMesh(sphere,[0,0,0],[r,r,r],[0,a,0],blue,.9,.32,Math.min(1,collapse*1.5));}
drawMesh(fineRing,[0,0,-.35],[1.75,1.75,1.75],[.12,a*.25,0],blue,.1,.6,.42);drawMesh(fineRing,[0,0,-.19],[1.87,1.87,1.87],[.12,a*.25,0],silver,.5,.2,.34);break
}
case 'glass':{
drawMesh(bevelBox,[0,-.87,0],[1.72,.055,.66],[0,0,0],silver,.94);
drawMesh(bevelBox,[-.26,.08,-.10],[1.30,.79,.075],[0,0,0],silver,.95);
drawMesh(bevelBox,[-.26,.08,.00],[1.22,.71,.025],[0,0,0],navy,.45);
drawMesh(box,[-.26,.68,.035],[1.12,.045,.015],[0,0,0],ice,.5,.18);
drawMesh(box,[-.67,.21,.045],[.71,.30,.022],[0,0,0],blue,.68,.09);
for(let i=0;i<3;i++){drawMesh(box,[.50,.34-i*.23,.055],[.29,.07,.018],[0,0,0],i===0?ice:silver,.66,.10)}
for(let i=0;i<3;i++){drawMesh(box,[-.98+i*.65,-.39,.06],[.27,.12,.018],[0,0,0],dark,.65,.18)}
drawMesh(bevelBox,[1.23,-.11,.40],[.36,.72,.08],[0,-.14,0],silver,.96);
drawMesh(box,[1.23,-.11,.50],[.31,.64,.028],[0,-.14,0],navy,.42);
drawMesh(box,[0,-.803,.21],[1.12,.018,.23],[0,0,0],dark,.35);drawMesh(bevelBox,[0,-.80,.48],[.34,.014,.12],[0,0,0],silver,.78);
for(let i=0;i<4;i++)drawMesh(box,[1.23,.32-i*.24,.54],[.24,.065,.015],[0,-.14,0],i===0?ice:blue,.5,.13);
drawMesh(fineRing,[0,-.93,0],[1.95,1.95,1.95],[Math.PI/2,0,0],ice,.25,.3,.58);break
}
case 'twin':{
drawMesh(bevelBox,[0,-.85,0],[1.78,.07,1.78],[0,0,0],dark,.72);
for(let i=0;i<tiles.length;i++){let b=tiles[i],h=(b.h+(i===24?.65:0))*(.80+variant*.035+p*.18),sy=h*.5,offset=[b.x,-.78+sy,b.z];drawMesh(box,offset,[.16,sy,.16],[0,0,0],i===24?silver:i%4===0?blue:dark,.74,i===24?.12:0);if(i%3===0)drawMesh(box,[b.x,-.77+h+.028,b.z],[.145,.018,.145],[0,0,0],ice,.2,.38);if(i%8===0)drawMesh(box,[b.x,-.77+h+.07,b.z],[.027,.035,.027],[0,0,0],white,.1,.65)}
for(let i=0;i<7;i++){drawMesh(box,[(i-3)*.48,-.75,0],[.012,.01,1.62],[0,0,0],blue,.05,.3,.7);drawMesh(box,[0,-.747,(i-3)*.48],[1.62,.009,.012],[0,0,0],blue,.05,.3,.7)}
for(let i=0;i<5;i++){let x=((elapsed*.55+i*1.7)%3.0)-1.5;drawMesh(sphere,[x,-.72,(i-2)*.48],[.035,.035,.035],[0,0,0],white,0,.8)}
drawMesh(fineRing,[0,-.77,0],[2.14,2.14,2.14],[Math.PI/2,0,0],ice,.3,.3,.6);break
}
case 'fabric':{
for(let i=0;i<5;i++){let shift=(i-2)*.30,angle=a*.23+i*.48+p*.65+variant*.08;drawMesh(ribbon,[0,shift,0],[.90,.95,.95],[.32*Math.sin(a*.4+i*.6),angle,0],i%2===0?silver:blue,.86,.10,i===2?.88:.64);drawMesh(tube,[0,shift+.05,0],[.9,.95,.95],[.32*Math.sin(a*.4+i*.6),angle,0],ice,.15,.46,.95)}
drawMesh(sphere,[0,0,0],[.30,.30,.30],[0,0,0],blue,.7,.38);dotMesh(stars,[0,0,-.10],[.91,.65,.9],[0,a*.08,0],ice,.24,1.3);break
}
case 'orbital':{
drawMesh(sphere,[0,0,0],[.56,.56,.56],[0,a,0],blue,.93,.22);drawMesh(fineRing,[0,0,0],[.73,.73,.73],[.4,a*.16,0],ice,.2,.6);
let n=page==='products'?7:page==='services'?3:page==='portfolio'?3:page==='quote'?Math.min(8,3+(document.querySelectorAll('#featureChoices input[type=checkbox]:checked').length||0)):5+variant%3;
for(let i=0;i<n;i++){let k=i*TAU/n+a*.56,rr=1.18+(i%2)*.37+p*.2,xx=Math.cos(k)*rr,yy=Math.sin(k)*rr*.64,zz=Math.sin(k)*.81;drawMesh(fineRing,[0,0,0],[rr,rr,rr],[i*.63,0,k*.12],i%2?blue:ice,.3,.25,.46);drawMesh(sphere,[xx,yy,zz],[.14,.14,.14],[a,k,0],i%2?silver:ice,.65,.28);drawMesh(ring,[xx,yy,zz],[.22,.22,.22],[i*.6,a,0],dark,.8,.02);drawMesh(sphere,[xx,yy+.17,zz],[.04,.04,.04],[0,0,0],white,.1,.8)}
dotMesh(stars,[0,0,-.1],[1.1,.95,1.1],[0,a*.2,0],ice,.20,1.7);break
}
case 'monument':{
let expansion=.47+p*.52;
drawMesh(box,[0,-1.24,0],[1.03,.09,.48],[0,a*.2,0],dark,.93);
drawMesh(box,[0,-1.13,0],[.96,.025,.43],[0,a*.2,0],ice,.3,.45);
drawMesh(gem,[0,.12,0],[.44,1.33,.44],[0,a*.34,0],blue,.87,.25);
for(let i=0;i<4;i++){let k=i*TAU/4+a*.2,rr=expansion+.06*i,hh=.75+.12*(i%2);drawMesh(box,[Math.cos(k)*rr,-.15,Math.sin(k)*rr],[.11,hh,.36],[.05,Math.PI/2+k,(i%2?.12:-.12)],i%2?silver:dark,.96);drawMesh(box,[Math.cos(k)*rr,-.15,Math.sin(k)*rr],[.122,hh*.85,.025],[.05,Math.PI/2+k,(i%2?.12:-.12)],ice,.75,.12)}
drawMesh(gem,[0,1.41+p*.08,0],[.18,.20,.18],[a*.12,a*.38,0],white,.9,.20);
drawMesh(fineRing,[0,-1.23,0],[1.35,1.35,1.35],[Math.PI/2,0,0],ice,.15,.4,.75);drawMesh(arc,[0,-.25,0],[1.65,1.65,1.65],[.25,a*.17,a*.25],blue,.6,.2,.8);break
}
}
if(home){let show=p>.73;revealedNav.hidden=!show;revealedNav.classList.toggle('visible',show);canvas.classList.toggle('nav-reveal',show);const phase=document.querySelector('#phase');if(phase)phase.textContent=p>.65?'CONNECTED CAPABILITIES':views[m].toUpperCase();const track=document.querySelector('#phase-progress');if(track)track.style.width=(10+90*p)+'%'}
if(!pauseNow()||Math.abs(target-progress)>.006||Math.abs(rotationTarget-manualRotation)>.006)request()
}
function request(){if(enabled&&visible&&!document.hidden&&!contextLost&&!raf)raf=requestAnimationFrame(render)}
function resize(){let r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);DPR=Math.min(2,Math.max(1.5,devicePixelRatio||1),Math.sqrt(1150000/(W*H)))*quality;const bw=Math.max(1,Math.round(W*DPR)),bh=Math.max(1,Math.round(H*DPR));if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}request()}
function toggle(){let on=isAdvanced()&&!contextLost;enabled=on;canvas.hidden=!on;if(revealedNav&&!on){revealedNav.hidden=true;revealedNav.classList.remove('visible')}source.hidden=on;source.classList.toggle('sw-legacy-hidden',on);
document.documentElement.dataset.gpu=on?'webgl':'legacy';if(contextLost)fallbackNotice();if(on){canvas.setAttribute('aria-label',views[mode()]+'. Real-time three-dimensional illustration.');requestAnimationFrame(resize)}else if(raf){cancelAnimationFrame(raf);raf=0}}
new ResizeObserver(()=>{if(enabled)resize()}).observe(canvas);new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible){last=0;request()}}).observe(canvas);
document.addEventListener('peis-design-change',()=>{elapsed=0;progress=0;quality=mode()==='portal'?.83:1;toggle()});document.addEventListener('visibilitychange',()=>{last=0;request()});window.addEventListener('scroll',request,{passive:true});
if(home){document.querySelector('#transform')?.addEventListener('click',()=>{if(combined())elapsed=Math.max(elapsed,3.6);request()});
document.querySelector('#cinema-replay')?.addEventListener('click',()=>{if(document.querySelector('#transform')?.getAttribute('aria-pressed')==='true')document.querySelector('#transform').click();elapsed=0;progress=0;last=0;window.scrollTo({top:0,behavior:'instant'});request()})}else{let controls=host.querySelectorAll('.sw-controls button');controls[0]?.addEventListener('click',()=>{rotationTarget+=Math.PI/3;request()});controls[1]?.addEventListener('click',()=>{stopped=controls[1].getAttribute('aria-pressed')==='true';request()})}
motion.addEventListener('change',()=>{stopped=motion.matches;request()});
canvas.addEventListener('pointerdown',e=>{pointer=e.clientX;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(pointer!==null){rotationTarget+=(e.clientX-pointer)*.008;pointer=e.clientX;request()}});canvas.addEventListener('pointerup',()=>pointer=null);canvas.addEventListener('pointercancel',()=>pointer=null);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;toggle()});
canvas.addEventListener('webglcontextrestored',()=>{fallbackNotice()});
if(home&&new URLSearchParams(location.search).get('diagnostics')==='1'){
const report=document.createElement('output');report.className='sw-diagnostics';report.setAttribute('aria-label','Device rendering check');host.append(report);
let start=performance.now(),lastTick=0,intervals=[];function sample(now){if(document.hidden){lastTick=0;requestAnimationFrame(sample);return}if(lastTick&&now-lastTick<500)intervals.push(now-lastTick);lastTick=now;
if(now-start>=5000){let sorted=intervals.slice().sort((a,b)=>a-b),n=sorted.length;report.textContent='Device check | '+canvas.width+'×'+canvas.height+' | '+(n?'Median '+sorted[Math.floor(n*.5)].toFixed(1)+' ms · 95% '+sorted[Math.floor(n*.95)].toFixed(1)+' ms':'insufficient active frames')+' | '+(document.documentElement.dataset.cinemaPhase||'starting');intervals=[];start=now}requestAnimationFrame(sample)}report.textContent='Device check: measuring active rendering…';requestAnimationFrame(sample)}
toggle();
})();
