import test from 'node:test';
import assert from 'node:assert/strict';
import { wallApi,cleanWalls } from '../worker/year-end-wall.js';
import { roomLink } from '../site/year-end-wall.js';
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
  assert.match(html, /ye-wall-heading[\s\S]*一期一会[\s\S]*留一点时间给自己[\s\S]*2026 年度梳理/);
  assert.doesNotMatch(html,/data-ye-action="wall"|data-journal-qr|class="ye-qr"/);
});
test('wall lists older and new photos in receipt order even when storage lists keys out of order', async () => {
  const room = crypto.randomUUID(), secret = crypto.randomUUID();
  const ids = Array.from({length:3}, () => crypto.randomUUID());
  const objects = ids.map((id, i) => ({
    key: 'year-end-wall/' + room + '/photo-' + id,
    uploaded: new Date(1000),
    customMetadata: i ? { receivedAt: String(1000 + i) } : undefined,
  }));
  const bucket = {
    get: () => Response.json({ secret, owner:'host', expires:Date.now() + 60000 }),
    list: () => ({ objects: objects.reverse() }),
  };
  const request = new Request('https://example.com/api/year-end-wall/' + room, { headers: { 'X-Wall-Host':secret } });
  const response = await wallApi(request, bucket, 'host');
  assert.deepEqual((await response.json()).ids, ids);
});

test('QR uses the public site, retaining the room and its original storage origin', async t => {
  const { workshopOrigin } = await import('../site/year-end-config.js');
  let saved = JSON.stringify({ room: crypto.randomUUID(), expires: Date.now() + 60000 });
  const { room } = JSON.parse(saved);
  globalThis.sessionStorage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  let ready = false;
  globalThis.Image = class {
    set src(url) { ready ? this.onload() : this.onerror(); }
  };
  t.after(() => {
    delete globalThis.Image;
    delete globalThis.sessionStorage;
  });
  const path = '/#/workshop/year-end-2026/participant';
  const fallback = 'https://yi-qiyihui-event.cho-eki0915.workers.dev' + path;
  assert.equal(await roomLink(workshopOrigin), fallback + '?room=' + room);
  ready = true;
  assert.equal(await roomLink(workshopOrigin), fallback + '?room=' + room);
  const { hostSteps } = await import('../site/year-end-config.js');
  for (const step of hostSteps.filter(step => step.group === '02')) {
    assert.equal(await roomLink(workshopOrigin, step), fallback + '?room=' + room + '&entry=welcome');
  }
  assert.equal(await roomLink(workshopOrigin, hostSteps.at(-1)), fallback + '?room=' + room + '&entry=collection');
  assert.equal(await roomLink('http://localhost:4181'), 'https://event.yi-qiyihui.tokyo' + path);
});

test('public participant Worker only accepts photo uploads to an existing room', async () => {
  const { default: worker } = await import('../participant/worker.js');
  const origin = 'https://event.yi-qiyihui.tokyo';
  const path = '/api/year-end-wall/' + crypto.randomUUID();
  const call = (route, method, headers = {}) => worker.fetch(new Request(origin + route, {
    method, headers: { Origin: origin, 'X-Studio-Request': '1', ...headers }
  }), { WALL_BUCKET: { get: async () => null } });
  for (const method of ['GET', 'DELETE', 'POST']) {
    assert.equal((await call(path, method)).status, 403);
  }
  assert.equal((await call('/api/year-end-wall', 'POST', { 'X-Wall-Host': crypto.randomUUID() })).status, 403);
  assert.equal((await call('/api/studio', 'GET')).status, 403);
});
