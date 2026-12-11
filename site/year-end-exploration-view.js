import { explorationArt } from './year-end-exploration-art.js';
import { explorationStages as stages, explorationGroups as groups, explorationLayers as layers } from './year-end-exploration-model.js';

const ribbon = 'M30 23C112 17 163 0 230 4S315 15 360 26 423 42 460 43 546 5 610 12 710 36 770 38 877 32 970 23L970 69C877 60 830 52 770 54S667 84 610 80 500 47 460 49 407 57 360 66 299 89 230 88 112 75 30 69Z';
const edges = 'M30 23C112 17 163 0 230 4S315 15 360 26 423 42 460 43 546 5 610 12 710 36 770 38 877 32 970 23M30 69C112 75 163 89 230 88S315 77 360 66 423 50 460 49 546 84 610 80 710 56 770 54 877 60 970 69';

export function explorationView() {
  return `<section class="echo-path" data-echo-path aria-labelledby="echo-title">
    <div class="echo-inner">
      <header class="echo-heading"><h1 id="echo-title">从碎片到回声</h1><p>在发散与聚合之间，让觉察自然发生。</p></header>
      <div class="echo-scene" data-echo-scene>
        <div class="echo-stage" data-echo-stage>
          <svg class="echo-drawings" data-echo-drawings aria-hidden="true" focusable="false">${groups.map((_,i)=>`<g data-echo-figure="${i}" opacity="0">${explorationArt(i)}</g>`).join('')}<g data-echo-review opacity="0"></g></svg>
          <div class="echo-complete" data-echo-complete hidden><svg viewBox="0 0 160 100" fill="none" aria-hidden="true"><path d="M24 57C15 30 55 12 87 22S142 53 116 73 42 86 36 61 68 26 95 37 117 70 91 75 52 57 69 48 97 51 87 61" stroke="#A1C9D5" stroke-width="1" stroke-linecap="round"/></svg><p>听见一些内在的回声，<br>带着多一点觉察与好奇，继续生长。</p><small>点选下方图形，重温这段探索。</small></div>
        </div>
        <div class="echo-caption" aria-live="polite" aria-atomic="true"><h3><span data-echo-number>01</span><span data-echo-name>打捞</span></h3><p data-echo-description>${stages[0].description}</p></div>
        <div class="echo-controls"><span class="echo-status" data-echo-status>等待开始</span><div><button type="button" data-echo-action="toggle" aria-label="暂停探索动画"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path data-echo-toggle-icon d="M5.5 4v8m5-8v8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg><span data-echo-toggle-label>暂停</span></button><button type="button" data-echo-action="replay" aria-label="重新播放完整探索路径"><svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 6a5 5 0 1 1 .1 4M3.5 2.5V6H7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>重播</button></div></div>
      </div>
      <div class="echo-rhythm" data-echo-rhythm>
        <svg class="echo-watermark" viewBox="0 0 1000 92" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="echo-spectrum"><stop stop-color="#8DD7F9"/><stop offset=".28" stop-color="#BDA6F6"/><stop offset=".55" stop-color="#FFC1D2"/><stop offset=".76" stop-color="#A1E7DF"/><stop offset="1" stop-color="#A1E4B8"/></linearGradient><linearGradient id="echo-reveal-edge"><stop offset="0" stop-color="white"/><stop offset=".86" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient><mask id="echo-rhythm-reveal"><rect width="1100" height="92" fill="url(#echo-reveal-edge)" data-echo-curve-reveal/></mask></defs><path d="${ribbon}" fill="url(#echo-spectrum)" opacity=".035"/><g mask="url(#echo-rhythm-reveal)"><path d="${ribbon}" fill="url(#echo-spectrum)" opacity=".12"/><path d="${edges}" fill="none" stroke="#A1BFDE" stroke-opacity=".18" stroke-width=".7" vector-effect="non-scaling-stroke"/></g></svg>
        <div class="echo-docks" data-echo-docks role="group" aria-label="水印曲线上已完成的探索图形，点击可在中央回看">${groups.map((group,i)=>`<button type="button" class="echo-dock" data-echo-dock="${i}" style="--echo-x:${group.x*100}%;--echo-memory-opacity:0" disabled aria-label="回看${group.stages.map(i=>stages[i].title).join('与')}" aria-pressed="false"><svg viewBox="-145 -115 290 230" aria-hidden="true" focusable="false"><g data-echo-memory="${i}">${explorationArt(i)}</g></svg></button>`).join('')}</div>
        <ul class="echo-labels" aria-label="七个探索阶段">${stages.map((stage,i)=>`<li style="--echo-x:${stage.x*100}%" data-echo-label="${i}"><span>${String(i+1).padStart(2,'0')}</span>${stage.title}</li>`).join('')}</ul>
      </div>
      <ul class="echo-accessible-stages" aria-label="完整的探索阶段说明">${stages.map((stage,i)=>`<li><h3><span>${String(i+1).padStart(2,'0')}</span>${stage.title}</h3><p>${stage.description}</p></li>`).join('')}</ul>
    </div>
  </section>`;
}

export function explorationReviewView() {
  return `<section class="echo-recap" data-echo-recap aria-label="本次流程与设计用意">
    <p class="echo-recap-lead">先让经验展开，再让视角松动，最后把觉察带回生活。</p>
    <div class="echo-recap-layers">${layers.map((layer,i)=>`<article style="--echo-layer-color:${['#8DD7F9','#BDA6F6','#A1E4B8'][i]}"><span class="echo-recap-index">第${['一','二','三'][i]}层</span><h2>${layer.title}</h2><p class="echo-recap-stages">${layer.stages}</p><p class="echo-recap-description">${layer.description}</p><div class="echo-recap-intention"><h3>设计用意</h3><p>${layer.intention}</p></div></article>`).join('')}</div>
    <p class="echo-recap-signoff">不急于得出完整答案，带着多一点觉察与好奇，继续生长。</p>
  </section>`;
}
