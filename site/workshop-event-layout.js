// Presentation only: Sessions, resource references and Flow ordering remain authoritative.
import { safeUrl } from './html.js';

export const moduleLabels = {
  intention: '初衷与期待', overview: 'Overview / 活动信息', recruitment: '活动介绍与招募',
  visual: '视觉与海报', 'design-evolution': '设计演变', flow: 'Flow / 活动流程',
  resources: 'Resources / 资源', preparation: 'Preparation / 执行准备',
  records: 'Records / 现场记录', review: 'Review / 复盘与延续',
};
export const defaultColumns = [
  ['intention', 'overview', 'recruitment', 'visual', 'design-evolution'],
  ['flow', 'resources', 'preparation', 'records', 'review'],
];
export const moduleForSection = section => ({
  facilitation: 'flow', questions: 'flow', artifact: 'resources', notes: 'records', session: 'records',
}[section] || section);

// Missing/new modules are appended to their default column; saved order is never rewritten on read.
export function eventLayout(event) {
  const seen = new Set();
  const columns = defaultColumns.map((_, i) => (event.workshopLayout?.columns?.[i] ?? []).filter(id => {
    if (!Object.hasOwn(moduleLabels, id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  }));
  defaultColumns.forEach((ids, i) => ids.forEach(id => { if (!seen.has(id)) columns[i].push(id); }));
  return { columns, collapsed: { ...event.workshopLayout?.collapsed } };
}

export function moveEventModule(event, { id, column, before }) {
  if (!Object.hasOwn(moduleLabels, id) || ![0, 1].includes(column)) throw new Error('模块位置已不可用。');
  if (id === before) return;
  const layout = eventLayout(event);
  const columns = layout.columns.map(ids => ids.filter(key => key !== id));
  const index = before == null ? columns[column].length : columns[column].indexOf(before);
  if (index < 0) throw new Error('模块位置已变化，请重试。');
  columns[column].splice(index, 0, id);
  event.workshopLayout = { ...event.workshopLayout, ...layout, columns };
}

export function collapseEventModule(event, id, collapsed) {
  if (!Object.hasOwn(moduleLabels, id)) throw new Error('模块已不可用。');
  const layout = eventLayout(event);
  layout.collapsed[id] = Boolean(collapsed);
  event.workshopLayout = { ...event.workshopLayout, ...layout };
}

// These paths are the exact event-planning-v1 intention paths, not a second summary schema.
export const originFields = {
  observation: '观察与主题起点', personalStartingPoint: '个人的出发点', whyThisThemeNow: '为什么是现在',
  coreQuestion: '核心问题', initialHypothesis: '最初的假设',
};
export const closingFields = {
  questionToReturnTo: '想重新回到的问题', messageToOffer: '想送出的回应', closingPrompt: '结束时的邀请',
  smallTakeHomePractice: '可以带走的微小实践',
};

export function readIntention(data, previous = {}) {
  previous ??= {};
  const text = name => String(data.get(name) ?? '');
  const group = (path, fields) => ({ ...previous[path], ...Object.fromEntries(Object.keys(fields).map(key =>
    [key, text('intention.' + path + '.' + key)])) });
  const invitation = previous.invitation ?? {};
  const rows = (kind, keys) => {
    const ids = data.getAll('intention.' + kind + '.id');
    return ids.map((id, i) => ({ ...invitation[kind]?.find(row => row.id === id), id,
      ...Object.fromEntries(keys.map(key => [key, text('intention.' + kind + '.' + i + '.' + key)])) }))
      .filter(row => keys.some(key => row[key].trim()));
  };
  return { ...previous, origin: group('origin', originFields), closingEcho: group('closingEcho', closingFields),
    invitation: { ...invitation, awareness: rows('awareness', ['possibility', 'questionToNotice']),
      practice: rows('practice', ['action', 'whenOrWhere']),
      experienceQualities: data.getAll('intention.quality').map(String).filter(value => value.trim()),
      notPrescribedOutcomes: text('intention.notPrescribedOutcomes') } };
}

export function validateEventWorkspace(event) {
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const require = (condition, label) => { if (!condition) throw new Error('Event ' + label + '无效。'); };
  const texts = (row, keys) => {
    require(plain(row), '初衷字段');
    keys.forEach(key => require(row[key] == null || typeof row[key] === 'string', '初衷文字'));
  };
  const layout = event.workshopLayout;
  if (layout != null) {
    require(plain(layout) && Array.isArray(layout.columns) && layout.columns.length === 2 &&
      layout.columns.every(Array.isArray), '模块布局');
    const ids = layout.columns.flat();
    require(ids.every(id => Object.hasOwn(moduleLabels, id)) && new Set(ids).size === ids.length, '模块顺序');
    require(layout.collapsed == null || (plain(layout.collapsed) && Object.entries(layout.collapsed)
      .every(([id, value]) => Object.hasOwn(moduleLabels, id) && typeof value === 'boolean')), '模块折叠状态');
  }
  const intention = event.intention;
  if (intention != null) {
    require(plain(intention), '初衷');
    if (intention.origin != null) texts(intention.origin, Object.keys(originFields));
    if (intention.closingEcho != null) texts(intention.closingEcho, Object.keys(closingFields));
    if (intention.invitation != null) {
      const invitation = intention.invitation;
      texts(invitation, ['notPrescribedOutcomes']);
      for (const [kind, keys] of [['awareness', ['possibility', 'questionToNotice']], ['practice', ['action', 'whenOrWhere']]]) {
        if (invitation[kind] == null) continue;
        require(Array.isArray(invitation[kind]), '期待列表');
        const ids = new Set();
        for (const row of invitation[kind]) {
          texts(row, keys);
          require(typeof row.id === 'string' && row.id.trim() && !ids.has(row.id), '期待条目 ID');
          ids.add(row.id);
        }
      }
      require(invitation.experienceQualities == null || (Array.isArray(invitation.experienceQualities) &&
        invitation.experienceQualities.every(value => typeof value === 'string')), '体验质地');
    }
  }
  require(event.designRecordId == null || typeof event.designRecordId === 'string', '设计记录 ID');
  require(event.designRecordUrl == null || event.designRecordUrl === '' || Boolean(safeUrl(event.designRecordUrl)), '设计记录链接');
}
