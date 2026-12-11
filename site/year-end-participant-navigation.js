// Long Memos keep native scrolling. Only a new outward gesture at a page or Memo edge changes section.
export function participantGestureAtEdge(direction,{top,height,viewport}){
  return direction>0?top+viewport>=height-4:direction<0&&top<=4;
}
export function createParticipantNavigation({app,enabled,target,navigate,revision,onError}){
  let transitioning=false,wheelTotal=0,lastWheelAt=0,needsRest=false,touch=null;
  const interactive=element=>element?.closest?.('input,textarea,select,button,a,label,[contenteditable="true"]');
  const allowed=(event,touchGesture=false)=>{
    const editor=event.target?.closest?.('textarea');
    const photo=event.target?.closest?.('.yp-reference-photo'),activePhoto=document.activeElement?.closest?.('.yp-reference-photo');
    return enabled()&&app.querySelector('[data-yp-step],.yp-collection,.yp-welcome')&&!app.querySelector('dialog[open]')&&!(photo?false:touchGesture?event.target?.closest?.('button,a,label,select,input[type="file"],input[type="range"],[contenteditable="true"]'):!editor&&interactive(event.target))&&!(activePhoto?false:interactive(document.activeElement));
  };
  const metrics=target=>{const editor=target?.closest?.('textarea,.yp-reference');if(editor&&editor.scrollHeight>editor.clientHeight+2)return {top:editor.scrollTop,height:editor.scrollHeight,viewport:editor.clientHeight};const el=document.scrollingElement??document.documentElement;return {top:el.scrollTop,height:el.scrollHeight,viewport:innerHeight};};
  async function move(delta){
    const id=target(delta);if(!id||transitioning||!enabled())return;
    transitioning=true;const previousRevision=revision(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let outgoing,incoming;
    try{
      const shell=app.querySelector('.yp-shell');shell?.setAttribute('aria-busy','true');
      if(!reduced&&shell?.animate){outgoing=shell.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:`translateY(${-delta*10}px)`}],{duration:160,easing:'ease-in',fill:'forwards'});await outgoing.finished.catch(()=>{});}
      if(revision()!==previousRevision||!enabled())return;
      navigate(id);
      const next=app.querySelector('.yp-shell');
      if(!reduced&&next?.animate){incoming=next.animate([{opacity:0,transform:`translateY(${delta*10}px)`},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out',fill:'both'});await incoming.finished.catch(()=>{});}
    }finally{outgoing?.cancel();incoming?.cancel();app.querySelector('.yp-shell')?.removeAttribute('aria-busy');transitioning=false;}
  }
  const advance=direction=>{void move(direction).catch(onError);};
  function wheel(event){
    if(!allowed(event)||event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return;
    const amount=event.deltaY*(event.deltaMode===1?18:event.deltaMode===2?innerHeight:1),direction=Math.sign(amount),now=performance.now(),rest=now-lastWheelAt;
    if(!participantGestureAtEdge(direction,metrics(event.target))&&!transitioning){lastWheelAt=now;wheelTotal=0;needsRest=true;return;}
    if(!target(direction))return;event.preventDefault();lastWheelAt=now;
    if(transitioning)return;
    if(needsRest){if(rest<220)return;needsRest=false;}
    if(rest>220||Math.sign(wheelTotal)!==direction)wheelTotal=0;
    wheelTotal+=amount;if(Math.abs(wheelTotal)<72)return;
    wheelTotal=0;needsRest=true;advance(direction);
  }
  function touchstart(event){touch=allowed(event,true)&&event.touches.length===1&&!transitioning?{x:event.touches[0].clientX,y:event.touches[0].clientY,metrics:metrics(event.target),direction:0}:null;}
  function touchmove(event){
    if(!touch||event.touches.length!==1||!allowed(event,true)){touch=null;return;}
    const dx=event.touches[0].clientX-touch.x,dy=touch.y-event.touches[0].clientY,direction=Math.sign(dy);
    if(Math.abs(dx)>Math.abs(dy)){touch=null;return;}
    if(!participantGestureAtEdge(direction,touch.metrics)||!target(direction))return;
    // Reserve an outward edge gesture before the browser claims pull-to-refresh.
    if(Math.abs(dy)>8)event.preventDefault();
    touch.direction=Math.abs(dy)>=76?direction:0;
  }
  function touchend(){const direction=touch?.direction;touch=null;if(direction)advance(direction);}
  const touchcancel=()=>{touch=null;};
  window.addEventListener('wheel',wheel,{passive:false});app.addEventListener('touchstart',touchstart,{passive:true});app.addEventListener('touchmove',touchmove,{passive:false});app.addEventListener('touchend',touchend);app.addEventListener('touchcancel',touchcancel);
  return {move,destroy(){window.removeEventListener('wheel',wheel);app.removeEventListener('touchstart',touchstart);app.removeEventListener('touchmove',touchmove);app.removeEventListener('touchend',touchend);app.removeEventListener('touchcancel',touchcancel);}};
}
