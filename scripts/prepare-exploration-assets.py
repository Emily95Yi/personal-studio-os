"""Crop supplied RGBA watercolor sheets; never infer transparency from RGB brightness.

Run with Pillow and NumPy. Originals remain unmodified in site/exploration/originals.
The spatial support mask only removes detached low-alpha residue outside the painted
silhouette; all highlight RGB and the original alpha inside that support are retained.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter, ImageDraw
import argparse, json, shutil, hashlib
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'site/exploration'
NAMES = {
 'sheet':'水彩ステッカー素材コラージュ-3.png', 'petals':'パステル水彩の花びらセット-2.png',
 'cards':'三つの水彩風景カード-4.png', 'paper':'パステル水彩の破れ紙メモ-5.png',
 'writing':'淡い紫の水彩手書きライン集-6.png', 'collage':'水彩カラフルコラージュ素材集-7.png',
 'wheel':'生命之轮.png',
}
# name, source sheet, crop rectangle in original pixels, animation anchor (normalized).
SPECS = []
def add(folder, source, rows):
 for name, rect, anchor in rows: SPECS.append((folder+'/'+name,source,rect,anchor))
add('bubbles','sheet',[
 ('blue',[54,30,173,149],[.5,.5]),('purple',[214,33,335,150],[.5,.5]),
 ('pink',[347,68,454,174],[.5,.5]),('apricot',[132,132,247,245],[.5,.5]),
 ('green',[273,165,370,262],[.5,.5]),('yellow',[51,222,164,330],[.5,.5]),
 ('lavender',[196,254,311,364],[.5,.5]),('sky',[377,204,502,328],[.5,.5]),
])
add('petals','petals',[
 ('blue',[86,45,468,450],[.5,.955]),('purple',[479,45,843,450],[.5,.955]),
 ('green',[856,44,1236,451],[.5,.955]),('yellow',[80,454,465,872],[.5,.955]),
 ('apricot',[463,451,844,876],[.5,.955]),('pink',[843,451,1234,877],[.5,.955]),
 ('heart',[535,902,776,1150],[.5,.5]),
])
add('cards','cards',[
 ('sun',[107,42,648,752],[.5,.5]),('sea',[677,42,1224,753],[.5,.5]),('plant',[1268,42,1811,752],[.5,.5]),
])
add('note','paper',[('paper',[53,29,1469,989],[.5,.5])])
add('note','writing',[
 ('writing-1',[22,9,1185,185],[0,.5]),('writing-2',[20,191,1035,322],[0,.5]),
 ('writing-3',[25,337,1181,465],[0,.5]),('writing-4',[23,471,1031,568],[0,.5]),
 ('writing-5',[22,576,1147,718],[0,.5]),
])
add('note','collage',[
 ('pink-circle',[80,30,475,412],[.5,.5]),('blue-circle',[640,86,902,348],[.5,.5]),
 ('yellow-circle',[1122,99,1349,324],[.5,.5]),('apricot-half',[50,446,491,684],[.5,.5]),
 ('leaf',[601,398,955,689],[.5,.5]),('blue-paper',[1017,397,1469,704],[.5,.5]),
 ('purple-paper',[49,725,506,992],[.5,.5]),('yellow-paper',[526,713,999,996],[.5,.5]),
 ('tape',[1032,764,1474,938],[.5,.5]),
])
add('dandelion','sheet',[
 ('head',[45,674,275,868],[.5,.5]),('body',[39,867,253,1006],[.5,.5]),
 ('seed-1',[376,713,481,830],[.65,.8]),('seed-2',[527,704,643,819],[.24,.83]),
 ('seed-3',[361,827,458,931],[.72,.85]),('seed-4',[487,828,588,941],[.22,.85]),
 ('seed-5',[352,911,473,1016],[.14,.9]),('seed-6',[557,905,676,1008],[.15,.5]),
])
add('sprout','sheet',[
 ('stem',[1177,730,1278,973],[.34,.96]),('leaf-left-top',[1270,750,1392,842],[.95,.95]),
 ('leaf-left-bottom',[1269,864,1417,996],[.96,.95]),
])
add('completed','sheet',[
 ('dandelion',[31,670,280,1015],[.5,.5]),('sprout',[783,700,1081,1007],[.5,.5]),
])
add('completed','wheel',[('wheel',[25,26,1203,1238],[.5,.5])])

parser=argparse.ArgumentParser();parser.add_argument('--source-root',type=Path);args=parser.parse_args()
originals=DEST/'originals';originals.mkdir(parents=True,exist_ok=True)
if args.source_root:
 for filename in NAMES.values():
  source=args.source_root/filename
  if not source.exists():raise FileNotFoundError(source)
  shutil.copy2(source,originals/filename)
images={key:Image.open(originals/name).convert('RGBA') for key,name in NAMES.items()}
manifest={'version':1,'coordinateSystem':{'width':440,'height':320,'origin':'center'},'sources':{},'assets':{}}
for key,im in images.items():
 p=originals/NAMES[key];a=np.array(im.getchannel('A'))
 manifest['sources'][key]={'file':'originals/'+NAMES[key],'width':im.width,'height':im.height,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'alphaMin':int(a.min()),'alphaMax':int(a.max())}
thumbs=[]
for name,source,box,anchor in SPECS:
 im=images[source].crop(box)
 alpha=im.getchannel('A')
 # Alpha topology, not white removal: bright watercolor highlights are left intact.
 support=alpha.point(lambda value:255 if value>=42 else 0)
 if name.startswith(('bubbles/','petals/','dandelion/seed-','sprout/')):
  core=support.filter(ImageFilter.MaxFilter(3)); arr=np.array(core); ys,xs=np.nonzero(arr)
  if len(xs):
   nearest=np.argmin((xs-im.width/2)**2+(ys-im.height/2)**2)
   ImageDraw.floodfill(core,(int(xs[nearest]),int(ys[nearest])),128)
   support=core.point(lambda value:255 if value==128 else 0)
 support=support.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(.8))
 alpha=ImageChops.multiply(alpha,support);im.putalpha(alpha)
 bbox=alpha.point(lambda value:255 if value>=2 else 0).getbbox()
 if not bbox:raise ValueError('Empty crop: '+name)
 bbox=(max(0,bbox[0]-5),max(0,bbox[1]-5),min(im.width,bbox[2]+5),min(im.height,bbox[3]+5))
 im=im.crop(bbox);raw_size=im.size
 if max(im.size)>800:im.thumbnail((800,800),Image.Resampling.LANCZOS)
 # Five pixels of actual transparent safety around every exported element.
 safe=Image.new('RGBA',(im.width+10,im.height+10));safe.paste(im,(5,5));im=safe
 path=DEST/(name+'.webp');path.parent.mkdir(parents=True,exist_ok=True)
 im.save(path,'WEBP',lossless=True,method=4)
 info={'src':'./exploration/'+name+'.webp','source':source,'sourceWidth':images[source].width,'sourceHeight':images[source].height,'sourceRect':box,'trimRect':list(bbox),'croppedWidth':raw_size[0],'croppedHeight':raw_size[1],'width':im.width,'height':im.height,'center':[round(im.width/2,3),round(im.height/2,3)],'anchor':[round(im.width*anchor[0],3),round(im.height*anchor[1],3)],'anchorNormalized':anchor,'bytes':path.stat().st_size,'alpha':True}
 manifest['assets'][name]=info
 thumbs.append((name,im.copy()))
layout=json.loads((DEST/'layout.json').read_text())
manifest['illustrations']=layout['groups']
(DEST/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
# The same metadata drives layout, image aspect ratios and the preload list.
module='// Generated by scripts/prepare-exploration-assets.py; originals are retained.\nexport const explorationAssets = '+json.dumps(manifest['assets'],ensure_ascii=False,separators=(',',':'))+';\n'
module+='export const explorationIllustrations = '+json.dumps(layout['groups'],ensure_ascii=False,separators=(',',':'))+';\n'
(ROOT/'site/year-end-exploration-assets.js').write_text(module)
urls=sorted({manifest['assets'][layer['asset']]['src'] for group in layout['groups'] for layer in group['layers']})
(ROOT/'site/year-end-exploration-preload.js').write_text('// Generated static allowlist for the existing classic Service Worker.\nself.EXPLORATION_ASSET_URLS='+json.dumps(urls)+';\n')
preview=Image.new('RGB',(1200,((len(thumbs)+7)//8)*150),'#e7e9ee');draw=ImageDraw.Draw(preview)
for i,(name,im) in enumerate(thumbs):
 im.thumbnail((140,120));x=i%8*150;y=i//8*150;preview.paste(im,(x+(140-im.width)//2,y),im);draw.text((x+2,y+123),name.split('/')[-1],fill='#253046')
qa=ROOT/'output/playwright';qa.mkdir(parents=True,exist_ok=True);preview.save(qa/'exploration-watercolor-assets.png')
print(json.dumps({'assets':len(thumbs),'runtimeBytes':sum(a['bytes'] for a in manifest['assets'].values()),'originals':len(images)},ensure_ascii=False))
