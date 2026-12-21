import test from 'node:test';
import assert from 'node:assert/strict';
import { newDraft, migrateDraft, record } from '../site/year-end-store.js';
import { participantSections, participantSteps, participantPageKey, participantMoveTarget } from '../site/year-end-participant-config.js';
import { participantJournalData, participantLegacyRecords, removeParticipantPhoto } from '../site/year-end-participant-model.js';
import { stepView, shell, collectionView, journalData, journalView, welcome } from '../site/year-end-view.js';
import { participantGestureAtEdge } from '../site/year-end-participant-navigation.js';
import { hostGroups } from '../site/year-end-host-config.js';
import { dimensions, availableSteps } from '../site/year-end-config.js';
const rec=(memo='',photoIds=[])=>({memo,photoIds});
const legacy=records=>({key:'legacy',mode:'participant',schemaVersion:1,currentStepId:'07',started:true,records,selectedCards:{},drawnCards:{},composition:[],extra:{keep:'原样'}});

test('fresh participant has six blank optional dimension names, six memo pages and one collection page',()=>{
 const draft=newDraft('participant');assert.equal(draft.participantMemoVersion,3);assert.deepEqual(draft.participantDimensionNames,Array(6).fill(''));assert.deepEqual(participantSteps.map(s=>s.id),['01','02','03','04','05','06','collection']);
 assert.deepEqual(participantSections.map(s=>s.fields.length),[3,1,7,3,1,1]);assert.equal(availableSteps('public').at(-1).id,'07');
 for(const section of participantSections){draft.currentStepId=section.id;const html=stepView(draft,'participant',{}),page=shell(draft,'participant',html,{view:'step'});assert.equal((html.match(/<textarea/g)||[]).length,section.id==='03'?6:section.id==='04'?1:section.fields.length);assert.doesNotMatch(page,/ye-sidebar|data-ye-step=|<details|<canvas|任选提问|重构场景|图像重组/);}
});
test('old fixed dimensions and original Unicode records migrate additively and idempotently',()=>{
 const source=legacy(Object.fromEntries(dimensions.map((d,i)=>['wheel-'+d.id,rec('旧维度 '+i+'\n日本語 😀\n')])));source.records['wheel-body'].name='原来的自定义名称';const original=structuredClone(source);
 const migrated=migrateDraft(source,'participant');assert.deepEqual(source,original);assert.equal(migrated.currentStepId,'collection');assert.deepEqual(migrated.participantDimensionNames,['原来的自定义名称',...dimensions.slice(1).map(d=>d.title)]);assert.deepEqual(migrated.extra,source.extra);
 for(const d of dimensions)assert.equal(migrated.records['wheel-'+d.id].memo,source.records['wheel-'+d.id].memo);
 assert.deepEqual(migrateDraft(migrated,'participant'),migrated);assert.throws(()=>migrateDraft({...migrated,participantMemoVersion:99},'participant'),/较新版本/);
});
test('legacy photos aggregate by main section without dropping overflow or original references',()=>{
 const source=legacy({'season-spring':rec('春',['s1','s2']), 'season-summer':rec('夏',['s3']), 'seasons-overall':rec('补充',['s4']), 'wheel-body':rec('维度',['w1']), 'wheel-overall':rec('', ['w2','w3']), 'paper':rec('纸本',['paper']), 'arrival':rec('诗歌卡',['poem'])});
 const migrated=migrateDraft(source,'participant');assert.deepEqual(migrated.records['participant-photos-02'].photoIds,['s1','s2','s3','s4']);assert.deepEqual(migrated.records['participant-photos-03'].photoIds,['w1','w2','w3']);assert.deepEqual(migrated.records['season-spring'].photoIds,['s1','s2']);assert.deepEqual(migrated.records['participant-photos-06'].photoIds,['paper']);
 const html=collectionView(migrated);assert.match(html,/保留了旧版的4张照片/);assert.doesNotMatch(html,/data-ye-import="participant-photos-02"/);assert.equal((html.match(/data-yp-section=/g)||[]).length,6);
 const exported=participantJournalData(migrated);for(const id of ['s1','s2','s3','s4','w1','w2','w3','paper','poem'])assert.equal(exported.records.flatMap(r=>r.photoIds).filter(p=>p===id).length,1);
});
test('old poem, closing and unrecognized content remain editable history and exportable',()=>{
 const migrated=migrateDraft(legacy({arrival:rec('入场诗句'),closing:rec('最后的感受'),paper:rec('整页补充'),unknown:rec('不丢失的未知记录')}),'participant');
 const history=participantLegacyRecords(migrated,'01');assert.deepEqual(history.map(r=>r.memo),['入场诗句','最后的感受']);const data=journalData(migrated);for(const text of ['入场诗句','最后的感受','整页补充','不丢失的未知记录'])assert.ok(data.records.some(record=>record.memo===text));
 assert.ok(!participantSteps.some(step=>step.id==='07'));assert.match(collectionView(migrated),/保留的旧记录/);
});
test('old separated writing and future text merge with original headings and line breaks once',()=>{
 const migrated=migrateDraft(legacy({writing:rec('原始\n正文\n'),'writing-0':{...rec('第一段\n\n结束'),title:'发生了什么'},'writing-1':rec('另一段'),'future-one':rec('未来原文')}),'participant');
 assert.ok(migrated.records.writing.memo.startsWith('原始\n正文\n\n\n发生了什么\n第一段\n\n结束'));assert.equal(migrated.records['writing-0'].memo,'第一段\n\n结束');assert.ok(migrated.records.future.memo.includes('未来原文'));assert.deepEqual(migrateDraft(migrated,'participant'),migrated);
 assert.equal(participantJournalData(migrated).records.filter(record=>record.memo.includes('第一段')).length,1);
});
test('collection and active pages read the same Memo and dimension-name fields without trimming',()=>{
 const draft=newDraft('participant');record(draft,'year-review').memo='春天\n\n保留最后空行\n';draft.participantDimensionNames[0]='可以清空的名称';record(draft,'wheel-body').memo='多张实体图卡的记录';
 draft.currentStepId='02';assert.ok(stepView(draft,'participant',{}).includes('春天\n\n保留最后空行\n'));assert.ok(collectionView(draft).includes('春天\n\n保留最后空行\n'));
 draft.participantDimensionNames[0]='';record(draft,'year-review').memo='整理页的修改\n';draft.currentStepId='03';assert.match(stepView(draft,'participant',{}),/value="" placeholder=""/);assert.equal(participantJournalData(draft).sections[2].records[0].name,'');assert.equal(participantJournalData(draft).sections[1].records[0].memo,'整理页的修改\n');
});
test('deleting a migrated photo clears its old references without resurrecting it or deleting a shared blob',()=>{
 const draft=migrateDraft(legacy({'season-spring':rec('', ['shared','spring']),writing:rec('', ['shared'])}),'participant');
 assert.equal(removeParticipantPhoto(draft,'participant-photos-02','shared'),false);assert.deepEqual(draft.records['season-spring'].photoIds,['spring']);assert.deepEqual(migrateDraft(draft,'participant').records['participant-photos-02'].photoIds,['spring']);
 assert.equal(removeParticipantPhoto(draft,'participant-photos-05','shared'),true);
});
test('fresh six-section export preserves blank names, all Memos, photos and stored old composition',()=>{
 const draft=newDraft('participant');for(const section of participantSections){for(const field of section.fields)record(draft,field.slot).memo=field.slot+'\n完整原文';record(draft,section.photoSlot).photoIds=[section.id+'a',section.id+'b'];}
 draft.participantDimensionNames[2]='日本語の名前😀';draft.composition=[{cardId:'reflection-01',x:.2,y:.4,rotation:8,scale:.3,zIndex:1}];const data=participantJournalData(draft);assert.equal(data.sections.length,6);assert.equal(data.records.filter(r=>r.memo).length,16);assert.equal(data.records.flatMap(r=>r.photoIds).length,12);assert.equal(data.sections[2].records[0].name,'');assert.equal(data.sections[2].records[2].title,'日本語の名前😀');assert.deepEqual(data.composition,draft.composition);
});

