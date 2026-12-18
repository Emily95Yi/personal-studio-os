import { explorationAssets as assets, explorationIllustrations as illustrations } from './year-end-exploration-assets.js';
import { ease, mix, clamp } from './year-end-exploration-model.js';

const artworkOrder = [0, 2, 1, 3, 4];
export const explorationAssetUrls = [...new Set(illustrations.flatMap(group=>group.layers.map(layer=>assets[layer.asset].src)))];
const decoded=new Map();
export async function preloadExplorationAssets(){
  await Promise.all(explorationAssetUrls.map(src=>{
    if(!decoded.has(src)){
      const promise=new Promise((resolve,reject)=>{
        const image=new Image();image.decoding='async';
        image.onload=()=>image.decode().then(resolve,reject);
        image.onerror=()=>reject(new Error('水彩素材暂时未能加载'));
        image.src=src;
      }).catch(error=>{decoded.delete(src);throw error;});
      decoded.set(src,promise);
    }
    return decoded.get(src);
  }));
}

function dimensions(layer){
  const asset=assets[layer.asset],width=layer.width,height=width*asset.height/asset.width;
  const anchor=layer.anchor??asset.anchorNormalized;
  return {width,height,x:-width*anchor[0],y:-height*anchor[1]};
}

// SVG only positions original raster layers and reveals them through rectangular clips.
// No illustration is redrawn as a path, icon, shape, or canvas operation.
export function explorationArt(index,prefix='echo-main'){
  return illustrations[artworkOrder[index]].layers.map(layer=>{
    const {width,height,x,y}=dimensions(layer),clip=['writing','stem'].includes(layer.role),id=`${prefix}-${index}-${layer.id}`;
    return `${clip?`<defs><clipPath id="${id}" clipPathUnits="userSpaceOnUse"><rect x="${x}" y="${y}" width="${width}" height="${height}" data-clip="${layer.id}"/></clipPath></defs>`:''}<g data-art-layer="${layer.id}" data-role="${layer.role}" opacity="0"><g${clip?` clip-path="url(#${id})"`:''}><image href="${assets[layer.asset].src}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/></g></g>`;
  }).join('');
}
export function bindExplorationArt(root,index){
  return {root,index,layers:illustrations[artworkOrder[index]].layers.map(spec=>({spec,node:root.querySelector(`[data-art-layer="${spec.id}"]`),clip:root.querySelector(`[data-clip="${spec.id}"]`),size:dimensions(spec)}))};
}
const attr=(node,key,value)=>node.setAttribute(key,String(value));
function pose(layer,{x=layer.spec.pose[0],y=layer.spec.pose[1],rotation=layer.spec.pose[2],scale=1,opacity=1}={}){
  attr(layer.node,'transform',`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`);
  attr(layer.node,'opacity',clamp(opacity));
}
const cubic=(a,b,c,d,t)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;

