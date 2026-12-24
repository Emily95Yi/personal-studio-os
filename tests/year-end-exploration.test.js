import test from 'node:test';
import assert from 'node:assert/strict';
import { explorationGroups as groups, explorationStages as stages, explorationDuration as duration, explorationLayers as layers, explorationAt, explorationFrame } from '../site/year-end-exploration-model.js';
import { hostPage, restoreHostState } from '../site/year-end-host.js';
import { hostSteps } from '../site/year-end-config.js';
import { readFileSync, existsSync } from 'node:fs';
import { explorationAssets, explorationIllustrations } from '../site/year-end-exploration-assets.js';
import { explorationArt, explorationAssetUrls, paintExplorationArt } from '../site/year-end-exploration-art.js';
import { explorationView, explorationReviewView } from '../site/year-end-exploration-view.js';

test('exploration has five contiguous groups, eight stages and a reading interval for every caption',()=>{
  assert.equal(groups.length,5);assert.equal(stages.length,8);
  assert.deepEqual(groups.map(group=>group.stages),[[0],[1,2],[3,4],[5],[6,7]]);
  assert.equal(duration,54160);
  for(const group of groups){
    let start=group.start+group.entering;
    group.stages.forEach((stage,i)=>{
      const minimum=4575;
      assert.equal(explorationAt(start).stage,stage);
      assert.equal(explorationAt(start+minimum-1).stage,stage);
      assert.ok(group.actions[i]>=minimum);
      start+=group.actions[i];
    });
  }
  groups.forEach((group,i)=>{
    assert.equal(group.start,i===0?0:groups[i-1].end);
    assert.equal(explorationAt(group.end-.01).group.index,i);
    assert.equal(explorationAt(group.end).group.index,Math.min(4,i+1));
    assert.equal(explorationFrame(group.end,group).state,'settled');
  });
  assert.equal(explorationAt(duration).complete,true);
  assert.equal(explorationAt(duration+60000).state,'settled');
});

test('both paired groups finish both actions before docking; their diagrams remain one group',()=>{
  for(const group of [groups[1],groups[2],groups[4]]){
    const firstEnd=group.start+group.entering+group.actions[0];
    const first=explorationFrame(firstEnd-.01,group),second=explorationFrame(firstEnd+.01,group);
    assert.equal(first.stage,group.stages[0]);assert.equal(second.stage,group.stages[1]);
    assert.equal(first.state,'evolving');assert.equal(second.state,'evolving');
    assert.ok(first.actions[0]>.999);assert.equal(first.actions[1],0);
    assert.equal(second.actions[0],1);assert.ok(second.actions[1]>0);
    const hold=group.end-group.docking-group.holding;
    assert.equal(explorationFrame(hold,group).state,'holding');
    assert.equal(explorationFrame(hold,group).docking,0);
    assert.deepEqual(explorationFrame(hold,group).actions,[1,1]);
    assert.equal(explorationFrame(group.end-group.docking,group).state,'docking');
  }
});

test('all drawings progress through the same lifecycle without overlapping main groups',()=>{
  for(let time=0;time<=duration;time+=17){
    const frames=groups.map(group=>explorationFrame(time,group));
    const active=frames.filter(frame=>!['waiting','settled'].includes(frame.state));
    assert.ok(active.length<=1);
    for(const frame of frames){
      assert.ok(frame.entering>=0&&frame.entering<=1);
      assert.ok(frame.docking>=0&&frame.docking<=1);
      if(frame.state==='docking')assert.ok(frame.actions.every(progress=>progress===1));
    }
  }
});

