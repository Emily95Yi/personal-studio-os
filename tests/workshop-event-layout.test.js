import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudioStore, currentVersion, emptyStudio, eventSections, saveEvent, saveProject, saveSession, studioStore } from '../site/studio-data.js';
import { importMigration, previewMigration, studioExport } from '../site/studio-migration.js';
import { activeFlow, addEventResource, copyEventFlow, moveWorkshopItem } from '../site/workshop-event-data.js';
import { defaultColumns, eventLayout, moveEventModule, collapseEventModule, readIntention, moduleForSection } from '../site/workshop-event-layout.js';
import { eventDetail, intentionFields } from '../site/workshop-event-view.js';
import { publicEvents } from '../site/public-event-data.js';
import { publicationProjection, saveCardSet } from '../site/workshop-library.js';

test('per-Event module movement and collapse survive transfer without changing content, references or Flow order', () => {
  const state = emptyStudio();
  const project = saveProject(state, { title: 'Series' });
  const a = saveEvent(state, { title: 'A', projectId: project.id, workshopOrder: 4, workshopGroupOrder: 2 });
  const b = saveEvent(state, { title: 'B' });
  const flow = ['Opening', 'Exploration'].map(title => saveSession(state, {
    ownerType: 'event', ownerId: a.id, section: 'flow', title, body: 'Original Markdown',
  }));
  const card = saveCardSet(state, 'Cards');
  addEventResource(state, a, { kind: 'card', id: card.id }, flow[0].id);
  const before = structuredClone(state);
  assert.deepEqual(eventLayout(a).columns, defaultColumns);
  assert.equal(Object.hasOwn(a, 'workshopLayout'), false);
  const partial = { workshopLayout: { columns: [['visual', 'overview'], ['flow']], collapsed: { visual: true } } };
  const restored = eventLayout(partial);
  assert.deepEqual(restored.columns[0].slice(0, 2), ['visual', 'overview']);
  assert.equal(new Set(restored.columns.flat()).size, 10);
  assert.deepEqual(partial.workshopLayout.columns, [['visual', 'overview'], ['flow']]);
  moveEventModule(a, { id: 'flow', column: 0, before: 'intention' });
  moveEventModule(a, { id: 'overview', column: 1, before: 'resources' });
  collapseEventModule(a, 'intention', true);
  const reloaded = emptyStudio();
  importMigration(reloaded, JSON.parse(JSON.stringify(studioExport(state))), 0);
  assert.deepEqual(eventLayout(reloaded.events[0]), eventLayout(a));
  assert.deepEqual(eventLayout(b).columns, defaultColumns);
  assert.deepEqual(state.sessions, before.sessions);
  assert.deepEqual(state.relations, before.relations);
  assert.deepEqual(a.cardUses, before.events[0].cardUses);
  assert.deepEqual([a.projectId, a.workshopOrder, a.workshopGroupOrder], [project.id, 4, 2]);
  const invalidBefore = structuredClone(a);
  assert.throws(() => moveEventModule(a, { id: 'flow', column: 1, before: 'missing' }));
  assert.deepEqual(a, invalidBefore);
  moveWorkshopItem(state, { kind: 'flow', id: flow[1].id, target: flow[0].id, eventId: a.id });
  const layout = structuredClone(a.workshopLayout);
  const copied = copyEventFlow(state, a, flow[0], flow[0].id);
  assert.equal(currentVersion(copied).body, 'Original Markdown');
  assert.deepEqual(a.workshopLayout, layout);
  assert.deepEqual(activeFlow(state, a.id).map(row => row.id), [flow[1].id, flow[0].id, copied.id]);
});

test('template-aligned intention edits retain IDs, extra fields and all optional content', () => {
  const previous = { sourceNote: 'keep', origin: { coreQuestion: 'old' }, invitation: {
    awareness: [{ id: 'a1', possibility: 'old', futureField: 'keep' }], practice: [], extra: 'keep',
  }, closingEcho: { extra: 'keep' } };
  const data = new FormData();
  data.set('intention.origin.observation', '观察\n原点');
  data.set('intention.origin.coreQuestion', '开放的问题');
  data.append('intention.awareness.id', 'a1');
  data.set('intention.awareness.0.possibility', 'A possibility');
  data.set('intention.awareness.0.questionToNotice', 'A question');
  data.append('intention.practice.id', 'p1');
  data.set('intention.practice.0.action', 'A small experiment');
  data.set('intention.practice.0.whenOrWhere', 'In daily life');
  data.set('intention.closingEcho.questionToReturnTo', '回到开始');
  data.append('intention.quality', 'Slow');
  data.append('intention.quality', 'Open, curious');
  data.set('intention.notPrescribedOutcomes', 'No uniform answer');
  const intention = readIntention(data, previous);
  assert.doesNotThrow(() => readIntention(data, null));
  assert.equal(intention.origin.observation, '观察\n原点');
  assert.equal(intention.invitation.awareness[0].id, 'a1');
  assert.equal(intention.invitation.awareness[0].futureField, 'keep');
  assert.deepEqual(intention.invitation.experienceQualities, ['Slow', 'Open, curious']);
  assert.equal(intention.invitation.extra, 'keep');
  assert.equal(intention.closingEcho.extra, 'keep');
  assert.equal(previous.origin.coreQuestion, 'old');
  const state = emptyStudio();
  saveEvent(state, { title: 'Optional', intention });
  assert.doesNotThrow(() => previewMigration(emptyStudio(), studioExport(state)));
  assert.match(intentionFields(state.events[0]), /intention\.origin\.coreQuestion/);
  assert.match(intentionFields(state.events[0]), /intention\.closingEcho\.smallTakeHomePractice/);
});

