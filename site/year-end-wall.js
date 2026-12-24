import { experienceHref, workshopOrigin } from './year-end-config.js';
import { photoDisplayBlob } from './year-end-photos.js';

const api='/api/year-end-wall';
const key='year-end-2026-wall';
function current(){
  const session=JSON.parse(sessionStorage.getItem(key)||'null');
  return session?.expires>Date.now()?session:null;
}
async function request(path,method='GET',secret,body){
  const headers={'X-Studio-Request':'1'};
  if(secret)headers['X-Wall-Host']=secret;
  const response=await fetch(api+path,{method,headers,body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Object.assign(new Error(response.status===409?'照片墙已满。':'现场连接不可用，请重新扫描主持人的二维码。'),{status:response.status});
  return response;
}
let creating;
async function createRoom(){
  const secret=crypto.randomUUID();
  const result=await (await request('','POST',secret)).json();
  const session={...result,secret};
  sessionStorage.setItem(key,JSON.stringify(session));
  return session;
}
async function ensureRoom(){
  let session=current();
  if(!session){
    creating??=createRoom().finally(()=>{creating=null;});
    session=await creating;
  }
  return session;
}
const eventOrigin = 'https://event.yi-qiyihui.tokyo';
const fallbackOrigin = 'https://yi-qiyihui-event.cho-eki0915.workers.dev';

function participantOrigin() {
  return new Promise(resolve => {
    const logo = new Image();
    const timer = setTimeout(() => resolve(fallbackOrigin), 3000);
    logo.onload = () => {
      clearTimeout(timer);
      resolve(eventOrigin);
    };
    logo.onerror = () => {
      clearTimeout(timer);
      resolve(fallbackOrigin);
    };
    logo.referrerPolicy = 'no-referrer';
    logo.src = eventOrigin + '/yiqiyihui-web-logo-dark.svg';
  });
}

export async function roomLink(origin) {
  const session = origin === workshopOrigin ? await ensureRoom().catch(() => null) : null;
  // Keep each room on one origin because journals are saved in IndexedDB.
  const target = session?.participantOrigin || await participantOrigin();
  if (session && !session.participantOrigin && current()?.room === session.room) {
    sessionStorage.setItem(key, JSON.stringify({ ...session, participantOrigin: target }));
  }
  const base = new URL(experienceHref('participant'), target).href;
  return session ? base + '?room=' + session.room : base;
}
export async function sendPhotos(app,photos,button,onSent){
  const room=new URLSearchParams(location.hash.split('?')[1]).get('room');
  const status=app.querySelector('[data-wall-status]');
  if(!/^[a-f0-9-]{36}$/.test(room)) {status.textContent='请用同一浏览器扫描现场二维码，再选择发送。';return;}
  const selected=[...app.querySelectorAll('[data-wall-photo]:not(:checked)')];
  if(!selected.length)return;
  button.disabled=true;
  let sent=0;
  try{
    for(const input of selected){
      if(input.checked||!input.isConnected)continue;
      status.textContent=`正在发送 ${sent+1} / ${selected.length}`;
      const blob=await photoDisplayBlob(photos.get(input.dataset.wallPhoto));
      if(input.checked||!input.isConnected)continue;
      await request('/'+room,'POST',null,blob);
      sent++;onSent(input.dataset.wallPhoto);
      const badge=document.createElement('span');
      badge.className='yp-sent';badge.textContent='已发送';
      input.parentElement.replaceWith(badge);
    }
    status.textContent=`已发送 ${sent} 张给主持人。`;
  }catch(error){
    status.textContent=`已发送 ${sent} 张。${error.message.includes('照片墙已满')?error.message:'请检查网络或重新扫描现场二维码后重试。'}`;
  }finally{button.disabled=!app.querySelector('[data-wall-photo]:not(:checked)');}
}

// Insert new arrivals without shuffling the photographs already on screen.
export function interleave(existing,arrivals,random=Math.random){
  const order=existing.slice();
  for(const [i,id] of arrivals.entries()){
    const n=order.length;
    const at=i===0&&n>1?1+Math.floor(random()*(n-1)):Math.floor(random()*(n+1));
    order.splice(at,0,id);
  }
  return order;
}

// Partition the shuffled sequence into rows that fit the whole projector.
export function wallLayout(ratios,width,height){
  if(!ratios.length||!width||!height)return [];
  const gap=Math.max(4,Math.min(width,height)*.018/Math.max(1,Math.sqrt(ratios.length/10)));
  let best=[],score=-1;
  const sum=ratios.reduce((a,b)=>a+b,0);
  for(let count=1;count<=ratios.length;count++){
    const rows=[];
    let start=0,left=sum;
    for(let k=count;k>0;k--){
      let end=start+1,total=ratios[start];
      while(end<=ratios.length-k&&total+ratios[end]/2<=left/k)total+=ratios[end++];
      const h=(width-gap*(end-start-1))/total;
      rows.push({start,end,total,h});
      left-=total;start=end;
    }
    const full=rows.reduce((n,r)=>n+r.h,0);
    const scale=Math.min(1,(height-gap*(count-1))/full);
    if(scale<=0||rows.some(r=>r.h<=0))continue;
    const quality=rows.reduce((n,r)=>n+(r.end-r.start)*Math.log(r.h*scale),0);
    if(quality<=score&&best.length)continue;
    score=quality;best=[];
    let y=(height-full*scale-gap*(count-1))/2;
    for(const row of rows){
      const h=row.h*scale;
      let x=(width-h*row.total-gap*(row.end-row.start-1))/2;
      for(let j=row.start;j<row.end;j++){
        const w=h*ratios[j];
        best.push({x,y,w,h});x+=w+gap;
      }
      y+=h+gap;
    }
  }
  return best;
}

async function wallImage(blob){
  const img=new Image();
  img.alt='参与者分享的照片';
  // The private site's image policy accepts data URLs.
  img.src=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
  });
  await img.decode();
  return img;
}

