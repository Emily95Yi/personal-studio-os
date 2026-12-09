import { participantDefaults, migrateParticipantDraft } from './year-end-participant-model.js';
import { eventConfig } from './year-end-config.js';
export const DB_NAME = 'yiqiyihui-experience';
export const draftKey = mode => eventConfig.eventId + ':' + mode + ':default';
export function newDraft(mode) {
  return { key: draftKey(mode), eventId: eventConfig.eventId, mode, draftId: 'default', schemaVersion: 1,
    currentStepId: mode === 'public' ? '01' : '00', currentSubStepId: '0', started: false,
    createdAt: new Date().toISOString(), records: {}, selectedCards: {}, drawnCards: {},
    selectedWheelCard: null, selectedWheelDimension: null, composition: [], savedComposition: null, ...(mode==='participant'?participantDefaults():{}) };
}
// Additive migration: never reset records for a new application version.
export function migrateDraft(value, mode) {
  if (!value) return newDraft(mode);
  if (value.schemaVersion > eventConfig.schemaVersion) throw new Error('这份记录来自较新版本，请更新页面后再打开。');
  const restored={ ...newDraft(mode), ...value, schemaVersion: eventConfig.schemaVersion };
  // Preserve the original migration marker before merging fresh-draft defaults.
  return mode==='participant'?migrateParticipantDraft({...restored,participantMemoVersion:value.participantMemoVersion,participantDimensionNames:value.participantDimensionNames}):restored;
}
let database;
export function openDatabase() {
  return database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'photoId' }).createIndex('draftKey', 'draftKey');
    };
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); database = null; }; resolve(request.result); };
    request.onerror = () => { database = null; reject(request.error); };
    request.onblocked = () => { database = null; reject(new Error('请关闭其他旧版体验页面后重试。')); };
  });
}
async function transaction(stores, mode, action) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode); let result;
    tx.oncomplete = () => resolve(typeof result === 'function' ? result() : result);
    tx.onerror = () => reject(tx.error ?? new Error('本机存储暂不可用'));
    tx.onabort = () => reject(tx.error ?? new Error('本机保存被中断'));
    try { result = action(tx); } catch (error) { tx.abort(); reject(error); }
  });
}
export async function loadDraft(mode) {
  return migrateDraft(await transaction(['drafts'], 'readonly', tx => {
    const req = tx.objectStore('drafts').get(draftKey(mode)); return () => req.result;
  }), mode);
}
export function saveDraft(draft, { photos = [], deletePhotoIds = [] } = {}) {
  const snapshot = structuredClone(draft);
  snapshot.updatedAt = new Date().toISOString();
  return transaction(['drafts', 'photos'], 'readwrite', tx => {
    tx.objectStore('drafts').put(snapshot);
    for (const photo of photos) tx.objectStore('photos').put({ ...photo, draftKey: draft.key });
    for (const id of deletePhotoIds) tx.objectStore('photos').delete(id);
  });
}
export function loadPhotos(mode) {
  return transaction(['photos'], 'readonly', tx => {
    const req = tx.objectStore('photos').index('draftKey').getAll(draftKey(mode)); return () => req.result;
  });
}
export function clearDraft(mode) {
  return transaction(['drafts', 'photos'], 'readwrite', tx => {
    tx.objectStore('drafts').delete(draftKey(mode));
    const req = tx.objectStore('photos').index('draftKey').openCursor(IDBKeyRange.only(draftKey(mode)));
    req.onsuccess = () => { const cursor = req.result; if (cursor) { cursor.delete(); cursor.continue(); } };
  });
}
export function record(draft, slot) { return draft.records[slot] ??= { slotId: slot, memo: '', photoIds: [] }; }
export function storageMessage(error) {
  return error?.name === 'QuotaExceededError' ? '本机空间不足，保存失败。请先导出已有记录，再释放空间并重试。' :
    '保存失败，请重试。浏览器可能限制了本地存储；请保留页面并先导出手帐。';
}
