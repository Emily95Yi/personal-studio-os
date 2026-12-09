import { hostWritingDefaults } from './year-end-host-config.js';

export function normalizeWritingSettings(value = {}) {
  if(!value||typeof value!=='object')value={};
  const number=(v,fallback,min,max)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
  return {enabled:typeof value.enabled==='boolean'?value.enabled:hostWritingDefaults.enabled,
    durationSeconds:number(value.durationSeconds,hostWritingDefaults.durationSeconds,5,600),
    idleSeconds:number(value.idleSeconds,hostWritingDefaults.idleSeconds,1,60)};
}

// One cancellable timer belongs to this Host-only player; no personal records are involved.
export function createWritingPlayer({settings={},count=5,onUpdate=()=>{},clock={now:()=>performance.now(),setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id)}}={}) {
  let preferences=normalizeWritingSettings(settings),active=false,paused=false,topic=0,timer=null,running=false,startedAt=0,elapsed=0,holdUntil=0;
  const blockers=new Set();
  const duration=()=>preferences.durationSeconds*1000;
  const index=value=>((Math.trunc(Number(value)||0)%count)+count)%count;
  const spent=()=>Math.min(duration(),elapsed+(running?clock.now()-startedAt:0));
  const snapshot=()=>({active,paused,topic,running,blocked:blockers.size>0,holding:active&&preferences.enabled&&!paused&&!running,...preferences,elapsedMs:spent(),durationMs:duration()});
  function stop(){elapsed=spent();running=false;if(timer!==null)clock.clearTimeout(timer);timer=null;}
  function schedule(){
    stop();
    if(active&&preferences.enabled&&!paused&&!blockers.size){
      const wait=holdUntil-clock.now();
      if(wait>0)timer=clock.setTimeout(schedule,wait);
      else {running=true;startedAt=clock.now();timer=clock.setTimeout(()=>{timer=null;running=false;elapsed=0;topic=index(topic+1);holdUntil=0;schedule();},Math.max(0,duration()-elapsed));}
    }
    onUpdate(snapshot());
  }
  function interact(){if(!active)return;stop();elapsed=0;holdUntil=clock.now()+preferences.idleSeconds*1000;schedule();}
  return {
    snapshot,
    enter(value=0){stop();active=true;paused=false;topic=index(value);elapsed=0;holdUntil=0;blockers.clear();schedule();},
    leave(){stop();active=false;blockers.clear();onUpdate(snapshot());},
    select(value,{user=true}={}){stop();topic=index(value);elapsed=0;holdUntil=user?clock.now()+preferences.idleSeconds*1000:0;schedule();},
    interact,
    pause(){stop();paused=true;schedule();},
    resume(){paused=false;schedule();},
    configure(value){stop();preferences=normalizeWritingSettings({...preferences,...value});elapsed=0;holdUntil=0;schedule();},
    setBlocked(reason,value){if(!active)return;if(value){if(blockers.has(reason))return;blockers.add(reason);}else{if(!blockers.delete(reason))return;}interact();},
    destroy(){stop();active=false;blockers.clear();},
  };
}

// Sample meaningful travel rather than treating every sub-pixel mouse jitter as activity.
export function createPointerActivity({distance=24,interval=250}={}) {
  let anchor;
  return {reset(){anchor=null;},sample(x,y,time){if(!anchor){anchor={x,y,time};return false;}if(time-anchor.time<interval||Math.hypot(x-anchor.x,y-anchor.y)<distance)return false;anchor={x,y,time};return true;}};
}