test('participant uses Host titles, quiet accents and local photo actions without a settings directory',()=>{
 const draft=newDraft('participant');draft.started=true;
 for(const section of participantSections){draft.currentStepId=section.id;const html=stepView(draft,'participant',{}),page=shell(draft,'participant',html,{view:'step'});assert.ok(page.includes({'02':'回望这一年','03':'图卡联想：听见故事里的自己','04':'生命之轮：看见更多的自己'}[section.id]??hostGroups.find(group=>group.id===section.id).title));assert.match(page,new RegExp('yp-tone-'+section.id));assert.doesNotMatch(page,/data-ye-action="settings"|data-ye-action="clear-all"|data-ye-action="previous"|data-ye-action="next"|ye-step-number/);assert.equal((html.match(/data-ye-import=/g)||[]).length,2);assert.ok(html.indexOf('yp-step-photos')>html.lastIndexOf('</textarea>'));}
 draft.currentStepId='collection';const html=collectionView(draft),page=shell(draft,'participant',html,{view:'step'});assert.match(page,/yp-brand-title">整理我的年度手帐/);assert.doesNotMatch(page,/清除所有数据|data-ye-action="offline"|记录仅保存在此设备/);const preview=shell(draft,'participant',journalView(draft),{view:'journal'});assert.match(preview,/我的年度梳理手帐/);assert.equal((preview.match(/data-ye-action="clear-all"/g)||[]).length,1);assert.doesNotMatch(page,/data-ye-action="previous"|data-ye-action="next"/);assert.doesNotMatch(html,/<label[^>]*>自由书写<|<label[^>]*>新年期待</);assert.equal((html.match(/yp-photo-add-compact/g)||[]).length,6);assert.equal((html.match(/class="yp-dimension-example"/g)||[]).length,1);assert.doesNotMatch(html,/<small class="yp-dimension-example"/);
});
test('participant swipe boundaries preserve normal long-page scrolling in both directions',()=>{
 assert.equal(participantGestureAtEdge(1,{top:0,height:1500,viewport:667}),false);
 assert.equal(participantGestureAtEdge(-1,{top:500,height:1500,viewport:667}),false);
 assert.equal(participantGestureAtEdge(1,{top:833,height:1500,viewport:667}),true);
 assert.equal(participantGestureAtEdge(-1,{top:0,height:1500,viewport:667}),true);
 assert.equal(participantGestureAtEdge(1,{top:0,height:667,viewport:667}),true);
});

test('participant welcome offers a bottom swipe cue and readable privacy paragraphs without offline controls',()=>{
 const draft=newDraft('participant'),html=welcome('participant'),page=shell(draft,'participant',html,{view:'step'});
 assert.match(page,/向下滑动开始/);assert.match(page,/yp-start-cue/);assert.match(page,/data-ye-action="home"/);assert.ok((html.match(/<br>/g)||[]).length>=4);assert.doesNotMatch(page,/打开我的记录|data-ye-action="offline"|记录仅保存在此设备|清除所有数据/);
});

test('participant moves through wheel and story stages in both directions and restores their position',()=>{
 const draft=newDraft('participant');draft.started=true;draft.currentStepId='03';
 let next=participantMoveTarget(draft,1);assert.equal(next.key,'03-reflection');draft.currentSubStepId=next.sub;assert.equal(participantPageKey(migrateDraft(draft,'participant')),'03-reflection');assert.equal(participantMoveTarget(draft,-1).key,'03');assert.equal(participantMoveTarget(draft,1).key,'04');
 draft.currentStepId='04';draft.currentSubStepId='participant:story-1';assert.equal(participantPageKey(migrateDraft(draft,'participant')),'04-1');assert.equal(participantMoveTarget(draft,-1).key,'04');assert.equal(participantMoveTarget(draft,1).key,'04-2');
 draft.currentSubStepId='participant:story-2';assert.equal(participantMoveTarget(draft,1).key,'05');draft.currentSubStepId='unknown';assert.equal(migrateDraft(draft,'participant').currentSubStepId,'0');
});
test('wheel reflection condenses only nonempty prior content without reference inputs',()=>{
 const draft=newDraft('participant');draft.started=true;draft.currentStepId='03';draft.currentSubStepId='participant:wheel-reflection';draft.participantDimensionNames[0]='关系';record(draft,'wheel-body').memo='保留的参考';record(draft,'wheel-work').memo='仅Memo，没有名称';draft.participantDimensionNames[2]='仅有名称';record(draft,'wheel-daily').memo='  ';
 const html=stepView(draft,'participant',{});assert.equal((html.match(/<textarea/g)||[]).length,1);assert.equal((html.match(/data-yp-reference-slot=/g)||[]).length,3);assert.doesNotMatch(html,/data-ye-participant-dimension|data-yp-reference-slot="wheel-daily"|data-yp-reference-slot="wheel-inner"/);assert.match(html,/回看自己的生命之轮，此刻的你想到了什么？/);assert.match(html,/data-ye-memo="wheel-overall"/);
 const empty=newDraft('participant');empty.currentStepId='03';empty.currentSubStepId='participant:wheel-reflection';assert.doesNotMatch(stepView(empty,'participant',{}),/data-yp-reference/);
 record(draft,'participant-photos-03').photoIds=['kept-photo'];const photo=stepView(draft,'participant',{});assert.match(photo,/yp-reference-photo/);assert.match(photo,/data-ye-photo-image="kept-photo"/);assert.doesNotMatch(photo,/data-yp-reference-slot=/);
});
test('three story stages progressively reveal one Memo and read-only filled history',()=>{
 const draft=newDraft('participant');draft.currentStepId='04';record(draft,'scene-0').memo='原有故事';record(draft,'scene-1').memo='未知的变化';
 for(const [index,sub] of ['0','participant:story-1','participant:story-2'].entries()){draft.currentSubStepId=sub;const html=stepView(draft,'participant',{});assert.equal((html.match(/<textarea/g)||[]).length,1);assert.match(html,new RegExp('data-ye-memo="scene-'+index+'"'));assert.equal((html.match(/data-yp-reference-slot=/g)||[]).length,index);}
 assert.equal(journalData(draft).sections[3].records.length,3);assert.equal(journalData(draft).sections[2].records.at(-1).title,'回看自己的生命之轮，此刻的你想到了什么？');
});

test('annual review merges old season Memos once without disturbing v2 photos, names or stage positions',()=>{
 const source={...newDraft('participant'),participantMemoVersion:2,currentStepId:'04',currentSubStepId:'participant:story-2',records:{'season-spring':rec('春天原文\n'), 'season-summer':rec('夏天\n\n段落'),'season-autumn':rec('秋天'),'season-winter':rec('冬天'),'seasons-overall':rec('整体补充'),'year-review':rec('已有年度记录'),'participant-photos-02':rec('', ['b','a']),'writing-0':rec('已合并的文字'),writing:rec('已合并的文字')},participantMergedSlots:['writing-0']};
 const migrated=migrateDraft(source,'participant');assert.equal(migrated.records['year-review'].memo,'已有年度记录\n\n春天原文\n\n\n夏天\n\n段落\n\n秋天\n\n冬天\n\n整体补充');assert.deepEqual(migrated.records['participant-photos-02'].photoIds,['b','a']);assert.deepEqual(migrated.participantDimensionNames,Array(6).fill(''));assert.equal(migrated.currentSubStepId,'participant:story-2');assert.equal(migrated.records.writing.memo,'已合并的文字');assert.deepEqual(migrateDraft(migrated,'participant'),migrated);assert.equal(source.records['season-spring'].memo,'春天原文\n');
 const cleared=structuredClone(migrated);cleared.records['year-review'].memo='';assert.equal(migrateDraft(cleared,'participant').records['year-review'].memo,'');const html=collectionView(migrated);assert.equal((html.match(/data-ye-memo="year-review"/g)||[]).length,1);assert.doesNotMatch(html,/data-ye-memo="season-/);const records=participantJournalData(migrated).sections[1].records;assert.equal(records.length,1);assert.equal(records[0].id,'year-review');
 migrated.currentStepId='02';const view=stepView(migrated,'participant',{});assert.equal((view.match(/<textarea/g)||[]).length,1);assert.doesNotMatch(view,/yp-season-dot|<label[^>]*>春|<label[^>]*>夏/);
});