export function paintExplorationArt(art,frame,{still=false}={}){
  const [first=0,second=0]=frame.actions,t=frame.elapsed/1000;
  const drifting=still?0:1-ease(frame.docking??0);
  const entry=ease(frame.entering);
  for(const layer of art.layers){
    const spec=layer.spec,[x,y,r]=spec.pose;
    if(art.index===0){
      const appear=ease((frame.entering*.24+first-spec.delay)/.64);
      const floatX=Math.sin(t*spec.frequency+art.layers.indexOf(layer)*1.7)*spec.amplitude*drifting;
      const floatY=Math.cos(t*(spec.frequency*.77)+art.layers.indexOf(layer))*(spec.amplitude*.75)*drifting;
      pose(layer,{x:mix(spec.start[0],x,appear)+floatX,y:mix(spec.start[1],y,appear)+floatY,scale:(.65+.35*appear)*(1+Math.sin(t*(spec.frequency+1.1))* .028*drifting),opacity:appear});
    }
    if(art.index===2){
      if(spec.role==='heart'){pose(layer,{scale:mix(.45,1,ease(second)),opacity:ease((second-.25)/.6)});continue;}
      const appear=ease((first-spec.sequence*.075)/.58),gather=ease(second);
      const breathe=1+Math.sin(Math.PI*clamp((second-.68)/.32))*.018;
      pose(layer,{x:spec.start[0]*(1-gather),y:spec.start[1]*(1-gather),rotation:mix(spec.start[2],r,gather),scale:(.74+.26*appear)*breathe,opacity:appear*entry});
    }
    if(art.index===1){
      const seq=spec.sequence;
      if(seq===0){
        const focus=ease(first),pair=ease(second/.48),trio=ease((second-.46)/.54);
        pose(layer,{x:mix(mix(0,-59,pair),x,trio),y:mix(mix(0,-4,pair),y,trio),rotation:mix(mix(-3,-9,pair),r,trio),scale:mix(.94,1.08,focus)*(1-.08*ease(second)),opacity:entry*ease(first/.28)});
      }else{
        // The second card finishes appearing before the third starts: 1 -> 2 -> 3.
        const p=seq===1?ease((second-.02)/.36):ease((second-.5)/.38);
        const trio=ease((second-.46)/.54);
        const targetX=seq===1?mix(59,x,trio):x,targetY=seq===1?mix(2,y,trio):y;
        pose(layer,{x:mix(seq===1?125:160,targetX,p),y:mix(seq===1?-22:28,targetY,p)+Math.sin(t*.85+seq)*1.5*p*drifting,rotation:mix(seq===1?16:23,r,p),scale:mix(.87,1,p),opacity:p});
      }
    }
    if(art.index===3){
      if(spec.role==='paper'){pose(layer,{scale:mix(.91,1,ease(first/.3)),rotation:mix(-3,0,ease(first/.4)),opacity:entry});continue;}
      if(spec.role==='writing'){
        const p=ease((first-.17-spec.sequence*.105)/.21);
        attr(layer.clip,'width',layer.size.width*p);pose(layer,{opacity:p>0?1:0});continue;
      }
      const p=ease((first-.23-spec.sequence*.082)/.27),side=spec.sequence%2?-1:1;
      pose(layer,{x:mix(x+side*82,x,p),y:mix(y+(spec.sequence%3-1)*64,y,p),rotation:mix(r+side*25,r,p),scale:mix(.8,1,p),opacity:p});
    }
    if(art.index===4){
      const sow=ease(first),growth=second;
      if(spec.role.startsWith('dandelion-')){
        const shift=102*(1-ease((first-.17)/.83));
        pose(layer,{x:x+shift,rotation:r+(spec.role==='dandelion-head'?Math.sin(t*1.2)*1.15*drifting:0),opacity:entry});continue;
      }
      if(spec.role==='seed'){
        const p=clamp((first-.17-spec.delay)/.56),fly=ease(p);
        const launchX=-102+102*(1-ease(spec.delay/.83));
        let xx=cubic(launchX, -30,spec.bend[0],x,fly),yy=cubic(-57,-130,spec.bend[1],y,fly);
        let opacity=ease(p/.2)*(1-ease((p-.72)/.28)*.67);
        if(spec.sequence===3)opacity=ease(p/.2);
        if(spec.sequence===3&&growth>0){
          const fall=ease(growth/.43);
          xx=cubic(x,115,64,95,fall);yy=cubic(y,-28,60,107,fall);
          opacity=p>0?1-ease((growth-.32)/.13):0;
        }
        pose(layer,{x:xx,y:yy,rotation:r+Math.sin(t*.7+spec.sequence)*12*drifting+fly*(spec.sequence%2?22:-28),opacity,scale:1});continue;
      }
      if(spec.role==='stem'){
        const p=ease((growth-.39)/.36);
        attr(layer.clip,'height',layer.size.height*p);attr(layer.clip,'y',layer.size.y+layer.size.height*(1-p));
        pose(layer,{opacity:p>0?1:0});continue;
      }
      const leafDelays=[.57,.74,.66,.81],p=ease((growth-leafDelays[spec.sequence])/.18);
      pose(layer,{rotation:r+(1-p)*(spec.sequence%2?22:-23)+Math.sin(t*1.05+spec.sequence)*.6*p*drifting,scale:Math.max(.001,p),opacity:p});
    }
  }
}
