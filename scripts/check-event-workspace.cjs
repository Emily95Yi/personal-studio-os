// Run with playwright-cli run-code --filename scripts/check-event-workspace.cjs.
// Every run creates fresh browser contexts and synthetic data on the local static preview.
async browserPage => {
  const origin = new URL(browserPage.url()).origin;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) throw new Error('Local preview only');
  const context = await browserPage.context().browser().newContext();
  const page = await context.newPage();
  try {
    await page.goto(origin);
    await page.waitForFunction(async () => (await import('/studio-cloud.js')).studioSync.mode === 'local');
    await seed(page);
    return await verify(page);
  } finally { await context.close(); }

  async function seed(page) {
    await page.evaluate(async () => {
      const data = await import('/studio-data.js');
      const { studioSync } = await import('/studio-cloud.js');
      if (studioSync.mode !== 'local') throw new Error('Isolated local mode required');
      const { saveCardSet, saveWiki } = await import('/workshop-library.js');
      const { addEventResource } = await import('/workshop-event-data.js');
      if (!data.studioStore.state.events.some(row => row.title === '留白之间 · 一场关于日常觉察的工作坊')) {
        await data.studioStore.change(state => {
          const project = data.saveProject(state, { title: '日常的练习' });
          const event = data.saveEvent(state, { title: '留白之间 · 一场关于日常觉察的工作坊', projectId: project.id,
            status: 'planned', date: '2026-12-12', time: '14:00–16:00', location: '东京 · 共享工作室',
            attendeeCount: 8, fee: '自由定价', tags: ['觉察', '日常', '对话'],
            description: '把习以为常的片刻放慢一点，试着看见我们与日常的关系。\n\n一起借助卡牌、书写与对话，为自己留出一段没有标准答案的时间。',
            body: '旧活动正文\n\n这段自由 Markdown 需要完整保留。',
            intention: { origin: { observation: '在忙碌的日子里，我们常常经过许多事情，却很少停下来看看自己如何经历它们。',
              coreQuestion: '如果给今天留一点空白，会发生什么？' }, invitation: {
              awareness: [{ id: 'awareness-1', possibility: '留意那些被忽略的感受，也允许暂时不知道。', questionToNotice: '什么时候，我感到自己正在生活？' }],
              practice: [{ id: 'practice-1', action: '试着用一种新的方式，记录一个普通的日常片刻。', whenOrWhere: '现场书写，或之后的一次散步。' }],
            }, closingEcho: { questionToReturnTo: '回到最初的问题：你想给生活留下怎样的一点空白？' } },
          });
          data.saveEvent(state, { title: '另一场活动 · 独立布局' });
          const card = saveCardSet(state, 'OH 关系卡');
          const wiki = saveWiki(state, { title: '开放式提问', body: '保持好奇，不急于寻找答案。', resourceKind: 'general', discoverCategory: 'Resources', wikiStatus: 'active' });
          const sections = [
            ['overview', '活动定位', '一场八人参与的体验工作坊。参与者可以选择书写、分享，也可以安静地观察。'],
            ['recruitment', '邀请文案', '给自己留一点时间，和日常重新见面。'],
            ['visual', '视觉方向', '以留白、自然光和纸张的纹理，回应活动主题。'],
            ['flow', '抵达与安顿', '在一张纸上写下此刻的一个词。'],
            ['flow', '看见日常', '选择一张与你的日常产生共鸣的卡牌，并自由书写。'],
            ['facilitation', '对话与分享', '每个人都可以选择分享的深度，也可以暂时不说。'],
            ['questions', '带着问题离开', '此刻，你想带走一个怎样的问题？'],
            ['preparation', '执行清单', '- 确认场地与动线\n- 准备卡牌、纸笔\n- 检查报名回信'],
            ['artifact', '资源补充', '保留一份可带走的书写纸。'],
            ['notes', '现场观察', '参与者在第二个环节停留的时间比预想更久。'],
            ['session', '主持人笔记', '记录临时调整与尚未理解的回应。'],
            ['review', '回望与延续', '## 有效的设计\n\n留出沉默的空间。\n\n## 仍然开放的问题\n\n如何让不同节奏的人都感到自在？'],
          ];
          let flow;
          for (const [section, title, body] of sections) {
            const session = data.saveSession(state, { ownerType: 'event', ownerId: event.id, section, title, body,
              details: ['flow', 'facilitation', 'questions'].includes(section) ? {
                workshopMinutes: section === 'flow' ? 15 : 10, workshopPrompts: '可以邀请，但不催促。', workshopNotes: '根据现场调整节奏。',
              } : undefined });
            if (!flow && section === 'flow') flow = session;
          }
          addEventResource(state, event, { kind: 'card', id: card.id, usage: { status: 'selected', purpose: '让日常经验有一个可见的入口', selection: '图像可以容纳多种理解' } }, flow.id);
          addEventResource(state, event, { kind: 'wiki', id: wiki.id, mode: 'pinned_version' }, flow.id);
          addEventResource(state, event, { kind: 'material', title: '纸笔与便签', quantity: '8 份' });
          addEventResource(state, event, { kind: 'link', title: '报名信息', url: 'https://example.test/workshop' });
        });
      }
      const { objectHref } = await import('/workshop-view.js');
      location.hash = objectHref('event', data.studioStore.state.events[0]);
    });
    await page.locator('[data-event-module="flow"]').waitFor();
  }

  async function verify(page) {
    const results = [];
    const check = (value, message) => { if (!value) throw new Error(message); results.push(message); };
    const state = () => page.evaluate(async () => (await import('/studio-data.js')).studioStore.state);
    const waitSaved = async () => { await page.waitForFunction(() => !document.querySelector('main').hasAttribute('aria-busy')); };
    const mod = id => page.locator('[data-event-module="' + id + '"]');
    const columns = () => page.locator('[data-module-column]').evaluateAll(nodes => nodes.map(node => [...node.children].map(child => child.dataset.eventModule)));
    await page.reload();
    await mod('flow').waitFor();
    const original = await state();
    const address = page.url();
    const initialContent = JSON.stringify({ sessions: original.sessions, relations: original.relations, assets: original.assets });
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      const geometry = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        cols: [...document.querySelectorAll('[data-module-column]')].map(node => ({ x: node.getBoundingClientRect().x, width: node.getBoundingClientRect().width })),
      }));
      check(!geometry.overflow, width + 'px: no horizontal overflow');
      check(width >= 1024 ? geometry.cols[1].x > geometry.cols[0].x + geometry.cols[0].width : geometry.cols[1].x === geometry.cols[0].x,
        width + 'px: correct column layout');
      await page.screenshot({ path: 'output/playwright/event-' + width + '.png', fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await mod('flow').hover();
    const grip = await mod('flow').locator('[data-module-grip]').boundingBox();
    const target = await mod('intention').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + 6, { steps: 12 });
    await page.mouse.up();
    await waitSaved();
    check((await columns())[0][0] === 'flow', 'pointer drag moves Flow across columns');
    await page.reload();
    await mod('flow').waitFor();
    check((await columns())[0][0] === 'flow', 'layout survives a page reload');
    let current = await state();
    check(!current.events[1].workshopLayout, 'another Event retains independent layout');
    check(JSON.stringify({ sessions: current.sessions, relations: current.relations, assets: current.assets }) === initialContent,
      'module moves preserve Sessions, resource references and assets byte for byte');
    await mod('resources').locator('[data-module-grip]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await waitSaved();
    check((await columns())[0].at(-1) === 'resources', 'keyboard moves a module across columns');
    await mod('resources').locator('[data-module-grip]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await waitSaved();
    check((await columns())[0].at(-2) === 'resources', 'keyboard reorders modules within a column');
    const beforeCancel = JSON.stringify(await columns());
    await mod('resources').locator('[data-module-grip]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    check(JSON.stringify(await columns()) === beforeCancel, 'Escape restores the prior module order');
    await mod('review').locator('[data-module-toggle]').click();
    await waitSaved();
    await page.reload();
    await mod('review').waitFor();
    check(await mod('review').locator('[data-module-content]').isHidden(), 'collapse state persists after reload');
    await mod('review').locator('[data-module-toggle]').click();
    await waitSaved();
    await mod('intention').hover();
    await mod('intention').getByRole('button', { name: '编辑初衷与期待', exact: true }).click();
    const editor = page.locator('[data-event-editor]');
    check(await editor.evaluate(node => node.closest('[data-event-module]')?.dataset.eventModule === 'intention'), 'editor opens beside its module');
    await editor.locator('[name="intention.origin.observation"]').fill('一个需要保留的未提交初衷草稿。');
    await mod('visual').locator('[data-module-grip]').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await waitSaved();
    check(await editor.locator('[name="intention.origin.observation"]').inputValue() === '一个需要保留的未提交初衷草稿。',
      'layout save preserves the open content draft');
    await page.evaluate(async () => (await import('/studio-data.js')).studioStore.useCloud(async () => { throw new Error('模拟云端保存失败（隔离测试）'); }));
    await editor.getByRole('button', { name: '保存', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-event-editor] [data-event-save-status]').textContent.includes('模拟云端保存失败'));
    check(await editor.locator('[name="intention.origin.observation"]').inputValue() === '一个需要保留的未提交初衷草稿。',
      'failed cloud-store save retains unsent input');
    current = await state();
    check(current.events[0].intention.origin.observation === original.events[0].intention.origin.observation,
      'failed save leaves committed content intact');
    await page.evaluate(() => { location.hash = '#/workshop'; });
    await page.locator('[data-event-detail]').waitFor({ state: 'detached' });
    await page.goto(address);
    await editor.waitFor();
    check(await editor.locator('[name="intention.origin.observation"]').inputValue() === '一个需要保留的未提交初衷草稿。',
      'draft survives navigation away and back');
    await page.evaluate(async () => (await import('/studio-data.js')).studioStore.useCloud(undefined));
    await editor.getByRole('button', { name: '保存', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    check((await state()).events[0].intention.origin.observation === '一个需要保留的未提交初衷草稿。', 'retry commits the original draft');
    const firstFlow = mod('flow').locator('[data-order-item="flow"]').first();
    const flowId = await firstFlow.getAttribute('data-id');
    const flowBefore = (await state()).sessions.find(row => row.id === flowId);
    await firstFlow.hover();
    await firstFlow.locator('[data-event-edit]').click();
    await editor.locator('[name="body"]').fill('Flow 同页编辑验证：完整保存正文。');
    await editor.getByRole('button', { name: '保存', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    const flowAfter = (await state()).sessions.find(row => row.id === flowId);
    check(flowAfter.versions.length === flowBefore.versions.length + 1 && flowAfter.versions.at(-1).body.includes('Flow 同页编辑验证'),
      'Flow editing appends a version using the existing Session ID');
    check(await firstFlow.locator('.event-resource-list li').count() === 2, 'Flow displays its card and pinned Wiki references');
    check(await firstFlow.locator('.resource-template-fields').count() === 0, 'Flow does not duplicate full resource usage');
    const flowCount = await mod('flow').locator('[data-order-item="flow"]').count();
    await firstFlow.hover();
    await firstFlow.locator('.event-row-actions details > summary').click();
    await firstFlow.getByRole('button', { name: '复制环节', exact: true }).click();
    await waitSaved();
    check(await mod('flow').locator('[data-order-item="flow"]').count() === flowCount + 1, 'Flow copy retains the current behavior');
    const copied = mod('flow').locator('[data-order-item="flow"]').nth(1);
    const copiedId = await copied.getAttribute('data-id');
    const beforeOrderLayout = JSON.stringify((await state()).events[0].workshopLayout);
    await copied.hover();
    await copied.locator('.event-row-actions details > summary').click();
    await copied.locator('[data-order-move]:not([data-order-after])').click();
    await waitSaved();
    check(await mod('flow').locator('[data-order-item="flow"]').first().getAttribute('data-id') === copiedId, 'Flow internal ordering remains functional');
    check(JSON.stringify((await state()).events[0].workshopLayout) === beforeOrderLayout, 'Flow ordering never changes module layout');
    const wiki = mod('resources').getByRole('link', { name: '开放式提问', exact: true });
    const wikiUrl = await wiki.getAttribute('href');
    check(wikiUrl.includes('version='), 'Wiki retains its fixed version URL');
    await wiki.click();
    await page.waitForFunction(() => location.hash.includes('common-resources'));
    check(await page.getByText('保持好奇，不急于寻找答案。', { exact: true }).count() > 0, 'linked Wiki opens the retained content');
    await page.goto(address);
    await mod('design-evolution').waitFor();
    check(await page.locator('.event-design-link').count() === 0, 'no design record creates no fake link');
    await mod('design-evolution').hover();
    await mod('design-evolution').getByRole('button', { name: '编辑设计演变', exact: true }).click();
    await editor.locator('[name="designRecordId"]').fill('design-qa-01');
    await editor.getByRole('button', { name: '保存', exact: true }).click();
    await editor.waitFor({ state: 'hidden' });
    check(await page.locator('.event-design-link').count() === 0, 'an ID-only association stays link-free');
    check((await state()).events[0].designRecordId === 'design-qa-01', 'design association saves on the Event');
    current = await state();
    check(current.events.length === original.events.length && current.relations.length === original.relations.length &&
      current.events[0].cardUses.length === original.events[0].cardUses.length, 'no duplicate Events, resource relations or card uses');
    // A real touch-capable context uses the same isolated fixture, never production storage.
    const touchContext = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const touch = await touchContext.newPage();
      await touch.goto(new URL(page.url()).origin);
      await touch.waitForFunction(async () => (await import('/studio-cloud.js')).studioSync.mode === 'local');
      await touch.evaluate(async snapshot => {
        const { studioStore } = await import('/studio-data.js');
        await studioStore.change(next => { for (const [key, value] of Object.entries(snapshot)) if (key !== 'revision') next[key] = value; });
        location.hash = '#/workshop/events/' + snapshot.events[0].id;
      }, original);
      const touchIntention = touch.locator('[data-event-module="intention"]');
      await touchIntention.waitFor();
      await touchIntention.locator('.event-module-menu > summary').tap();
      await touchIntention.getByRole('button', { name: '移到右栏', exact: true }).tap();
      await touch.waitForFunction(() => document.querySelector('[data-module-column="1"] [data-event-module="intention"]'));
      check(true, 'touch menu moves a module across columns at 390px');
      check(await touch.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'touch layout has no horizontal overflow');
      await touch.screenshot({ path: 'output/playwright/event-touch-390.png', fullPage: true });
    } finally { await touchContext.close(); }
    return { passed: results.length, results };
  }
}
