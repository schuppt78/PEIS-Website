/* PEIS Advanced Motion Toolkit — dependency-free browser motion primitives. */
(()=>{'use strict';
const root=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');let userPause=false;
try{userPause=localStorage.getItem('peis-motion-pause')==='true'}catch{}
const reduced=()=>media.matches||userPause;
const active=new WeakMap();
function animate(el,frames,opts={}){
 if(!el||reduced()||!el.animate)return null;
 const prev=active.get(el);if(prev)prev.cancel();
 const a=el.animate(frames,{duration:260,easing:'cubic-bezier(.2,.8,.2,1)',fill:'none',...opts});active.set(el,a);
 a.finished.catch(()=>{});return a;
}
function slideIndicator(container,selector){
 if(!container)return;const marker=document.createElement('span');marker.className='pm-indicator';marker.setAttribute('aria-hidden','true');container.prepend(marker);container.classList.add('pm-track');
 let selected=null;
 function move(target,immediate=false){if(!target||!target.offsetWidth||!container.offsetWidth)return;const p=container.getBoundingClientRect(),r=target.getBoundingClientRect();if(immediate)marker.classList.add('pm-no-transition');marker.style.transform='translate3d('+Math.round(r.left-p.left+container.scrollLeft)+'px,'+Math.round(r.top-p.top+container.scrollTop)+'px,0)';marker.style.width=r.width+'px';marker.style.height=r.height+'px';marker.style.opacity='1';if(immediate)requestAnimationFrame(()=>marker.classList.remove('pm-no-transition'))}
 function refresh(){selected=container.querySelector(selector);move(selected,true)}
 container.addEventListener('pointerover',e=>{const t=e.target.closest('a,button');if(t&&container.contains(t))move(t)});
 container.addEventListener('pointerleave',()=>{if(selected)move(selected);else marker.style.opacity='0'});
 container.addEventListener('focusin',e=>{if(e.target.matches('a,button'))move(e.target)});
 container.addEventListener('focusout',()=>move(selected));
 const resize=new ResizeObserver(refresh);resize.observe(container);new MutationObserver(refresh).observe(container,{subtree:true,attributes:true,attributeFilter:['aria-current','aria-selected','aria-pressed']});refresh();return {refresh,move};
}
function reveal(el){if(!el||reduced())return;animate(el,[{transform:'translateY(12px)',opacity:.72},{transform:'translateY(0)',opacity:1}],{duration:360})}
function stagger(items){items.forEach((item,i)=>animate(item,[{transform:'translateY(9px)',opacity:.65},{transform:'translateY(0)',opacity:1}],{duration:300,delay:Math.min(i,7)*32}))}
function sharedMove(el,from){if(!el||!from||reduced())return;const to=el.getBoundingClientRect();if(!to.width||!to.height)return;const tr='translate3d('+(from.left-to.left)+'px,'+(from.top-to.top)+'px,0) scale('+Math.max(.18,from.width/to.width)+','+Math.max(.18,from.height/to.height)+')';el.style.transformOrigin='top left';animate(el,[{transform:tr,opacity:.8},{transform:'none',opacity:1}],{duration:420})}
let transitionOptIn=null;
function apply(){
 // Native cross-document transitions belong to the top-level site, not a nested client embed.
 if(window.top===window.self&&!reduced()){if(!transitionOptIn){transitionOptIn=document.createElement('style');transitionOptIn.textContent='@view-transition { navigation: auto; }';document.head.append(transitionOptIn)}}
 else if(transitionOptIn){transitionOptIn.remove();transitionOptIn=null}
 root.dataset.pmMotion=reduced()?'off':'on';document.querySelectorAll('[data-pm-pause]').forEach(b=>{b.setAttribute('aria-pressed',String(reduced()));b.textContent=reduced()?'Motion off':'Motion on';b.title=media.matches?'System reduced-motion preference is active':'Toggle interface motion'});if(reduced())document.getAnimations?.().forEach(a=>a.cancel())}
function toggle(){userPause=!userPause;try{localStorage.setItem('peis-motion-pause',String(userPause))}catch{}apply()}
media.addEventListener('change',apply);document.addEventListener('click',e=>{if(e.target.closest('[data-pm-pause]'))toggle()});
window.PEISMotion={animate,slideIndicator,reveal,stagger,sharedMove,reduced,apply};
function init(){
 document.querySelectorAll('.top nav,.corp-nav').forEach(n=>{if(!n.querySelector('[aria-current]')){const home=n.querySelector('a[href="#home"],a[href="index.html"]');if(home&&document.body.dataset.page==='home')home.setAttribute('aria-current','page')}slideIndicator(n,'[aria-current="page"]')});
 if('IntersectionObserver'in window){const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){reveal(e.target);obs.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.corp-service-card,.corp-detail-card,.corp-product,.section-head,.pm-dashboard-host').forEach(e=>obs.observe(e))}
 apply();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
