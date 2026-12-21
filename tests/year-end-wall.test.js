import test from 'node:test';
import assert from 'node:assert/strict';
import { wallApi,cleanWalls } from '../worker/year-end-wall.js';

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