test('animation and design review are independent pages in the intended presentation order',()=>{
  const meet=hostPage({currentStepId:'meet'});
  assert.doesNotMatch(meet,/data-echo-path|echo-recap/);
  for(const prompt of ['怎样称呼你？','此刻的你是什么样的？','你带着怎样的期待来到这里？'])assert.ok(meet.includes(prompt));
  for(const id of ['welcome','sense','draw','seasons','wheel-define','writing','closing','journal'])assert.ok(!hostPage({...restoreHostState(),currentStepId:id}).includes('data-echo-path'));
  const ids=hostSteps.map(step=>step.id);
  assert.equal(ids[ids.indexOf('meet')+1],'exploration');
  assert.deepEqual(ids.slice(ids.indexOf('exploration'),ids.indexOf('seasons')+1),['exploration','projective-cards','seasons']);
  const guide=hostPage({currentStepId:'projective-cards'});
  assert.equal((guide.match(/<dt>/g)??[]).length,5);
  assert.match(guide,/year-end-projective-cards.png/);
  assert.equal(ids.at(-2),'closing');assert.equal(ids.at(-1),'journal');
  const view=explorationView();
  assert.equal((view.match(/data-echo-figure=/g)||[]).length,5);
  assert.equal((view.match(/data-echo-dock=/g)||[]).length,5);
  assert.doesNotMatch(view,/data-echo-label|echo-heading|点选下方插画|data-echo-toggle-label|五组插画 · 八个阶段/);
  assert.match(view,/data-echo-name/);
  assert.doesNotMatch(view,/data-echo-number/);
  assert.deepEqual([...new Set(stages.map(stage=>stage.title))],['感知此刻：在年末与自己相遇','回望2026：打捞记忆碎片','图卡联想：让故事自由生长','生命之轮：看见生活的全貌','内在回声：与自己慢慢对话','心之所向：写给未来的自己','一期一会：为此刻的相遇留下祝福']);
  assert.ok(view.indexOf('data-echo-rhythm')<view.indexOf('data-echo-docks'));
  for(const stage of stages)assert.ok(view.includes(stage.description));
  assert.doesNotMatch(view,/<canvas|经验的重构|意义的探索|觉察的内化/);
  const review=explorationReviewView();
  for(const layer of layers){assert.ok(review.includes(layer.description));assert.ok(review.includes(layer.intention));assert.ok(review.includes(layer.stages));}
  assert.equal((review.match(/<h3>设计用意<\/h3>/g)||[]).length,3);
  assert.doesNotMatch(review,/<details|data-echo-path/);
});

test('every primary illustration layer is an alpha watercolor image with a recorded source and anchor',()=>{
  assert.equal(explorationIllustrations.length,5);
  for(const [index,group] of explorationIllustrations.entries()){
    const html=explorationArt([0,2,1,3,4][index],'test');
    assert.equal((html.match(/<image /g)||[]).length,group.layers.length);
    assert.doesNotMatch(html,/<path|<circle|<ellipse|<canvas/);
    for(const layer of group.layers){
      const asset=explorationAssets[layer.asset];assert.ok(asset);
      assert.ok(asset.alpha&&asset.width>0&&asset.height>0);
      assert.equal(asset.sourceRect.length,4);assert.equal(asset.center.length,2);assert.equal(asset.anchor.length,2);
      assert.equal(layer.pose.length,3);assert.ok(layer.width>0);
      assert.ok(existsSync(new URL('../site/'+asset.src.slice(2),import.meta.url)));
    }
  }
  const cards=explorationIllustrations[2].layers;assert.deepEqual(cards.map(layer=>layer.sequence).sort(),[0,1,2]);
  assert.equal(explorationIllustrations[1].layers.filter(layer=>layer.role==='petal').length,6);
  assert.ok(explorationIllustrations[4].layers.some(layer=>layer.role==='stem'));
  assert.ok(explorationIllustrations[4].layers.filter(layer=>layer.role==='seed').length>=5);
  const preload=readFileSync(new URL('../site/year-end-exploration-preload.js',import.meta.url),'utf8');
  for(const url of explorationAssetUrls)assert.ok(preload.includes(url));
});


test('the flower stays rooted and only the sprout remains after the seed lands',()=>{
  const attributes=()=>({setAttribute(key,value){this[key]=value;}});
  const layers=explorationIllustrations[4].layers.map(spec=>({spec,node:attributes(),clip:attributes(),size:{height:100,y:0}}));
  const paint=(first,second,docking=0)=>paintExplorationArt({index:4,layers},{actions:[first,second],elapsed:1000,entering:1,docking},{still:true});
  const layer=id=>layers.find(item=>item.spec.id===id).node;
  paint(0,0);
  const start=layer('dandelion-body').transform;
  paint(.6,0);
  assert.equal(layer('dandelion-body').transform,start);
  paint(1,.43);
  assert.match(layer('seed-3').transform,/translate\(0 107\)/);
  assert.equal(layer('seed-3').opacity,'1');
  assert.equal(layer('sprout-stem').opacity,'0');
  paint(1,1);
  for(const {spec,node} of layers)assert.equal(node.opacity,['stem','leaf'].includes(spec.role)?'1':'0');
  paint(1,1,1);
  assert.equal(layer('dandelion-body').opacity,'1');
  assert.equal(layer('dandelion-head').opacity,'1');
  assert.equal(layer('sprout-stem').opacity,'1');
});
