import { participantShell, participantWelcome, participantStepView, participantCollectionView, participantJournalView } from './year-end-participant-view.js';
import { participantJournalData } from './year-end-participant-model.js';
import { hostShell, hostPage } from './year-end-host.js';
import { escapeHtml as esc } from './html.js';
import { eventConfig, availableSteps, experienceHref, seasons, dimensions, compositionStages, writingGroups, deck, recordSlots } from './year-end-config.js';
export const button = (label, action, extra = '') => `<button type="button" data-ye-action="${action}" ${extra}>${label}</button>`;
const text = value => esc(value ?? '').replaceAll('\n', '<br>');
const list = rows => '<ol class="ye-questions">' + rows.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>';
export function publicExperienceList(config = eventConfig) {
  return '<section class="tk-about"><p class="tk-eyebrow">PLAY & EXPLORE</p><h1>互动</h1><p>留一点空间，和自己相遇。</p>' +
    (config.publicEntryEnabled && config.deckReady ? `<a class="ye-public-card" href="${experienceHref()}"><span>2026 年度梳理</span><h2>留一点时间给自己</h2><p>投射图卡 × 自由书写 × 自我对话</p><span>进入体验 ↗</span></a>` : '<span class="tk-empty-note">新的互动体验，正在慢慢准备。</span>') + '</section>';
}
export function envelope() { return '<svg class="ye-envelope" viewBox="0 0 360 240" fill="none" aria-hidden="true"><g stroke="#a9cbdc" stroke-width="2"><path d="m61 94 121-70 120 70v118H61z"/><path d="m61 94 120 81L302 94M61 212l98-75m143 75-97-75"/><path d="M88 109V64h187v45"/></g></svg>'; }
export function seasonArt(active, clickable = true) {
  return `<div class="ye-season-art">${seasons.map(s => `<${clickable ? 'button type="button"' : 'div'} class="ye-season ye-${s.id}${active === s.id ? ' is-selected' : ''}" ${clickable ? `data-ye-season="${s.id}" aria-pressed="${active === s.id}"` : ''}><span>${s.title}</span><small>${{spring:'SPRING',summer:'SUMMER',autumn:'AUTUMN',winter:'WINTER'}[s.id]}</small></${clickable ? 'button' : 'div'}>`).join('')}<span class="ye-season-center" aria-hidden="true">2026</span></div>`;
}
export function wheelArt(active, clickable = true) {
  return `<svg class="ye-wheel" viewBox="0 0 400 400" role="group" aria-label="生命之轮的六个生活维度">${dimensions.map((d, i) => {
    const a = (-90 + i * 60) * Math.PI / 180, b = a + Math.PI / 3, m = a + Math.PI / 6;
    const x = 200 + Math.cos(a) * 187, y = 200 + Math.sin(a) * 187, xx = 200 + Math.cos(b) * 187, yy = 200 + Math.sin(b) * 187;
    return `<g ${clickable ? `data-ye-dimension="${d.id}" tabindex="0" role="button" aria-pressed="${active === d.id}" aria-label="${d.title}"` : ''} class="${active === d.id ? 'is-selected' : ''}"><path d="M200 200 L${x} ${y} A187 187 0 0 1 ${xx} ${yy} Z" fill="${d.color}" stroke="white" stroke-width="5"/><text x="${200 + Math.cos(m) * 122}" y="${204 + Math.sin(m) * 122}" text-anchor="middle">${d.title}</text></g>`;
  }).join('')}<circle cx="200" cy="200" r="32" fill="#fffdf9"/><text x="200" y="204" text-anchor="middle" class="ye-wheel-year">2026</text></svg>`;
}
export function collageArt() { return '<div class="ye-collage-art" aria-hidden="true"><span></span><span></span><span></span></div>'; }
export function cardImage(cardId, className = '', thumbnail = false) {
  const card = deck.cards.find(c => c.cardId === cardId);
  return card ? `<img class="ye-card-image ${className}" src="${esc(thumbnail ? card.thumbnailSrc ?? card.src : card.src)}" loading="lazy" decoding="async" alt="${card.placeholder ? '开发占位图卡 ' : '图卡 '}${esc(card.cardId)}" draggable="false">` : '';
}
export function compositionView(items, editable = false, selected = 0) {
  return `<div class="ye-composition${editable ? ' is-editable' : ''}" data-ye-canvas aria-label="图卡构图区域">${items.map((c, i) => `<${editable ? 'button type="button"' : 'div'} class="ye-composed-card${i === selected ? ' is-selected' : ''}" data-ye-composed="${i}"  ${editable ? 'aria-label="移动第' + (i + 1) + '张图卡；可用方向键微调"' : ''}>${cardImage(c.cardId)}</${editable ? 'button' : 'div'}>`).join('')}${!items.length ? '<span class="ye-canvas-hint">把图像放在这里，也可以留白。</span>' : ''}</div>`;
}
export function optionalPrompts(rows, label = '任选提问', open = false) {
  return rows?.length ? `<details class="ye-disclosure"${open ? ' open' : ''}><summary>${label}<span>＋</span></summary>${list(rows)}</details>` : '';
}
export function memoEditor(draft, slot, title = '随手记', options = {}) {
  const rec = draft.records[slot] ?? { memo: '', photoIds: [] };
  return `<section class="ye-memo" data-ye-record="${slot}"><div class="ye-memo-heading"><label for="ye-memo-${slot}">${esc(title)}</label>${button('清空文字', 'clear-memo', `data-slot="${slot}" class="ye-text-button"`)}</div><textarea id="ye-memo-${slot}" data-ye-memo="${slot}" rows="${slot === 'writing' ? 12 : 5}" placeholder="${options.placeholder ?? '留下一些片段、关键词或感受……'}">${esc(rec.memo)}</textarea><div class="ye-photo-list">${rec.photoIds.map((id, i) => `<div class="ye-photo-tile"><button type="button" data-ye-photo="${id}" aria-label="放大照片 ${i + 1}"><img data-ye-photo-image="${id}" alt="本机照片 ${i + 1}"></button><div>${button('编辑', 'edit-photo', `data-photo="${id}"`)}${button('←', 'move-photo', `data-photo="${id}" data-slot="${slot}" data-direction="-1" aria-label="照片前移" ${i === 0 ? 'disabled' : ''}`)}${button('→', 'move-photo', `data-photo="${id}" data-slot="${slot}" data-direction="1" aria-label="照片后移" ${i === rec.photoIds.length - 1 ? 'disabled' : ''}`)}${button('删除', 'delete-photo', `data-photo="${id}" data-slot="${slot}"`)}</div></div>`).join('')}</div><div class="ye-memo-foot"><label class="ye-photo-add">＋ 添加照片<input type="file" accept="image/*,.heic,.heif" multiple data-ye-import="${slot}"></label><label class="ye-text-button">拍照<input type="file" accept="image/*" capture="environment" data-ye-import="${slot}"></label><span>文字与照片均可留白</span></div></section>`;
}
export function shell(draft, mode, content, state) {
  if (mode === 'host') return hostShell(draft, content);
  if (mode === 'participant') return participantShell(draft,content,state);
  const host = mode === 'host', title = mode === 'public' ? '线上自助体验' : host ? '主持人投屏' : '现场随手记';
  return `<div class="ye-shell${host ? ' ye-host' : ''}" data-ye-root><header class="ye-header"><a href="#/public/yiqiyihui" aria-label="一期一会首页"><img src="./yiqiyihui-web-logo-dark.svg" alt="一期一会 inTokyo" width="90" height="47"></a><span class="ye-mode">${title}</span><div class="ye-header-actions">${host ? button('参加者入口 ↗', 'qr') + button('全屏', 'fullscreen') : button('我的手帐', 'journal')}${button('···', 'settings', 'aria-label="隐私、离线与清除记录"')}</div></header><div class="ye-layout">${draft.started ? `<aside class="ye-sidebar"><p class="ye-eyebrow">A LITTLE TIME FOR YOURSELF</p><a href="${experienceHref(mode)}" data-ye-action="home" class="ye-sidebar-title">留一点时间<br>给自己</a><nav aria-label="活动环节">${availableSteps(mode).map(s => `<button type="button" data-ye-step="${s.id}" ${draft.currentStepId === s.id && state.view === 'step' ? 'aria-current="step"' : ''}><span>${s.id}</span>${esc(mode === 'public' ? s.publicTitle ?? s.title : s.title)}</button>`).join('')}${!host ? `<hr>${mode === 'participant' ? button('整理我的手帐', 'collection') : ''}${button('查看我的手帐 ↗', 'journal')}` : ''}</nav><p class="ye-sidebar-note">感知 → 回望<br>想象与倾听 → 期待</p></aside>` : ''}<main id="main" class="ye-main" tabindex="-1">${content}</main></div><footer class="ye-footer"><span>此时，此地。留一点时间给自己。</span>${!host ? '<span role="status" data-ye-save>本机记录</span>' : '<span>方向键切换 · F 全屏 · Q 参加者入口</span>'}</footer><p class="ye-toast" role="status" hidden data-ye-toast></p><dialog class="ye-dialog" data-ye-dialog></dialog></div>`;
}
export function welcome(mode) {
  if(mode==='participant')return participantWelcome(privacyText);
  return `<section class="ye-welcome"><div class="ye-welcome-copy"><p class="ye-eyebrow">一期一会 inTokyo · 2026 年度梳理</p><h1>留一点时间<br>给<span>自己</span></h1><p class="ye-welcome-tagline">把这一年，慢慢捡起来。<br>也给将来的自己，留一封信。</p><p class="ye-welcome-tools">投射图卡 × 自由书写 × 自我对话</p>${button(mode === 'host' ? '开始投屏 →' : mode === 'public' ? '开始这段体验 →' : '打开我的记录 →', 'start', 'class="ye-primary"')}<p class="ye-welcome-hint">${mode === 'host' ? '流程与参加者手机独立切换。' : '按自己的节奏。可以跳过，可以停留，也可以只写一点点。'}</p>${mode !== 'host' ? `<details class="ye-privacy" open><summary>只留在你这里</summary><p>${privacyText}</p></details>` : `<a class="ye-text-button" href="${experienceHref('participant')}" target="_blank" rel="noopener">打开参加者记录页面 ↗</a>`}</div><div class="ye-welcome-art">${seasonArt(null, false)}<span class="ye-art-caption">SOME MOMENTS ARE WORTH KEEPING.</span><div class="ye-welcome-envelope">${envelope()}<span>2026 → 2027</span></div></div></section>`;
}
export const privacyText = '你的文字、照片及体验记录仅保存在当前设备的浏览器中，不会发送至服务器，主持人也无法查看。关闭页面后，你通常可以再次进入并继续整理。建议完成后及时导出手帐，以免浏览器清理数据造成丢失。你可以随时清除本次体验的全部个人记录。';
export function stepHeading(step, mode, sub = '') {
  return `<header class="ye-step-heading"><p class="ye-eyebrow">${esc(step.subtitle)}${sub ? ' / ' + esc(sub) : ''}</p><div><span class="ye-step-number">${step.id}</span><h1>${esc(mode === 'public' ? step.publicTitle ?? step.title : step.title)}</h1></div></header>`;
}
export function question(prompt, intro) { return (prompt ? `<p class="ye-main-question">${esc(prompt)}</p>` : '') + (intro ? `<p class="ye-intro">${text(intro)}</p>` : ''); }
export function stepView(draft, mode, state) {
  if (mode === 'host') return hostPage(draft);
  if (mode === 'participant') return participantStepView(draft);
  const step = availableSteps(mode).find(s => s.id === draft.currentStepId) ?? availableSteps(mode)[0];
  const pub = mode === 'public';
  let inner = '';
  if (step.id === '01' && pub) inner = `<div class="ye-sensing"><div class="ye-breath" aria-hidden="true"><span></span><span></span><span></span></div><p>${text(step.publicIntro)}</p>${button('开始回望 →', 'next', 'class="ye-primary"')}</div>`;
  else if (step.id === '02') {
    const s = seasons.find(s => s.id === state.season) ?? seasons[0], slot = 'season-' + s.id;
    inner = question(step.prompt) + optionalPrompts(step.optional, '五题任选 · 可以回应不同季节') + `<p class="ye-soft-note">${esc(step.instructions)}</p><div class="ye-exploration"><div>${seasonArt(s.id)}<p class="ye-art-caption">点一个季节，捡起一些生活片段。</p></div><div class="ye-record-panel" data-ye-tint="${s.color}"><h2>${s.title} <small>2026</small></h2>${pub ? cardControl(draft, slot, 'choose') : ''}${memoEditor(draft, slot, s.title + ' · 随手记')}</div></div><details class="ye-disclosure"><summary>整个四季，还有一些想留下的<span>＋</span></summary>${memoEditor(draft, step.slot, '整体回顾 / 整页四季照片')}</details>`;
  } else if (step.id === '03') {
    const d = dimensions.find(d => d.id === state.dimension) ?? dimensions[0], slot = 'wheel-' + d.id;
    inner = `<div class="ye-subtabs">${['探索六个侧面','回看这一年','多停留一会儿'].map((t,i)=>button(t,'wheel-stage',`data-index="${i}" aria-pressed="${state.wheelStage === i}"`)).join('')}</div>`;
    if (state.wheelStage === 0) inner += question(step.prompt, step.intro) + `<div class="ye-exploration"><div>${wheelArt(d.id)}<p class="ye-art-caption">点一个生活维度，让联想慢慢展开。</p></div><div class="ye-record-panel" data-ye-tint="${d.color}"><h2>${d.title}</h2>${pub ? cardControl(draft, slot, 'draw') : ''}<p class="ye-soft-note">${!draft.drawnCards[slot] && pub ? '也可以直接从这个生活维度开始联想。' : ''}</p>${optionalPrompts([d.backup], '需要时，再看看这个提问')}${memoEditor(draft, slot, d.title + ' · 随手记')}${button(draft.selectedWheelDimension === d.id ? '已选为多停留的侧面 ✓' : '在这里多停留一会儿', 'wheel-start', `data-dimension="${d.id}"`)}</div></div>`;
    else if (state.wheelStage === 1) inner += optionalPrompts(step.optional, '三题任选', true) + memoEditor(draft, step.slot, '整体补充 / 完整生命之轮照片');
    else inner += question(step.linger) + `<div class="ye-start-grid">${dimensions.map(d => `<div>${pub ? cardImage(draft.drawnCards['wheel-' + d.id]) : ''}${button(esc(d.title) + (draft.selectedWheelDimension === d.id ? ' ✓' : ''), 'wheel-start', `data-dimension="${d.id}" ${pub && !draft.drawnCards['wheel-' + d.id] ? 'disabled' : ''}`)}</div>`).join('')}</div><p class="ye-soft-note">${pub ? '选出的图卡可以带入下一环节；也可以直接继续。' : '在线下，带上这个维度的实体图卡，进入下一环节。'}</p>`;
  } else if (step.id === '04') {
    const idx = state.scene, scene = compositionStages[idx];
    inner = `<div class="ye-subtabs">${compositionStages.map((s,i)=>button('0' + (i+1) + ' ' + s.title,'scene',`data-index="${i}" aria-pressed="${idx === i}"`)).join('')}</div>` + question(scene.prompt) + optionalPrompts(scene.optional, '辅助提问 · 任选') + (pub ? compositionEditor(draft, state) : collageArt()) + `<p class="ye-soft-note">${esc(step.instructions)}</p>` + memoEditor(draft, 'scene-' + idx, scene.title + ' · 随手记') + `<details class="ye-disclosure"><summary>最终构图与整体补充<span>＋</span></summary>${memoEditor(draft, step.slot, '整体补充 / 最终构图照片')}</details>`;
  } else if (step.id === '05') inner = question(step.prompt, step.intro) + `<p class="ye-soft-note">${esc(step.instructions)}</p><div class="ye-writing-groups">${writingGroups.map((g,i)=>optionalPrompts(g.optional, '0' + (i+1) + ' ' + g.title + ' · ' + g.intro)).join('')}</div>` + memoEditor(draft, step.slot, '从这里开始，慢慢写下去');
  else inner = question(pub ? step.publicPrompt ?? step.prompt : step.prompt, step.intro) + optionalPrompts(step.optional) + (step.instructions ? `<p class="ye-soft-note">${text(step.instructions)}</p>` : '') + (step.id === '06' ? envelope() : '') + memoEditor(draft, step.slot, step.id === '06' ? '写给新一年中的自己' : step.id === '07' ? '此刻的回声' : '随手记');
  return stepHeading(step, mode) + inner + `<nav class="ye-bottom-nav" aria-label="切换环节">${button('← 上一环节','previous',step.id === availableSteps(mode)[0].id ? 'disabled' : '')}${step.id === '07' ? button(mode === 'participant' ? '整理我的手帐 →' : '查看我的手帐 →', mode === 'participant' ? 'collection' : 'journal', 'class="ye-primary"') : button('下一环节 →','next','class="ye-primary"')}</nav>`;
}
function cardControl(draft, slot, kind) {
  const id = kind === 'choose' ? draft.selectedCards[slot] : draft.drawnCards[slot];
  return `<div class="ye-card-control">${id ? `<button type="button" data-ye-card-preview="${id}" aria-label="放大图卡">${cardImage(id)}</button>` : ''}<div>${button(id ? kind === 'choose' ? '重新选卡' : '重新抽卡' : kind === 'choose' ? '浏览图卡，选一张' : '为这个侧面抽一张卡',kind === 'choose' ? 'gallery' : 'draw', `data-slot="${slot}" ${id && kind === 'draw' && !eventConfig.deckRules.allowRedraw ? 'disabled' : ''}`)}${id ? button('取消图卡','remove-card',`data-slot="${slot}" data-kind="${kind}" class="ye-text-button"`) : ''}</div></div>`;
}
function compositionEditor(draft, state) {
  const selected = draft.composition[state.selectedComposition];
  return `<div class="ye-draw-row">${compositionStages.map((s,i)=>button(draft.composition[i] ? '图卡 ' + (i+1) + ' ✓' : '抽取第' + (i+1) + '张卡', 'scene-draw', `data-index="${i}" ${draft.composition[i] || i > draft.composition.length ? 'disabled' : ''}`)).join('')}</div>${compositionView(draft.composition, true, state.selectedComposition)}<p class="ye-soft-note">拖动图卡，也可以选中后用方向键移动。缩放、旋转与叠放都由你决定。</p>${selected ? `<div class="ye-compose-tools"><label>大小<input type="range" min="0.15" max="0.6" step="0.01" value="${selected.scale}" data-ye-transform="scale"></label><label>旋转<input type="range" min="-180" max="180" value="${selected.rotation}" data-ye-transform="rotation"></label>${button('移到最前','bring-front')}${button('移除这张','remove-scene-card')}</div>` : ''}<div class="ye-inline-actions">${button('重置位置','reset-composition')}${button('保存最终构图','save-composition','class="ye-primary"')}</div>`;
}
export function collectionView(draft) {
  if(draft.mode==='participant')return participantCollectionView(draft);
  return `<header class="ye-step-heading"><p class="ye-eyebrow">在离开之前，慢慢收好</p><h1>整理我的手帐</h1><p>已有记录都在这里。可以补充整张纸质手帐、实体图卡或手写照片，也可以保留空白。</p></header><div class="ye-collection">${recordSlots('participant').map(s=>`<details class="ye-disclosure" ${s.id === 'paper' ? 'open' : ''}><summary>${esc(s.title)}<span>＋</span></summary>${memoEditor(draft,s.id,s.title)}</details>`).join('')}</div><div class="ye-bottom-nav">${button('返回活动','return-step')}${button('预览我的手帐 →','journal','class="ye-primary"')}</div>`;
}
export function journalData(draft) {
  if(draft.mode==='participant')return participantJournalData(draft);
  return { title: eventConfig.title, mode: draft.mode, records: recordSlots(draft.mode).map(s => ({ ...s, ...(draft.records[s.id] ?? { memo: '', photoIds: [] }), cardId: draft.selectedCards[s.id] ?? draft.drawnCards[s.id] ?? null })), composition: draft.savedComposition ?? draft.composition };
}
export function journalView(draft) {
  if(draft.mode==='participant')return participantJournalView(draft);
  const data = journalData(draft), rec = id => data.records.find(s=>s.id === id);
  const content = (r, keep = false) => !r ? '' : `<article class="ye-journal-record${keep ? ' ye-keep-blank' : ''}" ${r.color ? `data-ye-tint="${r.color}"` : ''}><h3>${esc(r.title)}</h3>${r.cardId ? cardImage(r.cardId) : ''}${r.memo ? `<p class="ye-journal-memo">${text(r.memo)}</p>` : ''}${r.photoIds.map(id=>`<button type="button" data-ye-photo="${id}" class="ye-journal-photo"><img data-ye-photo-image="${id}" alt="${esc(r.title)}的本机照片"></button>`).join('')}</article>`;
  const has = r => r && (r.memo || r.photoIds.length || r.cardId);
  return `<header class="ye-step-heading"><p class="ye-eyebrow">2026 → 2027 · 我的年度梳理</p><h1>这一年，留给自己。</h1><p>有些片段落在纸上，有些仍留在心里。这里不需要一个结论。</p></header><div class="ye-inline-actions">${button('返回修改','return-step')}${button('A3 打印预览','print-preview')}${button('导出我的 PDF ↗','export','class="ye-primary"')}</div><p class="ye-soft-note">PDF 包含 A3 横向主手帐与完整记录附页。文件在本机生成，导出后记录仍会保留。</p><div class="ye-journal"><div class="ye-journal-title"><span>一期一会 inTokyo</span><h2>留一点时间给自己</h2><span>2026 年度梳理</span></div>${draft.mode === 'participant' ? `<section class="ye-journal-section"><h2>此刻的我</h2><div class="ye-journal-grid">${content(rec('arrival'))}${content(rec('present'))}</div></section>` : ''}<section class="ye-journal-section"><h2><span>01</span> 回望</h2><p>这一年的片段</p><div class="ye-journal-seasons">${seasons.map(s=>content(rec('season-'+s.id),true)).join('')}</div>${has(rec('seasons-overall')) ? content(rec('seasons-overall')) : ''}<p>生活中的不同侧面</p><div class="ye-journal-wheel">${dimensions.map(d=>content(rec('wheel-'+d.id),true)).join('')}</div>${has(rec('wheel-overall')) ? content(rec('wheel-overall')) : ''}</section><section class="ye-journal-section"><h2><span>02</span> 想象与倾听</h2><h3>图像带来的回声</h3>${compositionView(data.composition)}${['scene-0','scene-1','scene-2','composition-overall','writing'].map(id=>has(rec(id)) ? content(rec(id)) : '').join('')}</section><section class="ye-journal-section ye-journal-future"><h2><span>03</span> 期待</h2>${content(rec('future'),true)}${envelope()}</section>${has(rec('closing')) ? `<section class="ye-journal-section">${content(rec('closing'))}</section>` : ''}${has(rec('paper')) ? `<section class="ye-journal-section">${content(rec('paper'))}</section>` : ''}<p class="ye-journal-signoff">此时，此地。留一点时间给自己。</p></div>`;
}