test('all legacy Session sections are displayed exactly once in their module, with complete Markdown and history', () => {
  const before = studioStore.state;
  const state = emptyStudio();
  const event = saveEvent(state, { title: 'Legacy', description: 'OLD_DESCRIPTION', body: 'OLD_BODY' });
  for (const section of Object.keys(eventSections)) {
    const session = saveSession(state, { ownerType: 'event', ownerId: event.id, section,
      title: 'TITLE_' + section, body: 'FULL_BODY_' + section });
    saveSession(state, { id: session.id, ownerType: 'event', ownerId: event.id, section,
      title: 'TITLE_' + section, body: 'LATEST_BODY_' + section });
  }
  studioStore.receiveCloud(state, 0);
  try {
    const html = eventDetail({ event });
    assert.equal((html.match(/data-event-module=/g) ?? []).length, 10);
    for (const session of state.sessions) {
      const sectionHtml = html.split('data-event-module="' + moduleForSection(session.section) + '"')[1].split('data-event-module=')[0];
      assert.ok(sectionHtml.includes('LATEST_BODY_' + session.section));
      assert.ok(sectionHtml.includes('FULL_BODY_' + session.section));
      assert.equal(html.split('data-event-document="' + session.id + '"').length - 1, 1);
    }
    assert.match(html, /OLD_DESCRIPTION/);
    assert.match(html, /OLD_BODY/);
    assert.doesNotMatch(html, /href="[^\"]*design-evolution/);
    assert.match(html, /data-event-editor hidden/);
  } finally { studioStore.receiveCloud(before, before.revision); }
});

test('invalid layouts, intention shapes and unsafe design URLs fail before a save; old Events need no migration', () => {
  const state = emptyStudio();
  const original = saveEvent(state, { title: 'Old' });
  for (const input of [
    { workshopLayout: { columns: [['flow'], ['flow']] } },
    { workshopLayout: { columns: [['unknown'], []] } },
    { workshopLayout: { columns: [[], []], collapsed: { flow: 'yes' } } },
    { intention: { origin: { observation: [] } } },
    { intention: { invitation: { awareness: [{ id: 'x' }, { id: 'x' }] } } },
    { designRecordUrl: 'javascript:alert(1)' },
  ]) {
    assert.throws(() => saveEvent(state, { id: original.id, title: 'Old', ...input }), /无效/);
    const transfer = structuredClone(studioExport(state));
    Object.assign(transfer.events[0], input);
    assert.throws(() => previewMigration(emptyStudio(), transfer), /无效/);
  }
  assert.deepEqual(state.events[0], original);
  assert.doesNotThrow(() => previewMigration(emptyStudio(), studioExport(state)));
});

test('public projections never include intention, layout or design-record identifiers', () => {
  const state = emptyStudio();
  const event = saveEvent(state, { title: 'Poster', status: 'completed', posterUrl: 'https://example.test/poster.png',
    intention: { origin: { observation: 'PRIVATE_ORIGIN' } }, designRecordId: 'PRIVATE_ID',
    designRecordUrl: 'https://example.test/PRIVATE_RECORD' });
  moveEventModule(event, { id: 'flow', column: 0 });
  for (const projection of [publicEvents(state), publicationProjection('event', event)]) {
    assert.doesNotMatch(JSON.stringify(projection), /PRIVATE_|intention|workshopLayout|designRecord/);
  }
});

test('a rejected cloud layout save leaves the original snapshot intact and can be retried', async () => {
  const store = createStudioStore(() => { throw new Error('IndexedDB must not open'); });
  const state = emptyStudio();
  saveEvent(state, { title: 'Cloud', body: 'Keep the full body' });
  store.receiveCloud(state, 12);
  store.useCloud(async () => { throw new Error('offline'); });
  const update = next => moveEventModule(next.events[0], { id: 'flow', column: 0 });
  await assert.rejects(store.change(update), /offline/);
  assert.equal(store.state.revision, 12);
  assert.equal(store.state.events[0].workshopLayout, undefined);
  store.useCloud(async (_, revision) => revision + 1);
  await store.change(update);
  assert.equal(store.state.revision, 13);
  assert.equal(store.state.events[0].body, 'Keep the full body');
  assert.equal(eventLayout(store.state.events[0]).columns[0].at(-1), 'flow');
});
