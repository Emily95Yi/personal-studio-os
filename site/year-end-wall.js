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
  if(!response.ok)throw new Error(response.status===409?'照片墙已满。':'现场连接不可用，请重新扫描主持人的二维码。');
  return response;
}
export async function roomLink(base){
  let session=current();
  if(!session){
    const secret=crypto.randomUUID();
    const result=await (await request('','POST',secret)).json();
    session={...result,secret};
    sessionStorage.setItem(key,JSON.stringify(session));
  }
  return base+'?room='+session.room;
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

export async function showWall(dialog){
  const session=current();
  if(!session)throw new Error('请先打开参加者二维码，建立本场照片墙。');
  const {room,secret}=session;
  const call=(suffix='',method='GET')=>request('/'+room+suffix,method,secret);
  const el=dialog(`<div class="ye-wall"><div class="ye-wall-tools"><span role="status">正在接收照片…</span><button data-refresh>刷新</button><button data-show>展示照片</button><button data-end>结束并清空</button></div><div class="ye-wall-grid"></div></div>`);
  const grid=el.querySelector('.ye-wall-grid'),status=el.querySelector('[role=status]');
  const show=el.querySelector('[data-show]');
  let loading=false;
  async function refresh(){
    if(loading)return;
    loading=true;
    try{
      const {ids}=await (await call()).json();
      for(const id of ids){
        if(!el.open||!grid.isConnected)return;
        if(grid.querySelector('[data-id="'+id+'"]'))continue;
        const blob=await (await call('/'+id)).blob();
        if(!el.open||!grid.isConnected)return;
        const figure=document.createElement('figure');
        figure.dataset.id=id;
        figure.innerHTML='<img alt="参与者分享的照片"><button>移除</button>';
        const img=figure.querySelector('img');
        img.src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
        img.onclick=()=>figure.classList.toggle('ye-enlarged');
        figure.querySelector('button').onclick=async()=>{
          try{await call('/'+id,'DELETE');figure.remove();count();}catch{status.textContent='移除失败，请重试';}
        };
        grid.append(figure);
      }
      count();
    }catch{status.textContent='无法接收，请检查网络或重新开启本场二维码';}
    finally{loading=false;}
  }
  function count(){status.textContent=grid.childElementCount?`已收到 ${grid.childElementCount} 张 · 点击照片放大`:'等待参与者发送照片';}
  el.querySelector('[data-refresh]').onclick=refresh;
  show.onclick=()=>{
    const active=grid.classList.toggle('ye-showing');
    if(active)show.blur();
    show.textContent=active?'返回整理':'展示照片';
    if(!active)grid.querySelectorAll('figure').forEach(f=>f.classList.remove('ye-enlarged'));
  };
  el.querySelector('[data-end]').onclick=async()=>{
    if(!confirm('结束本场投屏并删除所有已发送的照片？参与者手机里的手帐不受影响。'))return;
    try{await call('','DELETE');sessionStorage.removeItem(key);el.close();el.replaceChildren();}
    catch{status.textContent='清空失败，请检查网络后重试';}
  };
  // Keep the current display still while people take photos.
  const poll=setInterval(async()=>{
    if(!el.open||!grid.isConnected){clearInterval(poll);return;}
    if(loading||grid.classList.contains('ye-showing'))return;
    try{
      const {ids}=await (await call()).json();
      if(ids.length>grid.childElementCount)status.textContent='收到 '+ids.length+' 张 · 点击刷新查看新照片';
    }catch{clearInterval(poll);status.textContent='连接中断，请刷新重试';}
  },8000);
  el.addEventListener('close',()=>clearInterval(poll),{once:true});
  await refresh();
}