export function watchWall(app){
  const wall=app.querySelector('.ye-wall'),grid=wall.querySelector('.ye-wall-grid');
  const status=wall.querySelector('[role=status]');
  const items=new Map();
  let session,order=[],timer,stopped=false,ending=false;
  const active=()=>!stopped&&wall.isConnected;
  function layout(){
    const boxes=wallLayout(order.map(id=>items.get(id).ratio),grid.clientWidth,grid.clientHeight);
    boxes.forEach(({x,y,w,h},i)=>{
      const {figure,angle,offset}=items.get(order[i]);
      const tilt=order.length===1?0:angle;
      const rad=Math.abs(tilt)*Math.PI/180;
      const scale=1/(Math.cos(rad)+Math.sin(rad)*Math.max(w/h,h/w));
      const shift=order.length===1?0:offset*h;
      Object.assign(figure.style,{left:x+'px',top:y+shift+'px',width:w+'px',height:h+'px',
        transform:`rotate(${tilt}deg) scale(${scale})`});
    });
  }
  const observer=new ResizeObserver(layout);
  observer.observe(grid);
  function clear(){
    wall.hidden=true;grid.replaceChildren();order=[];items.clear();status.textContent='';
  }
  function remove(id){
    items.get(id)?.figure.remove();items.delete(id);order=order.filter(item=>item!==id);
    if(!order.length)wall.hidden=true;
  }
  function insert(id,img,call){
    const figure=document.createElement('figure');
    figure.dataset.id=id;
    const removeButton=document.createElement('button');
    removeButton.type='button';removeButton.textContent='移除';
    removeButton.onclick=async()=>{
      if(!confirm('从现场照片墙移除这张照片？'))return;
      try{await call('/'+id,'DELETE');remove(id);layout();}
      catch{status.textContent='移除失败，请重试';}
    };
    img.onclick=()=>figure.classList.toggle('ye-enlarged');
    figure.append(img,removeButton);
    const angle=(Math.random()<.5?-1:1)*(1.1+Math.random()*2.8);
    items.set(id,{figure,angle,offset:(Math.random()-.5)*.045,ratio:img.naturalWidth/img.naturalHeight});
  }
  function display(newIds){
    order=interleave(order,newIds);
    for(let i=order.length-1;i>=0;i--){
      const item=items.get(order[i]);
      if(!item.figure.isConnected)grid.insertBefore(item.figure,items.get(order[i+1])?.figure??null);
    }
    wall.hidden=!order.length;
    layout();
  }
  async function update(){
    if(!active()||ending||document.hidden)return;
    if(!session||session.expires<=Date.now()||current()?.room!==session.room){
      clear();
      session=await ensureRoom();
      if(!active())return;
    }
    const {room,secret}=session;
    const call=(suffix='',method='GET')=>request('/'+room+suffix,method,secret);
    const {ids}=await (await call()).json();
    if(!active()||ending)return;
    status.textContent='';
    const removed=order.filter(id=>!ids.includes(id));
    removed.forEach(remove);
    if(removed.length)layout();
    const fresh=ids.filter(id=>!items.has(id));
    for(let i=0;i<fresh.length;i+=4){
      const batch=fresh.slice(i,i+4);
      const result=await Promise.allSettled(batch.map(async id=>wallImage(await (await call('/'+id)).blob())));
      if(!active()||ending||session?.room!==room)return;
      const loaded=[];
      result.forEach((r,j)=>{
        if(r.status!=='fulfilled')return;
        insert(batch[j],r.value,call);loaded.push(batch[j]);
      });
      if(loaded.length)display(loaded);
    }
  }
  async function poll(){
    try{await update();}
    catch(error){
      if(active()){
        if(error.status===403&&session&&current()?.room===session.room){
          sessionStorage.removeItem(key);session=null;clear();
        }
        status.textContent='正在重新连接…';
      }
    }finally{if(active())timer=setTimeout(poll,2200);}
  }
  wall.querySelector('[data-end]').onclick=async()=>{
    if(ending||!session||!confirm('结束本场投屏并删除所有已发送的照片？参与者手机里的手帐不受影响。'))return;
    ending=true;
    try{
      await request('/'+session.room,'DELETE',session.secret);
      if(current()?.room===session.room)sessionStorage.removeItem(key);
      session=null;clear();
    }catch{status.textContent='清空失败，请检查网络后重试';}
    finally{ending=false;}
  };
  void poll();
  return ()=>{stopped=true;clearTimeout(timer);observer.disconnect();clear();};
}
