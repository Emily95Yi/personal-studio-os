import test from 'node:test';
import assert from 'node:assert/strict';
import { wallApi,cleanWalls } from '../worker/year-end-wall.js';
import { interleave,wallLayout,roomLink } from '../site/year-end-wall.js';
import { hostPage,hostShell,restoreHostState } from '../site/year-end-host.js';

test('a room link only allows sending, and clearing closes that room alone',async()=>{
  const objects=new Map();
  const bucket={
    put(key,body){objects.set(key,{key,body,uploaded:new Date()});},
    get(key){const o=objects.get(key);return o&&new Response(o.body);},
    list({prefix}){return {objects:[...objects.values()].filter(o=>o.key.startsWith(prefix))};},
    delete(keys){for(const key of [keys].flat())objects.delete(key);}
  };
  const secret=crypto.randomUUID();
  const call=(path,method='GET',token=secret,owner='host',body)=>wallApi(new Request('https://example.com/api/year-end-wall'+path,{
    method,headers:{'X-Wall-Host':token,...body&&{'Content-Type':'image/jpeg','Content-Length':String(body.length)}},body
  }),bucket,owner);
  const start=async()=>'/'+(await (await call('','POST')).json()).room;
  const room=await start(),other=await start();
  const send=()=>call(room,'POST','','guest',new Uint8Array([255,216,255,217]));
  assert.equal((await call(room,'POST','','guest','memo')).status,400);
  assert.equal((await send()).status,200);
  const {ids}=await (await call(room)).json();
  assert.equal(ids.length,1);
  assert.deepEqual((await (await call(other)).json()).ids,[]);
  assert.equal((await call(room,'GET','')).status,403);
  assert.equal((await call(room+'/'+ids[0],'GET',secret,'guest')).status,403);
  assert.equal((await call(room,'DELETE','')).status,403);
  assert.equal((await call(room+'/'+ids[0])).headers.get('Content-Type'),'image/jpeg');
  assert.equal((await call(room,'DELETE')).status,200);
  assert.equal((await send()).status,403);
  assert.equal(objects.size,1);
  for(const item of objects.values())item.uploaded=new Date(0);
  await cleanWalls(bucket);
  assert.equal(objects.size,0);
});

test('handbook slide keeps the QR trigger in the header without an inline code or wall button',()=>{
  const draft={...restoreHostState(),currentStepId:'journal'};
  const html=hostShell(draft,hostPage(draft));
  assert.match(html,/<header[^>]*>.*data-ye-action="qr".*<\/header>/);
  assert.match(html.replace(/<[^>]*>/g,''),/上传想留下的照片，生成本次年末梳理手帐/);
  assert.doesNotMatch(html,/data-ye-action="wall"|data-journal-qr|class="ye-qr"/);
});
test('new wall arrivals interleave without reordering previous images',()=>{
  const before=[1,2,3,4],added=[5,6,7,8,9];
  const merged=interleave(before,added,()=>.45);
  assert.deepEqual(merged.filter(id=>id<5),before);
  assert.deepEqual([...merged].sort(),[...before,...added]);
  assert.ok(merged.slice(1,4).some(id=>id>4));
});
test('wall fits landscape and portrait images at their natural proportions',()=>{
  for(const n of [1,2,5,10,40,120]){
    const ratios=Array.from({length:n},(_,i)=>[.65,1.5,2,1,.5][i%5]);
    const boxes=wallLayout(ratios,1200,680);
    assert.equal(boxes.length,n);
    boxes.forEach(({x,y,w,h},i)=>{
      assert.ok(Math.abs(w/h-ratios[i])<1e-8);
      assert.ok(x>=-1e-6&&y>=-1e-6&&x+w<1200.001&&y+h<680.001);
    });
  }
});

test('preview QR links use the deployed participant URL without a local room',async()=>{
  const {readFile}=await import('node:fs/promises');
  const config=await readFile(new URL('../wrangler.production.toml',import.meta.url),'utf8');
  const origin=config.match(/^STUDIO_ORIGIN = "([^"]+)"/m)[1];
  for(const preview of ['http://127.0.0.1:4181','http://localhost:4181']){
    assert.equal(await roomLink(preview),origin+'/#/workshop/year-end-2026/participant');
  }
});
