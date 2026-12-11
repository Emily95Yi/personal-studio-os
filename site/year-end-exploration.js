import { explorationGroups as groups, explorationStages as stages, explorationDuration as duration, explorationFrame, explorationAt, ease, mix, clamp } from './year-end-exploration-model.js';
import { explorationArt, bindExplorationArt, paintExplorationArt, preloadExplorationAssets } from './year-end-exploration-art.js';

export function mountExploration(root,playback={elapsed:0,paused:false,review:null,reviewElapsed:0}){
  if(!root)return ()=>{};
  const abort=new AbortController(),{signal}=abort,reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion=reduced.matches,loaded=false,loadFailed=false;
  const surface=root.querySelector('[data-echo-surface]'),stage=root.querySelector('[data-echo-stage]'),docks=root.querySelector('[data-echo-docks]');
  const drawing=root.querySelector('[data-echo-drawings]');
  const figures=[...drawing.querySelectorAll('[data-echo-figure]')].map((node,i)=>bindExplorationArt(node,i));
  const buttons=[...root.querySelectorAll('[data-echo-dock]')],labels=[...root.querySelectorAll('[data-echo-label]')];
  const reviewNode=drawing.querySelector('[data-echo-review]'),caption=root.querySelector('.echo-caption');
  const number=root.querySelector('[data-echo-number]'),name=root.querySelector('[data-echo-name]'),description=root.querySelector('[data-echo-description]');
  const status=root.querySelector('[data-echo-status]'),toggle=root.querySelector('[data-echo-action="toggle"]'),toggleLabel=root.querySelector('[data-echo-toggle-label]'),toggleIcon=root.querySelector('[data-echo-toggle-icon]');
  const reveal=root.querySelector('[data-echo-curve-reveal]'),completion=root.querySelector('[data-echo-complete]');
  let raf=0,lastTime=0,visible=false,destroyed=false,geometry,reviewArt,previousStage=-1,previousStatus='';
  const set=(node,key,value)=>node.setAttribute(key,String(value));

  function measure(){
    const box=surface.getBoundingClientRect(),hero=stage.getBoundingClientRect(),dock=docks.getBoundingClientRect();
    geometry={width:box.width,height:box.height,cx:hero.left-box.left+hero.width/2,cy:hero.top-box.top+hero.height/2,
      dockY:dock.top-box.top+dock.height/2,mainScale:Math.min(hero.height/340,hero.width/440,1.05),dockScale:Math.min(.24,box.width/1950)};
    set(drawing,'viewBox',`0 0 ${Math.max(1,box.width)} ${Math.max(1,box.height)}`);paint();
  }
  function updateCaption(index){
    if(index===previousStage)return;
    previousStage=index;number.textContent=String(index+1).padStart(2,'0');name.textContent=stages[index].title;description.textContent=stages[index].description;
    if(!reduceMotion){caption.getAnimations().forEach(animation=>animation.cancel());caption.animate([{opacity:.2},{opacity:1}],{duration:300,easing:'ease-out'});}
    labels.forEach((node,i)=>node.classList.toggle('is-current',i===index));
  }
  function place(art,frame,{review=false}={}){
    art.root.dataset.state=frame.state;
    if(frame.state==='waiting'){set(art.root,'opacity',0);art.paintedSettled=false;return;}
    const dock=review?0:ease(frame.docking);
    // The very same raster layers travel from the central stage to their final positions.
    set(art.root,'transform',`translate(${mix(geometry.cx,geometry.width*groups[art.index].x,dock)} ${mix(geometry.cy,geometry.dockY,dock)}) scale(${mix(geometry.mainScale,geometry.dockScale,dock)})`);
    set(art.root,'opacity',frame.state==='entering'?ease(frame.entering):1);
    if(frame.state==='settled'&&art.paintedSettled)return;
    paintExplorationArt(art,frame,{still:reduceMotion||frame.state==='settled'});
    art.paintedSettled=frame.state==='settled';
  }
  function paint(){
    if(!geometry||destroyed)return;
    const current=explorationAt(playback.elapsed);
    drawing.style.visibility=loaded?'visible':'hidden';
    root.dataset.assetsState=loaded?'ready':loadFailed?'error':'loading';
    root.setAttribute('aria-busy',String(!loaded&&!loadFailed));
    figures.forEach((art,i)=>{
      const frame=explorationFrame(playback.elapsed,groups[i]);place(art,frame);
      buttons[i].disabled=frame.state!=='settled'||reduceMotion||!loaded;
      buttons[i].setAttribute('aria-pressed',String(playback.review===i));
    });
    let captionStage=current.stage;
    if(playback.review!==null){
      const group=groups[playback.review],frame=explorationFrame(group.start+playback.reviewElapsed,group);
      frame.docking=0;if(['docking','settled'].includes(frame.state))frame.state='holding';
      if(!reviewArt||reviewArt.index!==playback.review){reviewNode.innerHTML=explorationArt(playback.review,'echo-review');reviewArt=bindExplorationArt(reviewNode,playback.review);}
      place(reviewArt,frame,{review:true});captionStage=frame.stage;
      if(!current.complete)set(figures[current.group.index].root,'opacity',0);
    }else set(reviewNode,'opacity',0);
    updateCaption(captionStage);
    caption.style.opacity=current.state==='docking'&&playback.review===null?1-Math.sin(Math.PI*current.docking)*.78:1;
    root.classList.toggle('is-complete',current.complete);
    completion.hidden=!current.complete||playback.review!==null||reduceMotion;
    root.dataset.group=String(current.group.index+1);root.dataset.stage=String(current.stage+1);root.dataset.state=current.complete?'settled':current.state;
    const progress=current.complete?1:mix(stages[current.group.stages[0]].x,stages[current.group.stages.at(-1)].x+.055,clamp((playback.elapsed-current.group.start)/current.group.duration));
    set(reveal,'width',progress*1000+100);
    toggleLabel.textContent=playback.review!==null?'继续路径':current.complete?'已完成':playback.paused?'继续':'暂停';
    toggle.setAttribute('aria-label',playback.review!==null?'结束回看，继续探索路径':current.complete?'探索动画已完成':playback.paused?'继续探索动画':'暂停探索动画');
    toggle.disabled=!loaded||reduceMotion||(current.complete&&playback.review===null);
    set(toggleIcon,'d',playback.review!==null||playback.paused?'M5 3.5 12 8 5 12.5Z':'M5.5 4v8m5-8v8');
    const text=!loaded?(loadFailed?'素材加载未完成，请点重播重试':'正在准备水彩插画…'):playback.review!==null?'回看 · '+groups[playback.review].stages.map(i=>stages[i].title).join('与'):current.complete?'五组插画 · 八个阶段':playback.paused?'已暂停':!visible?'返回画面后继续':`${String(current.stage+1).padStart(2,'0')} / 08`;
    if(text!==previousStatus){status.textContent=text;previousStatus=text;}
  }
  function canRun(){
    if(!loaded||destroyed||!visible||document.hidden||reduceMotion||root.closest('.ye-screen')?.querySelector('dialog[open]'))return false;
    if(playback.review!==null)return playback.reviewElapsed<groups[playback.review].duration-groups[playback.review].docking;
    return !playback.paused&&playback.elapsed<duration;
  }
  function tick(now){
    raf=0;if(!canRun()){lastTime=0;return;}
    const delta=lastTime?Math.max(0,now-lastTime):0;lastTime=now;
    if(playback.review!==null){const group=groups[playback.review];playback.reviewElapsed=Math.min(group.duration-group.docking,playback.reviewElapsed+delta);}
    else playback.elapsed=Math.min(duration,playback.elapsed+delta);
    paint();sync();
  }
  function sync(){if(canRun()){if(!raf)raf=requestAnimationFrame(tick);}else{if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;}}
  function preference(event){
    reduceMotion=event?.matches??reduced.matches;root.classList.toggle('is-reduced',reduceMotion);
    if(reduceMotion){playback.elapsed=duration;playback.review=null;caption.getAnimations().forEach(animation=>animation.cancel());}
    figures.forEach(art=>{art.paintedSettled=false;});measure();sync();
  }
  async function prepare(){
    loadFailed=false;paint();
    try{await preloadExplorationAssets();if(destroyed)return;loaded=true;lastTime=0;measure();sync();}
    catch{if(destroyed)return;loadFailed=true;paint();}
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return;
    if(button.dataset.echoAction==='replay'){
      playback.elapsed=reduceMotion?duration:0;playback.paused=false;playback.review=null;playback.reviewElapsed=0;
      figures.forEach(art=>{art.paintedSettled=false;});if(!loaded)void prepare();
    }else if(button.dataset.echoAction==='toggle'){
      if(playback.review!==null){playback.review=null;playback.reviewElapsed=0;}else playback.paused=!playback.paused;
    }else if(button.dataset.echoDock!==undefined){playback.review=Number(button.dataset.echoDock);playback.reviewElapsed=0;reviewArt=null;}
    else return;
    lastTime=0;paint();sync();
  },{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  window.addEventListener('pagehide',()=>{visible=false;sync();},{signal});
  window.addEventListener('pageshow',()=>{const box=stage.getBoundingClientRect();visible=box.bottom>0&&box.top<innerHeight;measure();sync();},{signal});
  reduced.addEventListener('change',preference,{signal});
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;paint();sync();},{threshold:.08});observer.observe(stage);
  const resizeObserver=new ResizeObserver(measure);resizeObserver.observe(surface);
  const dialogs=new MutationObserver(sync);root.closest('.ye-screen')?.querySelectorAll('dialog').forEach(dialog=>dialogs.observe(dialog,{attributes:true,attributeFilter:['open']}));
  preference();void prepare();
  return ()=>{destroyed=true;cancelAnimationFrame(raf);abort.abort();observer.disconnect();resizeObserver.disconnect();dialogs.disconnect();caption.getAnimations().forEach(animation=>animation.cancel());};
}
