import { eventConfig, seasons, dimensions, deck } from './year-end-config.js';
import { loadImage, photoCanvas } from './year-end-photos.js';
const FONT = '"PingFang SC", "Hiragino Sans", "Microsoft YaHei", sans-serif';
const INK = '#34394b', MUTED = '#7b7e86';
const scripts = new Map();
export function loadScript(src, globalName) {
  if (globalThis[globalName]) return Promise.resolve();
  if (!scripts.has(src)) scripts.set(src,new Promise((resolve,reject)=>{
    const el=document.createElement('script');el.src=src;el.onload=()=>resolve();el.onerror=()=>{scripts.delete(src);el.remove();reject(new Error('离线依赖尚未准备好，请联网后重试。'));};document.head.append(el);
  }));
  return scripts.get(src);
}
function pageCanvas(w,h,scale=3) {
  const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
  const ctx=c.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#fffdf9';ctx.fillRect(0,0,w,h);ctx.textBaseline='top';ctx.fillStyle=INK;return {canvas:c,ctx};
}
function font(ctx,size=11,weight=400){ctx.font=`${weight} ${size}px ${FONT}`;ctx.fillStyle=INK;}
export function wrapText(ctx,text,width) {
  const output=[];
  for(const paragraph of String(text).split('\n')) {
    if(!paragraph){output.push('');continue;}
    let line='';
    for(const char of paragraph) {
      if(line && ctx.measureText(line+char).width>width){output.push(line);line='';}
      line+=char;
    }
    output.push(line);
  }
  return output;
}
function lines(ctx,text,x,y,w,{size=11,lineHeight=18,max=Infinity,color=INK}={}) {
  font(ctx,size);ctx.fillStyle=color;const all=wrapText(ctx,text,w), shown=all.slice(0,max);
  for(const line of shown){ctx.fillText(line,x,y);y+=lineHeight;}
  return {y,overflow:all.length>max};
}
function fit(ctx,img,x,y,w,h) {
  const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height,r=Math.min(w/iw,h/ih);
  ctx.drawImage(img,x+(w-iw*r)/2,y+(h-ih*r)/2,iw*r,ih*r);
}
async function cardCanvas(id) {
  const c=deck.cards.find(c=>c.cardId===id);return c ? loadImage(c.src) : null;
}
function rule(ctx,x,y,w){ctx.strokeStyle='#d9d9d3';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();}
function heading(ctx,n,title,x,y){font(ctx,13);ctx.fillStyle='#99949e';ctx.fillText(n,x,y);font(ctx,24,500);ctx.fillText(title,x+30,y-4);}
function envelope(ctx,x,y,w,h) {
  ctx.save();ctx.translate(x,y);ctx.scale(w/300,h/200);ctx.strokeStyle='#b5d1de';ctx.lineWidth=1.7;ctx.beginPath();
  ctx.moveTo(20,70);ctx.lineTo(150,0);ctx.lineTo(280,70);ctx.lineTo(280,190);ctx.lineTo(20,190);ctx.closePath();
  ctx.moveTo(20,70);ctx.lineTo(150,150);ctx.lineTo(280,70);ctx.moveTo(20,190);ctx.lineTo(123,132);ctx.moveTo(280,190);ctx.lineTo(177,132);ctx.stroke();ctx.restore();
}
export async function drawComposition(ctx,items,x,y,w,h) {
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.fillStyle='#f6f4ef';ctx.fillRect(x,y,w,h);
  for(const item of [...items].sort((a,b)=>a.zIndex-b.zIndex)) {
    const image=await cardCanvas(item.cardId);if(!image)continue;
    const cw=w*item.scale, ch=cw*image.naturalHeight/image.naturalWidth;
    ctx.save();ctx.translate(x+w*item.x,y+h*item.y);ctx.rotate(item.rotation*Math.PI/180);ctx.drawImage(image,-cw/2,-ch/2,cw,ch);ctx.restore();
  }
  ctx.restore();
}
// Build horizontal and vertical arrangements of consecutive tiles. For each
// group retain only shapes that improve width or height over the alternatives.
function packTiles(tiles,width,height){
  const memo=new Map();
  function group(start,end){
    if(end-start===1)return [tiles[start]];
    const key=start+':'+end;
    if(memo.has(key))return memo.get(key);
    const candidates=[];
    for(let split=start+1;split<end;split++){
      const left=group(start,split),right=group(split,end);
      for(const a of left)for(const b of right){
        const w=a.w+b.w+9,h=a.h+b.h+9;
        if(w<=width)candidates.push({w,h:Math.max(a.h,b.h),a,b,row:true});
        if(h<=height)candidates.push({w:Math.max(a.w,b.w),h,a,b,row:false});
      }
    }
    candidates.sort((a,b)=>a.w-b.w||a.h-b.h);
    const best=[];
    for(const item of candidates){
      if(item.w<=width&&item.h<=height&&(!best.length||item.h<best.at(-1).h))best.push(item);
    }
    memo.set(key,best);
    return best;
  }
  return group(0,tiles.length).filter(t=>t.w<=width&&t.h<=height)
    .sort((a,b)=>b.w*b.h-a.w*a.h)[0];
}
function journalLayout(ratios,width,height,note){
  const images=ratios.map((ratio,index)=>{
    // Equal visible area retains both landscape and portrait originals.
    const angle=ratios.length===1?0:[-1.6,1.8,1.2,-1.5][index%4]*Math.PI/180;
    const c=Math.cos(angle),s=Math.abs(Math.sin(angle)),w=Math.sqrt(ratio),h=1/w;
    return {index,angle,w,h,bw:w*c+h*s,bh:h*c+w*s};
  });
  if(!images.length)return {boxes:[],note:{x:0,y:0},scale:0};
  const orders=[images,[...images].sort((a,b)=>a.w-b.w)];
  let bestScale=0,tree;
  for(const order of orders){
    let low=bestScale,high=Math.sqrt(width*height/images.length);
    for(let i=0;i<13;i++){
      const scale=(low+high)/2;
      const tiles=order.map(img=>({img,w:img.bw*scale,h:img.bh*scale}));
      if(note)tiles.push({w:note.w,h:note.h});
      const fit=packTiles(tiles,width,height);
      if(fit){tree=fit;bestScale=low=scale;}else high=scale;
    }
  }
  const layout={boxes:[],scale:bestScale};
  function position(node,x,y,w,h){
    if(node.a){
      const {a,b,row}=node;
      const first=(row?a.w:a.h)+((row?w-node.w:h-node.h)/2);
      if(row){
        position(a,x,y,first,h);
        position(b,x+first+9,y,w-first-9,h);
      }else{
        position(a,x,y,w,first);
        position(b,x,y+first+9,w,h-first-9);
      }
    }else if(node.img){
      const img=node.img;
      layout.boxes[img.index]={x:x+w/2,y:y+h/2,w:img.w*bestScale,h:img.h*bestScale,angle:img.angle};
    }else layout.note={x:x+(w-node.w)/2,y:y+(h-node.h)/2};
  }
  if(tree)position(tree,0,0,width,height);
  return layout;
}
export function arrangePhotos(ratios,width,height){
  return journalLayout(ratios,width,height).boxes;
}
function planJournal(ctx,ratios,notes,width,height){
  if(!notes.length)return journalLayout(ratios,width,height);
  let best;
  // Try a margin column, an inset block and a full-width strip. Include the
  // measured text in the layout so it never covers a photo.
  const widths=ratios.length?[255,345,455,565,740,width]:[width];
  for(const w of widths){
    const maxHeight=ratios.length&&w>width/2?height*.48:height;
    let size=15,blocks,total;
    for(;size>=10;size--){
      blocks=notes.map(note=>{
        font(ctx,size+1,500);
        const title=wrapText(ctx,note.title,w-12);
        font(ctx,size);
        return {title,body:wrapText(ctx,note.memo.trim(),w-12)};
      });
      total=blocks.reduce((n,b)=>n+(b.title.length+b.body.length)*(size+5),0);
      if(total<=maxHeight||size===10)break;
    }
    const h=Math.min(total,maxHeight);
    const layout=journalLayout(ratios,width,height,{w,h});
    if(!layout.note)continue;
    const score=layout.scale*(.8+.2*size/15)+Math.min(1,h/total)*1000;
    if(!best||score>best.score)best={...layout,score,size,blocks,textHeight:h};
  }
  return best;
}
function editedRatio(photo){
  if(!photo)throw new Error('有照片暂时无法读取，请返回整理页检查。');
  const {left=0,right=0,top=0,bottom=0}=photo.crop??{};
  const ratio=photo.width*(100-left-right)/(photo.height*(100-top-bottom));
  return photo.rotation%180?1/ratio:ratio;
}
// Participant uses the same A3 + full-detail pipeline, with a flexible photo and Memo layout.
async function participantMainJournalCanvas(data,photos){
  await document.fonts.ready;
  const {canvas,ctx}=pageCanvas(1190.55,841.89);
  font(ctx,10);ctx.fillStyle=MUTED;ctx.fillText('一期一会 inTokyo',42,30);ctx.fillText('2026 → 2027',1050,30);
  font(ctx,34,500);ctx.fillText('留一点时间给自己',42,61);font(ctx,12);ctx.fillStyle=MUTED;ctx.fillText('2026 年度梳理 · 我的现场记录',42,112);rule(ctx,42,143,1106);
  const ids=data.records.flatMap(r=>r.photoIds).slice(0,12);
  const notes=data.records.filter(r=>r.memo?.trim());
  const {boxes,note,blocks=[],size=15,textHeight=0}=planJournal(ctx,ids.map(id=>editedRatio(photos.get(id))),notes,1106,610);
  for(const [i,{x,y,w,h,angle}] of boxes.entries()){
    const image=await photoCanvas(photos.get(ids[i]));
    ctx.save();ctx.translate(42+x,164+y);ctx.rotate(angle);
    ctx.drawImage(image,-w/2,-h/2,w,h);
    ctx.restore();
  }
  const x=48+(note?.x??0),lineHeight=size+5;
  let y=164+(note?.y??0);
  const bottom=y+textHeight;
  for(const block of blocks){
    if(y+(block.title.length+1)*lineHeight>bottom+.01)break;
    font(ctx,size+1,500);ctx.fillStyle='#587667';
    for(const line of block.title){ctx.fillText(line,x,y);y+=lineHeight;}
    font(ctx,size);
    for(const line of block.body){
      if(y+lineHeight>bottom+.01)break;
      ctx.fillText(line,x,y);y+=lineHeight;
    }
  }
  rule(ctx,42,798,1106);font(ctx,9);ctx.fillStyle=MUTED;ctx.fillText('此时，此地。留一点时间给自己。',42,813);ctx.fillText('完整文字、维度名称、照片与旧记录见随后详细附页。',730,813);
  return canvas;
}
export async function mainJournalCanvas(data,photos) {
  if(data.mode==='participant'&&data.participantMemoVersion>=2)return participantMainJournalCanvas(data,photos);
  await document.fonts.ready;
  const {canvas,ctx}=pageCanvas(1190.55,841.89), records=new Map(data.records.map(r=>[r.id,r]));
  font(ctx,10);ctx.fillStyle=MUTED;ctx.fillText('一期一会 inTokyo',40,30);ctx.fillText('2026 → 2027',1050,30);
  font(ctx,34,500);ctx.fillText('留一点时间给自己',40,61);font(ctx,12);ctx.fillStyle=MUTED;ctx.fillText('2026 年度梳理  /  感知 · 回望 · 想象与倾听 · 期待',42,112);rule(ctx,40,143,1110);
  let top=169;
  if(data.mode==='participant') {
    for(const [i,id] of ['arrival','present'].entries()) {
      const r=records.get(id),x=42+i*555; font(ctx,11,500);ctx.fillText(r.title,x,164);
      lines(ctx,r.memo||'',x,185,460,{max:2,size:10,lineHeight:15});
      if(r.photoIds.length) {const photo=photos.get(r.photoIds[0]);if(photo)fit(ctx,await photoCanvas(photo),x+465,162,65,54);}
    }
    rule(ctx,40,227,1110);top=253;
  }
  const col1=42,col2=430,col3=819,width=329;
  heading(ctx,'01','回望',col1,top);heading(ctx,'02','想象与倾听',col2,top);heading(ctx,'03','期待',col3,top);
  font(ctx,11);ctx.fillStyle=MUTED;ctx.fillText('这一年的片段',col1,top+43);ctx.fillText('图像带来的回声',col2,top+43);ctx.fillText('望向新的一年',col3,top+43);
  const seasonY=top+67,seasonH=data.mode==='participant'?109:137;
  for(const [i,s] of seasons.entries()) {
    const r=records.get('season-'+s.id),x=col1+(i%2)*180,y=seasonY+Math.floor(i/2)*(seasonH+8);
    ctx.fillStyle=s.color;ctx.fillRect(x,y,172,seasonH);font(ctx,20);ctx.fillStyle=s.ink;ctx.fillText(s.title,x+12,y+10);
    let textX=x+13,textW=145;
    if(r.cardId){const img=await cardCanvas(r.cardId);if(img)fit(ctx,img,x+12,y+40,44,60);textX=x+62;textW=96;}
    lines(ctx,r.memo||'',textX,y+43,textW,{size:10,lineHeight:15,max:data.mode==='participant'?3:5});
    if(!r.cardId && !r.memo && r.photoIds.length){const p=photos.get(r.photoIds[0]);if(p)fit(ctx,await photoCanvas(p),x+10,y+37,152,seasonH-42);}
  }
  const wy=seasonY+seasonH*2+38;font(ctx,11);ctx.fillStyle=MUTED;ctx.fillText('生活中的不同侧面',col1,wy);
  const wheelX=col1+174,wheelY=wy+113,radius=94;
  for(const [i,d] of dimensions.entries()) {
    const start=(-90+i*60)*Math.PI/180,end=start+Math.PI/3,middle=start+Math.PI/6,r=records.get('wheel-'+d.id);
    ctx.beginPath();ctx.moveTo(wheelX,wheelY);ctx.arc(wheelX,wheelY,radius,start,end);ctx.closePath();ctx.fillStyle=d.color;ctx.fill();ctx.strokeStyle='#fffdf9';ctx.lineWidth=3;ctx.stroke();
    font(ctx,9);ctx.fillStyle='#84788d';ctx.textAlign='center';ctx.fillText(d.title,wheelX+Math.cos(middle)*70,wheelY+Math.sin(middle)*70-5);ctx.textAlign='left';
    if(r.cardId){const img=await cardCanvas(r.cardId);if(img)fit(ctx,img,wheelX+Math.cos(middle)*42-13,wheelY+Math.sin(middle)*42-13,26,26);}
  }
  await drawComposition(ctx,data.composition,col2,top+67,350,236);
  const sceneRecords=['scene-0','scene-1','scene-2','composition-overall'].map(id=>records.get(id));
  let cy=top+321;
  const sceneText=sceneRecords.filter(r=>r?.memo).map(r=>r.memo).join('\n');
  cy=lines(ctx,sceneText,col2,cy,350,{max:3,size:10,lineHeight:16}).y+17;
  font(ctx,13,500);ctx.fillText('自由书写',col2,cy);cy+=28;
  lines(ctx,records.get('writing')?.memo||'',col2,cy,350,{size:11,lineHeight:19,max:Math.max(2,Math.floor((770-cy)/19))});
  ctx.fillStyle='#f7f4eb';ctx.fillRect(col3,top+67,width,data.mode==='participant'?245:300);
  lines(ctx,records.get('future')?.memo||'',col3+18,top+87,width-36,{size:12,lineHeight:22,max:data.mode==='participant'?9:12});
  envelope(ctx,col3+59,top+(data.mode==='participant'?330:383),220,133);
  const closing=records.get('closing');
  if(closing?.memo){font(ctx,11,500);ctx.fillText(closing.title,col3,top+(data.mode==='participant'?477:537));lines(ctx,closing.memo,col3,top+(data.mode==='participant'?500:560),width,{max:2,size:10,lineHeight:16});}
  rule(ctx,40,798,1110);font(ctx,9);ctx.fillStyle=MUTED;ctx.fillText('此时，此地。留一点时间给自己。',42,813);
  ctx.fillText('完整文字、图卡与照片见随后「详细记录」附页。',778,813);
  if(!eventConfig.deckReady && data.records.some(r=>r.cardId)||(!eventConfig.deckReady&&data.composition.length)){font(ctx,10);ctx.fillStyle='#a56d43';ctx.fillText('开发预览 · 图卡素材待替换',945,113);}
  return canvas;
}
const pt=mm=>mm*72/25.4;
export async function exportJournal(data,photos,{onPage,previewCanvas}={}) {
  await loadScript('./year-end-pdf-lib.js','PDFLib');await document.fonts.ready;
  const pdf=await globalThis.PDFLib.PDFDocument.create();pdf.setTitle('2026 留一点时间给自己');pdf.setAuthor('一期一会 inTokyo');
  const append=async(canvas,width,height)=>{
    // Rasterize locally with browser fonts so CJK and mixed scripts never require a cloud font service.
    const encoded=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PDF 图像生成失败，请重试。')),'image/jpeg',.95));
    const bytes=await encoded.arrayBuffer();
    const image=await pdf.embedJpg(bytes),page=pdf.addPage([width,height]);page.drawImage(image,{x:0,y:0,width,height});
    await onPage?.(canvas,pdf.getPageCount());
  };
  await append(previewCanvas??await mainJournalCanvas(data,photos),pt(420),pt(297));
  let page,ctx,y,pageNo=0,hasContent=false;
  const newPage=()=>{
    ({canvas:page,ctx}=pageCanvas(595.28,841.89));pageNo++;font(ctx,9);ctx.fillStyle=MUTED;ctx.fillText('2026 年度梳理 · 详细记录',38,25);ctx.fillText(String(pageNo),540,25);rule(ctx,38,46,520);y=67;hasContent=false;
  };
  const flush=async()=>{if(page&&hasContent)await append(page,pt(210),pt(297));newPage();};
  const space=async height=>{if(y+height>790)await flush();};
  newPage();
  for(const r of data.records) {
    const participant=data.mode==='participant';
    const memo=participant?r.memo?.trim():r.memo;
    if(!memo&&!r.photoIds.length&&!r.cardId&&(participant||!r.name))continue;
    await space(54);font(ctx,17,500);const titleLines=wrapText(ctx,r.title,516);
    for(const line of titleLines){await space(26);font(ctx,17,500);ctx.fillText(line,38,y);y+=26;hasContent=true;}if(!participant)y+=8;
    if(memo) {
      font(ctx,12);const wrapped=wrapText(ctx,memo,516);
      for(const line of wrapped) {
        await space(21);font(ctx,12);ctx.fillText(line,38,y);y+=21;hasContent=true;
      }
      if(!participant)y+=15;
    }
    if(r.cardId) {
      const image=await cardCanvas(r.cardId);if(image){await space(215);fit(ctx,image,38,y,170,200);y+=220;hasContent=true;}
    }
    for(const id of r.photoIds) {
      const photo=photos.get(id);if(!photo)throw new Error('有照片暂时无法读取，请返回记录页检查后重新导出。');
      const image=await photoCanvas(photo),h=Math.min(605,516*image.height/image.width);
      await space(h+15);fit(ctx,image,38,y,516,h);y+=h+18;hasContent=true;
    }
    if(!participant)y+=22;
  }
  if(data.composition.length) {
    await space(440);font(ctx,17,500);ctx.fillText(data.mode==='participant'?'保留的旧版构图':'三张图卡的最终构图',38,y);y+=35;
    await drawComposition(ctx,data.composition,38,y,516,387);y+=410;hasContent=true;
  }
  if(hasContent)await append(page,pt(210),pt(297));
  return new Blob([await pdf.save()],{type:'application/pdf'});
}
