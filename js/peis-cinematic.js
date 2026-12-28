(function () {
  "use strict";
  const dialog=document.querySelector('.cinema-dialog'), video=document.querySelector('.cinema-video');
  const play=document.querySelector('.cinema-play'), skip=document.querySelector('.cinema-skip'), replay=document.querySelector('.cinema-replay'), status=document.querySelector('.cinema-status');
  if(!dialog||!video||!play||!skip||!replay||typeof dialog.showModal!=='function')return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact=window.matchMedia('(max-width: 850px)');
  const connection=navigator.connection;
  const key='peis.cinematic.studio.v2';
  let seen=false, closing=false, timer=0, fade=0, frame=0, session=0, started=false, pending=false, desired=false, previousFocus=null;
  try{seen=sessionStorage.getItem(key)==='seen'}catch(e){}
  const FADING=390, START_LIMIT=3500, STALL_LIMIT=3000;
  function remember(){seen=true;try{sessionStorage.setItem(key,'seen')}catch(e){}}
  function message(value){if(status)status.textContent=value}
  function clearTimer(){clearTimeout(timer);timer=0}
  function arm(ms){clearTimer();timer=setTimeout(()=>finish(false),ms)}
  function cancelFrame(){if(frame&&typeof video.cancelVideoFrameCallback==='function')video.cancelVideoFrameCallback(frame);frame=0}
  function sync(){play.textContent=desired||!video.paused?'Pause':'Play';play.setAttribute('aria-label',desired||!video.paused?'Pause cinematic':'Play cinematic')}
  function cleanup(){
    session++;clearTimer();clearTimeout(fade);fade=0;cancelFrame();desired=false;pending=false;started=false;
    video.pause();try{video.currentTime=0}catch(e){}
    if(dialog.open)dialog.close();dialog.classList.remove('cinema-finishing');closing=false;message('');sync();
    if(previousFocus&&previousFocus.isConnected&&typeof previousFocus.focus==='function')previousFocus.focus({preventScroll:true});
    else replay.focus({preventScroll:true});
  }
  function finish(animated){
    if(!dialog.open||closing)return;
    closing=true;clearTimer();cancelFrame();
    if(animated&&!reduced.matches){dialog.classList.add('cinema-finishing');fade=setTimeout(cleanup,FADING+60)}
    else cleanup();
  }
  function checkEnd(time){
    if(!dialog.open||closing||!desired||!Number.isFinite(video.duration)||video.duration<1)return;
    if(time>=video.duration-.31)finish(true);
  }
  function track(){
    if(typeof video.requestVideoFrameCallback!=='function'||frame||!dialog.open||closing||!desired)return;
    const token=session;
    frame=video.requestVideoFrameCallback((now,meta)=>{
      frame=0;if(token!==session)return;checkEnd(meta.mediaTime);track();
    });
  }
  function requestPlay(){
    if(pending||closing||!dialog.open)return;
    desired=true;pending=true;sync();arm(started?STALL_LIMIT:START_LIMIT);message(started?'Resuming…':'Loading cinematic…');
    const token=session;
    let promise;try{promise=video.play()}catch(e){pending=false;finish(false);return}
    Promise.resolve(promise).then(()=>{
      if(token!==session)return;
      pending=false;if(!dialog.open||closing||!desired){if(!desired)video.pause();return}
      sync();track();
    },()=>{
      if(token!==session)return;
      pending=false;if(desired&&!closing)finish(false);
    });
  }
  function source(){
    const small=compact.matches||!!(connection&&(/^(slow-2g|2g|3g)$/.test(connection.effectiveType||'')||connection.saveData));
    return small?'media/peis-cinematic-v2-mobile.mp4':'media/peis-cinematic-v2-desktop.mp4';
  }
  function openIntro(explicit){
    if(dialog.open)return;
    session++;closing=false;started=false;desired=false;pending=false;previousFocus=explicit?replay:document.activeElement;
    video.muted=true;
    if(video.getAttribute('src')!==source()){video.setAttribute('src',source());video.load()}
    try{video.currentTime=0}catch(e){}
    try{dialog.showModal()}catch(e){return}
    remember();sync();requestPlay();
  }
  replay.hidden=false;
  replay.addEventListener('click',()=>openIntro(true));
  play.addEventListener('click',()=>{
    if(closing)return;
    if(desired||!video.paused){desired=false;pending=false;session++;video.pause();clearTimer();cancelFrame();message('Paused');sync()}
    else requestPlay();
  });
  skip.addEventListener('click',()=>finish(false));
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  dialog.addEventListener('transitionend',e=>{if(closing&&e.target===dialog&&e.propertyName==='opacity')cleanup()});
  video.addEventListener('playing',()=>{
    if(!dialog.open||closing||!desired)return;
    started=true;pending=false;clearTimer();message('');sync();track();
  });
  video.addEventListener('waiting',()=>{if(dialog.open&&!closing&&desired){message('Buffering…');if(!timer)arm(started?STALL_LIMIT:START_LIMIT)}});
  video.addEventListener('play',sync);video.addEventListener('pause',sync);
  video.addEventListener('error',()=>finish(false));video.addEventListener('ended',()=>finish(true));
  video.addEventListener('timeupdate',()=>{if(!video.requestVideoFrameCallback)checkEnd(video.currentTime)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open)finish(false)});
  if(typeof reduced.addEventListener==='function')reduced.addEventListener('change',()=>{if(reduced.matches)finish(false)});
  const saveData=!!(connection&&connection.saveData), slow=!!(connection&&/^(slow-2g|2g)$/.test(connection.effectiveType||''));
  if(!seen&&!reduced.matches&&!saveData&&!slow&&!location.hash&&!document.hidden)openIntro(false);
})();
