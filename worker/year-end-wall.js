const root='year-end-wall/';
const ttl=6*60*60*1000;
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const denied=()=>reply({error:'closed'},403);

export async function wallApi(request,bucket,owner){
  if(!bucket)return reply({error:'unavailable'},503);
  const path=new URL(request.url).pathname.slice('/api/year-end-wall'.length);
  const secret=request.headers.get('X-Wall-Host');
  if(!path && request.method==='POST' && uuid.test(secret)){
    const room=crypto.randomUUID(),expires=Date.now()+ttl;
    await bucket.put(root+room+'/session',JSON.stringify({secret,owner,expires}));
    return reply({room,expires});
  }
  const [,room,id,...rest]=path.split('/');
  if(!uuid.test(room)||rest.length||(id&&!uuid.test(id)))return denied();
  const prefix=root+room+'/',session=await (await bucket.get(prefix+'session'))?.json();
  if(!session||session.expires<=Date.now())return denied();
  const list=async()=> (await bucket.list({prefix:prefix+'photo-',limit:1000,include:['customMetadata']})).objects;
  if(!id&&request.method==='POST'){
    const size=Number(request.headers.get('Content-Length'));
    if(request.headers.get('Content-Type')!=='image/jpeg'||!size||size>4000000)return reply({error:'size'},413);
    if((await list()).length>=120)return reply({error:'full'},409);
    const bytes=new Uint8Array(await request.arrayBuffer());
    if(bytes.length!==size||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return reply({error:'image'},400);
    const key=prefix+'photo-'+crypto.randomUUID();
    await bucket.put(key, bytes, { customMetadata: { receivedAt: String(Date.now()) } });
    if(!await bucket.get(prefix+'session')){await bucket.delete(key);return denied();}
    return reply({sent:true});
  }
  if(owner!==session.owner||secret!==session.secret)return denied();
  if(request.method==='DELETE'){
    if(id)await bucket.delete(prefix+'photo-'+id);
    else{
      await bucket.delete(prefix+'session');
      const keys=(await list()).map(o=>o.key);
      if(keys.length)await bucket.delete(keys);
    }
    return reply({removed:true});
  }
  if(request.method!=='GET')return denied();
  if (!id) {
    const receivedAt = photo => Number(photo.customMetadata?.receivedAt) || photo.uploaded.getTime();
    const photos = await list();
    photos.sort((a, b) => receivedAt(a) - receivedAt(b) || a.key.localeCompare(b.key));
    return reply({ ids: photos.map(photo => photo.key.slice(prefix.length + 6)) });
  }
  const photo=await bucket.get(prefix+'photo-'+id);
  return photo?new Response(photo.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'}}):denied();
}

export async function cleanWalls(bucket){
  if(!bucket)return;
  let cursor;
  do{
    const page=await bucket.list({prefix:root,cursor});
    const keys=page.objects.filter(o=>Date.now()-o.uploaded.getTime()>=ttl).map(o=>o.key);
    if(keys.length)await bucket.delete(keys);
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
}
