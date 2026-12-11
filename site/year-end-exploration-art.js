import { explorationColors as colors, clamp, ease, mix } from './year-end-exploration-model.js';

// All drawings share a local origin, for the main illustration and its completed memory.
const dots = [
  [-91,-44,13],[-34,-70,8],[31,-60,17],[91,-35,9],[-113,13,7],[-59,10,19],
  [4,-8,11],[66,19,15],[115,40,6],[-84,64,10],[-22,71,14],[28,47,7],
  [76,77,10],[4,-100,5],[-12,29,5],
];
const circle = (x,y,r,color,extra='') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${extra}/>`;
const path = (d,fill,extra='') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const lineStyle = 'fill="none" stroke="#657B93" stroke-width="1.15" stroke-linecap="round"';
const links = [[0,2],[0,4],[1,3],[1,5],[2,5],[2,4],[3,5],[0,3],[1,4]];
const wheelNodes = Array.from({length:6},(_,i)=>{
  const angle = (-60+i*60)*Math.PI/180;
  return [Math.cos(angle)*70,Math.sin(angle)*70];
});
function card(kind) {
  const paper = ['#F0F8FE','#FFF3DE','#F2EEFD'][kind];
  let illustration;
  if(kind===0) illustration = circle(13,-31,14,colors[3]) + path('M-37 32 -10-14 19 32Z',colors[1]) + path('M-23 43 17 1 38 43Z',colors[0]) + '<path d="M-30 51Q-12 45 5 51T34 51" fill="none" stroke="#6ABBC3" stroke-width="1.5"/>';
  if(kind===1) illustration = circle(0,-24,24,colors[3]) + '<path d="M-35 15Q-17 0 0 15T35 15M-35 31Q-17 16 0 31T35 31M-35 47Q-17 32 0 47T35 47" fill="none" stroke="#81C9DC" stroke-width="7" stroke-linecap="round"/>' + circle(26,-46,3,colors[4]);
  if(kind===2) illustration = '<path d="M-1 46C-6 10 13-5 5-39" fill="none" stroke="#5D9E8A" stroke-width="2"/>' + path('M0 24C-31 24-37 4-31-4-11-5-1 10 0 24Z',colors[2]) + path('M5 1C5-27 26-32 32-22 31-5 17 4 5 1Z',colors[5]) + circle(-20,-36,13,colors[4]);
  return `<rect x="-46" y="-65" width="92" height="130" rx="6" fill="${paper}" stroke="#657B9326" stroke-width="1.2"/>${illustration}`;
}

export function explorationArt(index) {
  if(index===0) return dots.map(([x,y,r],i)=>circle(x,y,r,colors[i%6],'data-fragment')).join('');
  if(index===1) return '<g data-sectors>' + colors.map(color=>path('',color,'data-sector opacity=".72"')).join('') + '</g><g data-links>' + links.map(()=>`<path ${lineStyle} pathLength="1" stroke-dasharray="1" data-link/>`).join('') + '</g>' + wheelNodes.map(([x,y],i)=>circle(x,y,5,colors[(i+2)%6],'data-node stroke="#FFFFFF" stroke-width="1.2"')).join('') + [0,1].map(()=>circle(0,0,2.4,'#FFFFFF','data-flow')).join('');
  if(index===2) return '<g data-focus-fragments>' + dots.slice(0,7).map(([x,y,r],i)=>circle(x,y,r,colors[i%6],'data-focus-dot')).join('') + '</g><g data-card="left">' + card(0) + '</g><g data-card="right">' + card(2) + '</g><g data-card="center">' + card(1) + '</g>';
  if(index===3) return '<g data-book-fragments>' + [0,1,2].map((i)=>`<rect x="-25" y="-35" width="50" height="70" rx="5" fill="${colors[i+1]}" data-book-fragment/>`).join('') + '</g><path data-page="left" fill="#DDF2FF"/><path data-page="right" fill="#F0E9FF"/><path d="M0-54C-3-13-2 34 0 79" fill="none" stroke="#7C91A5" stroke-width="1.1" data-seam/>' + Array.from({length:8},(_,i)=>{
    const left=i<4,x=left?-78:20,y=-24+(i%4)*23;
    return `<path d="M${x} ${y}q8-5 13-1t13 1t${i%4===3?8:20} 1" ${lineStyle} pathLength="1" stroke-dasharray="1" data-writing/>`;
  }).join('');
  return '<g data-sprout><ellipse cx="0" cy="95" rx="17" ry="3" fill="#A1E7DF" opacity=".3"/><path d="M0 94C-12 65 8 28 1-4C-5-32 5-65 22-93" fill="none" stroke="#70B69A" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1" data-stem/>' +
    '<g data-leaf="0"><path d="M0 49C-38 53-63 28-60 8-27 6-9 26 0 49Z" fill="#A1E4B8"/><path d="M-48 18-1 48" fill="none" stroke="#70B69A" stroke-width=".8"/></g>' +
    '<g data-leaf="1"><path d="M1 21C18-13 56-24 68-6 54 22 28 30 1 21Z" fill="#A1E7DF"/><path d="M2 21 55-4" fill="none" stroke="#70B69A" stroke-width=".8"/></g>' +
    '<g data-leaf="2"><path d="M2-15C-30-12-52-37-47-55-21-55-4-38 2-15Z" fill="#B7ECC0"/><path d="M-37-45 1-16" fill="none" stroke="#70B69A" stroke-width=".8"/></g>' +
    '<g data-leaf="3"><path d="M9-58C18-83 43-92 53-78 48-60 29-50 9-58Z" fill="#C6EFB5"/><path d="M10-58 42-77" fill="none" stroke="#70B69A" stroke-width=".8"/></g>' +
    '<circle cx="22" cy="-93" r="4.5" fill="#FFDA95" data-bud/></g>';
}

export function bindExplorationArt(root,index) {
  const all = selector=>[...root.querySelectorAll(selector)];
  return { index, root, fragments:all('[data-fragment]'), sectors:all('[data-sector]'), nodes:all('[data-node]'), links:all('[data-link]'), flows:all('[data-flow]'), focusDots:all('[data-focus-dot]'), cards:all('[data-card]'), bookFragments:all('[data-book-fragment]'), pages:all('[data-page]'), writing:all('[data-writing]'), seam:root.querySelector('[data-seam]'), stem:root.querySelector('[data-stem]'), leaves:all('[data-leaf]'), bud:root.querySelector('[data-bud]') };
}
const attr=(node,name,value)=>node.setAttribute(name,String(value));
const opacity=(node,n)=>attr(node,'opacity',clamp(n));
function sector(i,progress) {
  const angle=(-89+i*60)*Math.PI/180,end=angle+58*Math.PI/180*progress;
  const point=(r,a)=>`${(r*Math.cos(a)).toFixed(3)} ${(r*Math.sin(a)).toFixed(3)}`;
  return `M${point(14,angle)}L${point(104,angle)}A104 104 0 0 1 ${point(104,end)}L${point(14,end)}A14 14 0 0 0 ${point(14,angle)}Z`;
}

export function paintExplorationArt(art,frame,{still=false}={}) {
  const [first=0,second=0]=frame.actions;
  const enter=ease(frame.entering),motion=still?0:(1-ease(frame.fading));
  const seconds=frame.elapsed/1000;
  if(art.index===0) art.fragments.forEach((node,i)=>{
    const [x,y,r]=dots[i],appear=ease((frame.entering*.4+first*.9-i*.042)/.48);
    attr(node,'cx',x+Math.sin(seconds*.8+i*1.7)*3.5*motion);
    attr(node,'cy',y+Math.cos(seconds*.65+i)*3*motion);
    attr(node,'r',r*(1+Math.sin(seconds*1.1+i)*.035*motion));
    opacity(node,appear*(i%3===0?.88:.7));
  });
  if(art.index===1){
    art.sectors.forEach((node,i)=>{const p=ease((first-i*.045)/.76);attr(node,'d',sector(i,Math.max(.0001,p)));opacity(node,p*.7);});
    art.nodes.forEach((node,i)=>{const [x,y]=wheelNodes[i],p=ease(first);attr(node,'cx',mix(x*.25,x,p));attr(node,'cy',mix(y*.25,y,p));opacity(node,enter);});
    art.links.forEach((node,i)=>{
      const [a,b]=links[i],p=ease((second-i*.045)/.64),[x,y]=wheelNodes[a],[xx,yy]=wheelNodes[b];
      attr(node,'d',`M${x} ${y}Q${(x+xx)*.16} ${(y+yy)*.16} ${xx} ${yy}`);
      attr(node,'stroke-dashoffset',1-p);opacity(node,p*.54);
    });
    art.flows.forEach((node,i)=>{
      const [a,b]=links[i*3],[x,y]=wheelNodes[a],[xx,yy]=wheelNodes[b],p=(seconds*.23+i*.47)%1;
      attr(node,'cx',(1-p)**2*x+2*(1-p)*p*(x+xx)*.16+p*p*xx);
      attr(node,'cy',(1-p)**2*y+2*(1-p)*p*(y+yy)*.16+p*p*yy);
      opacity(node,ease((second-.35)/.65)*.75*(still?0:1));
    });
  }
  if(art.index===2){
    const focus=ease(first),reveal=ease((first-.28)/.66),association=ease(second);
    art.focusDots.forEach((node,i)=>{
      const [x,y,r]=dots[i];attr(node,'cx',mix(x,0,focus));attr(node,'cy',mix(y,0,focus));
      attr(node,'r',i===2?mix(r,34,focus):r*(1-.65*focus));opacity(node,enter*(1-ease((first-(i===2?.4:.05))/(i===2?.4:.7)))*.8);
    });
    art.cards.forEach(node=>{
      const kind=node.dataset.card,side=kind==='left'?-1:1;
      const p=kind==='center'?reveal:ease((second-(kind==='right'?.12:0))/.86);
      const x=kind==='center'?-4*association:side*mix(124,77,p),y=kind==='center'?-9*association:mix(35,10,p);
      const rotation=kind==='center'?-3*association:side*mix(22,13,p),scale=kind==='center'?mix(.28,1,reveal):mix(.62,.88,p);
      attr(node,'transform',`translate(${x} ${y+Math.sin(seconds*.75+side)*2*motion*association}) rotate(${rotation}) scale(${scale})`);opacity(node,p);
    });
  }
  if(art.index===3){
    const gather=ease(first/.48),open=ease((first-.12)/.58);
    art.bookFragments.forEach((node,i)=>{
      attr(node,'transform',`translate(${mix((i-1)*76,0,gather)} ${mix(i===1?-35:26,0,gather)}) rotate(${mix((i-1)*18,0,gather)}) scale(${1-gather*.65})`);opacity(node,enter*(1-gather)*.65);
    });
    art.pages.forEach((node,i)=>{
      const sign=i===0?-1:1,outer=mix(17,103,open),top=mix(-64,-56,open),base=mix(61,77,open);
      attr(node,'d',`M0-54C${sign*outer*.35} ${mix(-64,-70,open)} ${sign*outer*.72} ${mix(-69,-74,open)} ${sign*outer} ${top}L${sign*(outer+2)} ${base}C${sign*outer*.7} ${base-17} ${sign*outer*.36} ${base-17} 0 79Z`);opacity(node,ease(first/.28));
    });
    opacity(art.seam,open*.62);
    art.writing.forEach((node,i)=>{const p=ease((first-.35-i*.048)/.28);attr(node,'stroke-dashoffset',1-p);opacity(node,p*.68);});
  }
  if(art.index===4){
    const stem=ease(first/.86);attr(art.stem,'stroke-dashoffset',1-stem);
    art.leaves.forEach((node,i)=>{
      const p=ease((first-.18-i*.145)/.3),origin=[[0,49],[1,21],[2,-15],[9,-58]][i];
      attr(node,'transform',`translate(${origin[0]} ${origin[1]}) rotate(${(1-p)*(i%2?20:-20)}) scale(${Math.max(.001,p)}) translate(${-origin[0]} ${-origin[1]})`);opacity(node,p);
    });
    opacity(art.bud,ease((first-.8)/.2));
    const sway=still?0:Math.sin(seconds*1.1)*.65*ease(first)*motion;
    attr(art.root.querySelector('[data-sprout]'),'transform',`rotate(${sway} 0 94)`);
  }
}
