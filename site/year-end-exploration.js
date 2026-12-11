import { explorationGroups as groups, explorationStages as stages, explorationDuration as duration, explorationFrame, explorationAt, ease, mix, clamp } from './year-end-exploration-model.js';
import { explorationArt, bindExplorationArt, paintExplorationArt } from './year-end-exploration-art.js';

export function mountExploration(root, playback = { elapsed:0, paused:false, review:null, reviewElapsed:0 }) {
  if(!root) return ()=>{};
  const abort=new AbortController(),{signal}=abort;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scene=root.querySelector('[data-echo-scene]'),stage=root.querySelector('[data-echo-stage]'),docks=root.querySelector('[data-echo-docks]');
  const drawing=root.querySelector('[data-echo-drawings]'),figures=[...drawing.querySelectorAll('[data-echo-figure]')].map((node,i)=>bindExplorationArt(node,i));
  const buttons=[...root.querySelectorAll('[data-echo-dock]')],labels=[...root.querySelectorAll('[data-echo-label]')];
  const reviewNode=drawing.querySelector('[data-echo-review]'),caption=root.querySelector('.echo-caption');
  const number=root.querySelector('[data-echo-number]'),name=root.querySelector('[data-echo-name]'),description=root.querySelector('[data-echo-description]');
  const status=root.querySelector('[data-echo-status]'),toggle=root.querySelector('[data-echo-action="toggle"]'),toggleLabel=root.querySelector('[data-echo-toggle-label]'),toggleIcon=root.querySelector('[data-echo-toggle-icon]');
  const reveal=root.querySelector('[data-echo-curve-reveal]'),completion=root.querySelector('[data-echo-complete]');
  let raf=0,lastTime=0,visible=false,destroyed=false,geometry,reviewArt,previousStage=-1,previousStatus='';
  let observer,resizeObserver;
  const set=(node,key,value)=>node.setAttribute(key,String(value));

  function measure(){
    // Layout reads are batched; animation frames only write SVG attributes.
    const box=scene.getBoundingClientRect(),stageBox=stage.getBoundingClientRect(),dockBox=docks.getBoundingClientRect();
    geometry={ width:box.width,height:box.height,cx:box.width/2,cy:stageBox.height/2,
      dockY:dockBox.top-box.top+dockBox.height/2,
      mainScale:Math.min(stageBox.height/260,box.width/315,1.12),dockScale:Math.min(.34,box.width/1450) };
    set(drawing,'viewBox',`0 0 ${Math.max(1,box.width)} ${Math.max(1,box.height)}`);
    paint();
  }
  function updateCaption(index){
    if(previousStage===index)return;
    previousStage=index;const item=stages[index];
    number.textContent=String(index+1).padStart(2,'0');name.textContent=item.title;description.textContent=item.description;
    caption.classList.remove('is-changing');
    // Restart through Web Animations without a layout read or a timeout.
    if(!reduced.matches){caption.getAnimations().forEach(animation=>animation.cancel());caption.animate([{opacity:.2,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:320,easing:'ease-out'});}
    labels.forEach((node,i)=>node.classList.toggle('is-current',i===index));
  }
  function place(art,frame,{review=false}={}){
    if(frame.state==='waiting'){set(art.root,'opacity',0);return;}
    const d=review?0:ease(frame.docking),enter=ease(frame.entering);
    const x=mix(geometry.cx,geometry.width*groups[art.index].x,d),y=mix(geometry.cy,geometry.dockY,d);
    const scale=mix(geometry.mainScale,geometry.dockScale,d)*(frame.state==='entering'?mix(.94,1,enter):1);
    set(art.root,'transform',`translate(${x} ${y}) scale(${scale})`);
    set(art.root,'opacity',frame.state==='entering'?enter:1);
    art.root.dataset.state=frame.state;
    // Settled illustrations are not needlessly repainted every frame.
    if(frame.state==='settled' && art.settled)return;
    paintExplorationArt(art,frame,{still:reduced.matches||frame.state==='settled'});
    art.settled=frame.state==='settled';
  }
  function paint(){
    if(!geometry||destroyed)return;
    const current=explorationAt(playback.elapsed);
    figures.forEach((art,i)=>{
      const frame=explorationFrame(playback.elapsed,groups[i]);
      place(art,frame);
      const complete=frame.state==='settled';
      buttons[i].disabled=!complete||reduced.matches;
      buttons[i].setAttribute('aria-pressed',String(playback.review===i));
    });
    let captionStage=current.stage;
    if(playback.review!==null){
      const group=groups[playback.review];
      const frame=explorationFrame(group.start+playback.reviewElapsed,group);
      // A review holds in the center; it never docks again or changes accumulated art.
      frame.docking=0;if(['docking','settled'].includes(frame.state))frame.state='holding';
      if(!reviewArt||reviewArt.index!==playback.review){reviewNode.innerHTML=explorationArt(playback.review);reviewArt=bindExplorationArt(reviewNode,playback.review);}
      place(reviewArt,frame,{review:true});captionStage=frame.stage;
      if(current.state!=='settled')set(figures[current.group.index].root,'opacity',0);
    } else set(reviewNode,'opacity',0);
    updateCaption(captionStage);
    const finished=current.complete&&playback.review===null;
    root.classList.toggle('is-complete',current.complete);
    completion.hidden=!finished||reduced.matches;
    root.dataset.group=String(current.group.index+1);root.dataset.state=current.complete?'settled':current.state;
    root.dataset.stage=String(current.stage+1);
    const progress=current.complete?1:mix(stages[current.group.stages[0]].x,stages[current.group.stages.at(-1)].x+.07,clamp((playback.elapsed-current.group.start)/current.group.duration));
    set(reveal,'width',progress*1000+100);
    toggle.disabled=reduced.matches;
    toggleLabel.textContent=playback.review!==null?'继续路径':current.complete?'已完成':playback.paused?'继续':'暂停';
    toggle.setAttribute('aria-label',playback.review!==null?'结束回看，继续探索路径':current.complete?'探索动画已完成':playback.paused?'继续探索动画':'暂停探索动画');
    toggle.disabled=current.complete&&playback.review===null||reduced.matches;
    set(toggleIcon,'d',playback.review!==null||playback.paused?'M5 3.5 12 8 5 12.5Z':'M5.5 4v8m5-8v8');
    const text=playback.review!==null?'回看 · '+groups[playback.review].stages.map(i=>stages[i].title).join('与'):current.complete?'五幅图景 · 七次觉察':playback.paused?'已暂停':!visible?(playback.elapsed?'返回画面后继续':'等待进入画面'):`${String(current.stage+1).padStart(2,'0')} / 07 · ${['经验的重构','意义的探索','觉察的内化'][current.stage<3?0:current.stage<5?1:2]}`;
    if(text!==previousStatus){status.textContent=text;previousStatus=text;}
  }
  function canRun(){
    if(destroyed||!visible||document.hidden||reduced.matches||root.closest('.ye-screen')?.querySelector('dialog[open]'))return false;
    if(playback.review!==null){const group=groups[playback.review];return playback.reviewElapsed<group.duration-group.docking;}
    return !playback.paused&&playback.elapsed<duration;
  }
  function tick(now){
    raf=0;if(!canRun()){lastTime=0;return;}
    const delta=lastTime?Math.max(0,now-lastTime):0;lastTime=now;
    if(playback.review!==null){const group=groups[playback.review];playback.reviewElapsed=Math.min(group.duration-group.docking,playback.reviewElapsed+delta);}
    else playback.elapsed=Math.min(duration,playback.elapsed+delta);
    paint();sync();
  }
  function sync(){
    if(canRun()){if(!raf)raf=requestAnimationFrame(tick);}
    else {if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;}
  }
  function preference(){
    root.classList.toggle('is-reduced',reduced.matches);
    if(reduced.matches){playback.elapsed=duration;playback.review=null;caption.getAnimations().forEach(animation=>animation.cancel());}
    figures.forEach(art=>{art.settled=false;});measure();sync();
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return;
    if(button.dataset.echoAction==='replay'){
      playback.elapsed=0;playback.paused=false;playback.review=null;playback.reviewElapsed=0;
      figures.forEach(art=>{art.settled=false;});
    } else if(button.dataset.echoAction==='toggle'){
      if(playback.review!==null){playback.review=null;playback.reviewElapsed=0;}
      else playback.paused=!playback.paused;
    } else if(button.dataset.echoDock!==undefined){
      if(reduced.matches)return;
      playback.review=Number(button.dataset.echoDock);playback.reviewElapsed=0;reviewArt=null;
    } else return;
    lastTime=0;paint();sync();
  },{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  window.addEventListener('pagehide',()=>{visible=false;sync();},{signal});
  window.addEventListener('pageshow',()=>{const box=stage.getBoundingClientRect();visible=box.bottom>0&&box.top<innerHeight;measure();sync();},{signal});
  reduced.addEventListener('change',preference,{signal});
  observer=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;paint();sync();
  },{threshold:.08});
  observer.observe(stage);
  resizeObserver=new ResizeObserver(measure);resizeObserver.observe(scene);
  // Dialogs also pause the narrative, even while its stage remains visible.
  const dialogs=new MutationObserver(sync);root.closest('.ye-screen')?.querySelectorAll('dialog').forEach(dialog=>dialogs.observe(dialog,{attributes:true,attributeFilter:['open']}));
  preference();
  return ()=>{
    destroyed=true;cancelAnimationFrame(raf);abort.abort();observer.disconnect();resizeObserver.disconnect();dialogs.disconnect();
    caption.getAnimations().forEach(animation=>animation.cancel());
  };
}
