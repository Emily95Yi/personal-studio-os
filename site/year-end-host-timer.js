// Host-only manual countdown. Navigation and reload pause it; completion never advances slides.
export function createHostTimer({onUpdate=()=>{},clock={now:()=>performance.now(),setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id)}}={}) {
  let durationMs=240000,remainingMs=durationMs,running=false,startedAt=0,task=null;
  const remaining=()=>Math.max(0,remainingMs-(running?clock.now()-startedAt:0));
  const snapshot=()=>({durationMs,remainingMs:remaining(),running});
  function cancel(){if(task!==null)clock.clearTimeout(task);task=null;}
  function emit(){onUpdate(snapshot());}
  function tick(){cancel();if(remaining()<=0){remainingMs=0;running=false;}emit();if(running)task=clock.setTimeout(tick,Math.min(250,remaining()));}
  function pause(){remainingMs=remaining();running=false;cancel();emit();}
  return {
    snapshot,
    enter(seconds,saved){cancel();durationMs=seconds*1000;remainingMs=Number.isFinite(saved?.remainingMs)?Math.min(durationMs,Math.max(0,saved.remainingMs)):durationMs;running=false;emit();},
    start(){if(running||remainingMs<=0)return;startedAt=clock.now();running=true;tick();},
    pause,
    reset(){cancel();remainingMs=durationMs;running=false;emit();},
    leave:pause,
    destroy(){cancel();running=false;},
  };
}
