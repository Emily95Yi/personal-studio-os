import { wallApi, cleanWalls } from '../worker/year-end-wall.js';
const objects=new Map();
const bucket={
  put(key,body){objects.set(key,{key,body,uploaded:new Date()});},
  get(key){const item=objects.get(key);return item&&new Response(item.body);},
  list({prefix}){return {objects:[...objects.values()].filter(o=>o.key.startsWith(prefix))};},
  delete(keys){for(const key of [keys].flat())objects.delete(key);}
};
export async function previewWall(req,res,port){
  const origin='http://127.0.0.1:'+port;
  if(req.headers.host!=='127.0.0.1:'+port||req.headers['x-studio-request']!=='1'||(req.method!=='GET'&&req.headers.origin!==origin))return res.writeHead(403).end();
  await cleanWalls(bucket);
  const request=new Request(origin+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?req:undefined,duplex:'half'});
  const response=await wallApi(request,bucket,'preview');
  res.writeHead(response.status,Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
}
