import test from 'node:test';
import assert from 'node:assert/strict';
import { explorationGroups as groups, explorationStages as stages, explorationDuration as duration, explorationLayers as layers, explorationAt, explorationFrame } from '../site/year-end-exploration-model.js';
import { hostPage, restoreHostState } from '../site/year-end-host.js';
import { hostSteps } from '../site/year-end-config.js';
import { explorationView, explorationReviewView } from '../site/year-end-exploration-view.js';

test('exploration has five contiguous groups, seven stages and a finite 12–18 second story',()=>{
  assert.equal(groups.length,5);assert.equal(stages.length,7);
  assert.deepEqual(groups.map(group=>group.stages),[[0],[1,2],[3,4],[5],[6]]);
  assert.ok(duration>=12000&&duration<=18000);
  groups.forEach((group,i)=>{
    assert.equal(group.start,i===0?0:groups[i-1].end);
    assert.equal(explorationAt(group.end-.01).group.index,i);
    assert.equal(explorationAt(group.end).group.index,Math.min(4,i+1));
    assert.equal(explorationFrame(group.end,group).state,'settled');
  });
  assert.equal(explorationAt(duration).complete,true);
  assert.equal(explorationAt(duration+60000).state,'settled');
});

test('both paired groups finish both actions before fading; their diagrams remain one group',()=>{
  for(const group of [groups[1],groups[2]]){
    const firstEnd=group.start+group.entering+group.actions[0];
    const first=explorationFrame(firstEnd-.01,group),second=explorationFrame(firstEnd+.01,group);
    assert.equal(first.stage,group.stages[0]);assert.equal(second.stage,group.stages[1]);
    assert.equal(first.state,'evolving');assert.equal(second.state,'evolving');
    assert.ok(first.actions[0]>.999);assert.equal(first.actions[1],0);
    assert.equal(second.actions[0],1);assert.ok(second.actions[1]>0);
    const hold=group.end-group.fading-group.holding;
    assert.equal(explorationFrame(hold,group).state,'holding');
    assert.equal(explorationFrame(hold,group).fading,0);
    assert.deepEqual(explorationFrame(hold,group).actions,[1,1]);
    assert.equal(explorationFrame(group.end-group.fading,group).state,'fading');
  }
});

test('all drawings progress through the same lifecycle without overlapping main groups',()=>{
  for(let time=0;time<=duration;time+=17){
    const frames=groups.map(group=>explorationFrame(time,group));
    const active=frames.filter(frame=>!['waiting','settled'].includes(frame.state));
    assert.ok(active.length<=1);
    for(const frame of frames){
      assert.ok(frame.entering>=0&&frame.entering<=1);
      assert.ok(frame.fading>=0&&frame.fading<=1);
      if(frame.state==='fading')assert.ok(frame.actions.every(progress=>progress===1));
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
  assert.equal(ids[ids.indexOf('exploration')+1],'seasons');
  assert.equal(ids.at(-2),'exploration-review');assert.equal(ids.at(-1),'journal');
  const view=explorationView();
  assert.equal((view.match(/data-echo-figure=/g)||[]).length,5);
  assert.equal((view.match(/data-echo-memory=/g)||[]).length,5);
  assert.equal((view.match(/data-echo-label=/g)||[]).length,7);
  assert.ok(view.indexOf('data-echo-rhythm')<view.indexOf('data-echo-docks'));
  for(const stage of stages)assert.ok(view.includes(stage.description));
  assert.doesNotMatch(view,/<canvas|<img|<image|经验的重构|意义的探索|觉察的内化/);
  const review=explorationReviewView();
  for(const layer of layers){assert.ok(review.includes(layer.description));assert.ok(review.includes(layer.intention));assert.ok(review.includes(layer.stages));}
  assert.equal((review.match(/<h3>设计用意<\/h3>/g)||[]).length,3);
  assert.doesNotMatch(review,/<details|data-echo-path/);
});
