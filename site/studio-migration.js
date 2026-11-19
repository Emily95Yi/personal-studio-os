import { canRelate, collections, currentVersion, eventSections, imageTypes, isSelfBoard, maxAssetBytes,
  objectFor, projectSections, relationKey, validImage } from './studio-data.js';
import { boardRecords, boardSection, canAddSubfolder, contentTypes, discoverCategory, exerciseFields, isDiscoverType, isWorkshopWiki,
  reflectionColors, provenances, resourceKey, statuses, visibilities } from './self-board-data.js';
import { categoryFor, categoryList, explorationTypes, isDefaultCategory, resourceTypes, validEntryTarget } from './board-library-data.js';
import { cardRoles, eventFormats, publicationProjection, toolTypes, toolVisibility, wikiStatuses } from './workshop-library.js';
import { areaFor } from './workshop-event-data.js';
import { reserveCardIdentity, resourceImageIds, resourceValidationContext, validateEventUsage, validateResource } from './workshop-resource-data.js';
import { safeUrl } from './html.js';
import { validateEventWorkspace } from './workshop-event-layout.js';

export const transferFormat = 'yistudio-transfer-v1';
export const rawFormat = 'yistudio-indexeddb-v1';
export const mappingFormat = 'yistudio-mapping-v1';
export const maxTransferBytes = 50 * 1024 * 1024;
const has = Object.hasOwn;
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const require = (condition, message) => { if (!condition) throw new Error(message); };

export function studioExport(state) {
  return { format: transferFormat, ...Object.fromEntries(collections.map(key => [key, key === 'content' ? state.content.filter(isSelfBoard) : state[key] ?? []])) };
}

export function validatePinnedResources(before, after) {
  const pinned = new Map(before.relations.filter(edge => edge.versionId).map(edge => [relationKey(edge), edge.versionId]));
  if (!pinned.size) return;
  const oldContent = new Map(before.content.map(row => [row.id, row]));
  const newContent = new Map(after.content.map(row => [row.id, row]));
  const oldAssets = new Map(before.assets.map(row => [row.id, row]));
  const newAssets = new Map(after.assets.map(row => [row.id, row]));
  for (const edge of after.relations) {
    if (!edge.versionId || pinned.get(relationKey(edge)) !== edge.versionId) continue;
    const id = edge.sourceType === 'discover' ? edge.sourceId : edge.targetId;
    const previous = oldContent.get(id)?.revisions?.find(row => row.id === edge.versionId);
    const saved = newContent.get(id)?.revisions?.find(row => row.id === edge.versionId);
    require(previous && saved && canonical(previous) === canonical(saved), '不能改写 Event 已固定的资源版本。');
    const ids = [...resourceImageIds(previous), previous.coverAssetId, ...(previous.assetIds ?? [])].filter(Boolean);
    for (const assetId of ids) {
      const old = oldAssets.get(assetId);
      const next = newAssets.get(assetId);
      require(old && next && (old === next || ['name', 'mime', 'data'].every(field => old[field] === next[field])),
        '不能覆盖 Event 已固定版本的图片或附件。');
    }
  }
}

function field(value, path) {
  require(Array.isArray(path) && path.every(key => typeof key === 'string' || Number.isInteger(key)), '字段路径须为数组。');
  for (const key of path) {
    if (value == null || !has(value, key)) return undefined;
    value = value[key];
  }
  return value;
}

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (plain(value)) return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
    .map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}

function legacyId(namespace, store, key, slot) {
  require(nonempty(store) && key !== undefined && (slot === undefined || nonempty(slot)), '旧记录引用缺少 store、key 或有效的 slot。');
  return 'legacy:' + canonical([namespace, store, key, slot ?? 'record']);
}

function mapValue(template, source) {
  if (Array.isArray(template)) return template.map(value => mapValue(value, source)).filter(value => value !== undefined);
  if (!plain(template)) return template;
  const keys = Object.keys(template);
  if (keys.length === 1) {
    if (has(template, '$field')) return field(source.value, template.$field);
    if (has(template, '$key')) return source.key;
    if (has(template, '$id')) return legacyId(source.namespace, source.store, source.key, template.$id);
    if (has(template, '$ref')) {
      const ref = template.$ref;
      require(plain(ref), '旧记录引用格式不正确。');
      const key = has(ref, 'key') ? ref.key : field(source.value, ref.path);
      if (key === undefined && ref.optional === true) return undefined;
      return legacyId(source.namespace, ref.store, key, ref.slot);
    }
  }
  return Object.fromEntries(Object.entries(template).flatMap(([key, value]) => {
    const mapped = mapValue(value, source);
    return mapped === undefined ? [] : [[key, mapped]];
  }));
}

export function mapLegacyArchive(raw, mapping) {
  require(raw?.format === rawFormat && nonempty(raw.database) && Number.isInteger(raw.version) &&
    Array.isArray(raw.stores), '无法读取原始 IndexedDB 导出。');
  require(mapping?.format === mappingFormat && mapping.database === raw.database && mapping.version === raw.version &&
    nonempty(mapping.namespace) && Array.isArray(mapping.rules), '映射与原始数据库名称或版本不匹配。');
  const stores = new Map();
  for (const store of raw.stores) {
    require(nonempty(store?.name) && !stores.has(store.name) && Array.isArray(store.rows), '原始数据表格式不正确。');
    stores.set(store.name, store);
  }
  for (const rule of mapping.rules) {
    require(stores.has(rule?.store) && Array.isArray(rule.outputs) && (rule.outputs.length || rule.keepRaw === true),
      '映射规则缺少有效的数据表或输出。');
    require(rule.when === undefined || (plain(rule.when) && Array.isArray(rule.when.path) && has(rule.when, 'equals')),
      '映射条件缺少字段路径或比较值。');
  }

  const transfer = { format: transferFormat, ...Object.fromEntries(collections.map(key => [key, []])) };
  const retained = [];
  for (const [store, { rows }] of stores) {
    for (const row of rows) {
      require(plain(row) && has(row, 'key') && has(row, 'value'), '原始记录缺少 key 或 value。');
      const rules = mapping.rules.filter(rule => rule.store === store &&
        (!rule.when || canonical(field(row.value, rule.when.path)) === canonical(rule.when.equals)));
      const outputs = rules.flatMap(rule => rule.outputs);
      if (!outputs.length) {
        retained.push({ store, key: row.key, reason: rules.length ? '保留在原始导出' : '未映射' });
      }
      for (const output of outputs) {
        require(collections.includes(output?.to) && plain(output.fields), '映射输出缺少有效的类型或字段。');
        const source = { namespace: mapping.namespace, store, key: row.key, value: row.value };
        const record = mapValue(output.fields, source);
        record.id ??= legacyId(mapping.namespace, store, row.key, output.slot);
        transfer[output.to].push(record);
      }
    }
  }
  return { transfer, retained };
}

function optionalFields(row, fields, label) {
  for (const key of fields) {
    require(row[key] == null || typeof row[key] === 'string', label + ' 的 ' + key + ' 须为文字。');
  }
}

function optionalList(row, key, label) {
  require(row[key] == null || (Array.isArray(row[key]) && row[key].every(nonempty)), label + ' 的 ' + key + ' 须为文字列表。');
}

function validateLibrary(state) {
  const title = (row, length) => require(nonempty(row.title) && row.title.length <= length, '名称无效：' + row.id);
  const rank = row => require(Number.isSafeInteger(row.order) && row.order >= 0, '排序无效：' + row.id);
  const categoryNames = new Set(['inbox']);
  for (const row of state.collectionCategories) {
    title(row, 100);
    rank(row);
    require(row.id !== 'all' && row.id !== 'inbox' && typeof row.hidden === 'boolean' &&
      (row.removed == null || (row.removed === true && isDefaultCategory(row.id))) &&
      Array.isArray(row.statuses) && row.statuses.every(value => nonempty(value) && value.length <= 60),
    '收藏分类或状态无效：' + row.title);
  }
  for (const row of categoryList(state)) {
    const name = row.title.trim().toLowerCase();
    require(!categoryNames.has(name), '有同名的收藏分类：' + row.title);
    categoryNames.add(name);
  }
  const folders = new Map();
  for (const row of state.collectionFolders) {
    title(row, 100);
    optionalFields(row, ['createdAt', 'updatedAt'], row.title);
    require(nonempty(row.categoryId) && categoryFor(state, row.categoryId), '收藏文件夹缺少所属分类：' + row.title);
    folders.set(row.id, row);
  }
  const urls = new Set(boardRecords(state, true).filter(row => boardSection(row) === 'discover')
    .map(row => resourceKey(row.sourceUrl)).filter(Boolean));
  for (const row of state.collectionItems) {
    title(row, 200);
    optionalFields(row, ['description', 'notes', 'coverUrl', 'url', 'status', 'folderId', 'createdAt', 'updatedAt', 'deletedAt'], row.title);
    optionalList(row, 'tags', row.title);
    require(Array.isArray(row.tags) && typeof row.categoryId === 'string' && categoryFor(state, row.categoryId) &&
      (!row.folderId || folders.get(row.folderId)?.categoryId === row.categoryId) && has(resourceTypes, row.resourceType) &&
      (!row.coverUrl || resourceKey(row.coverUrl).startsWith('https:')), '收藏的分类、文件夹、封面或资源类型无效：' + row.title);
    if (row.url) {
      const key = resourceKey(row.url);
      require(key && (row.deletedAt || !urls.has(key)), '收藏链接无效或已存在：' + row.title);
      if (!row.deletedAt) urls.add(key);
    }
  }
  for (const row of state.explorationTopics) {
    title(row, 200);
    optionalFields(row, ['description', 'icon', 'coverUrl', 'createdAt', 'updatedAt', 'deletedAt'], row.title);
    optionalList(row, 'tags', row.title);
    require(Array.isArray(row.tags) && (!row.icon || row.icon.length <= 16) &&
      (!row.coverUrl || resourceKey(row.coverUrl).startsWith('https:')), '探索主题的标签、图标或封面无效：' + row.title);
  }
  const entryTypeNames = new Set();
  const entryTypeIds = new Set();
  for (const row of explorationTypes(state, { includeRetired: true })) {
    title(row, 40);
    const name = row.title.trim().toLowerCase();
    require(has(reflectionColors, row.color) && (row.retired == null || typeof row.retired === 'boolean') &&
      (row.retired || !entryTypeNames.has(name)), '探索条目类型缺少有效颜色或名称重复：' + row.title);
    if (!row.retired) entryTypeNames.add(name);
    entryTypeIds.add(row.id);
  }
  for (const row of state.explorationEntries) {
    title(row, 200);
    rank(row);
    optionalFields(row, ['body', 'url', 'createdAt', 'updatedAt'], row.title);
    require(objectFor(state, 'topic', row.topicId) && entryTypeIds.has(row.type) &&
      (!row.url || (row.type === 'reference' && resourceKey(row.url))) &&
      (!row.reference || (row.type === 'reference' && plain(row.reference) && validEntryTarget(state, row.topicId, row.reference))),
    '探索条目的主题、类型或引用无效：' + row.title);
  }
}

function validateRecords(state, verifiedAssets) {
  const folders = new Map(state.boardFolders.map(folder => [folder.id, folder]));
  const labels = new Map(state.reflectionLabels.map(label => [label.id, label]));
  for (const folder of folders.values()) {
    require(nonempty(folder.title) && nonempty(folder.category), '文件夹缺少名称或分类：' + folder.id);
    optionalFields(folder, ['parentId'], folder.title);
    require(folder.pinned == null || typeof folder.pinned === 'boolean', '文件夹置顶状态无效：' + folder.title);
    require(!folder.parentId || canAddSubfolder(folders.get(folder.parentId), folder.category),
      '文件夹的上级目录无效：' + folder.title);
  }
  for (const label of labels.values()) {
    require(nonempty(label.name) && Object.hasOwn(reflectionColors, label.color), '卡片标签缺少名称或有效颜色：' + label.id);
  }
  const assets = new Map(state.assets.map(asset => [asset.id, asset]));
  function validateAssets(row, label) {
    optionalList(row, 'assetIds', label);
    for (const id of row.assetIds ?? []) require(assets.has(id), label + ' 缺少附件 ' + id);
    if (row.coverAssetId) {
      const image = assets.get(row.coverAssetId);
      require(image && validImage(image), label + ' 缺少可读的封面或海报。');
    } else {
      const url = row.posterUrl || row.coverUrl;
      require(!url || safeUrl(url), label + ' 的封面或海报须引用已导出的附件或有效图片地址。');
    }
  }

  for (const asset of state.assets) {
    // A cloud delta reuses untouched assets from an already validated snapshot.
    if (verifiedAssets?.has(asset)) continue;
    const data = asset.data;
    require(nonempty(asset.name) && nonempty(asset.mime) && /^[\w.+-]+\/[\w.+-]+$/.test(asset.mime) &&
      nonempty(data) && data.length <= Math.ceil(maxAssetBytes / 3) * 4 && data.length % 4 === 0 &&
      /^[A-Za-z0-9+/]*={0,2}$/.test(data), '附件格式或大小无效：' + asset.id);
  }

  const dictionary = name => new Set(state[name].map(row => {
    require(nonempty(row.title) && row.title.length <= 80, '标签或卡组名称无效：' + row.id);
    return row.id;
  }));
  const tagIds = dictionary('workshopTags');
  const cardSetIds = dictionary('cardSets');
  const resourceContext = resourceValidationContext(state);
  const deckProfiles = new Set();
  const cardNumbers = new Set();
  const sessions = new Map(state.sessions.map(row => [row.id, row]));
  const validOrder = value => value == null || (Number.isSafeInteger(value) && value >= 0);
  const validateUse = (row, eventId, label) => {
    optionalFields(row, ['workshopRole', 'workshopUsage', 'workshopQuantity'], label);
    optionalList(row, 'workshopFlowIds', label);
    if (row.usage !== undefined) {
      require(eventId, '资源用法须属于本场 Event：' + label);
      validateEventUsage(row.usage);
    }
    const ids = row.workshopFlowIds ?? [];
    require(ids.length === new Set(ids).size && ids.every(id => {
      const session = sessions.get(id);
      return session?.ownerType === 'event' && session.ownerId === eventId &&
        areaFor(session.section) === 'flow' && !session.workshopArchivedAt;
    }), '资源的流程关联无效：' + label);
  };
  for (const row of state.interactiveTools) {
    require(nonempty(row.title) && row.title.length <= 200 && has(toolTypes, row.type) && has(toolVisibility, row.visibility) &&
      typeof row.appLocation === 'string' && (!row.appLocation || (safeUrl(row.appLocation) && !row.appLocation.startsWith('./'))),
    '互动工具字段无效：' + row.id);
    optionalFields(row, ['description', 'audience', 'version', 'createdAt', 'updatedAt'], row.title);
  }
  for (const [kind, rows] of [['event', state.events], ['tool', state.interactiveTools]]) {
    for (const row of rows) if (row.workshopPublication != null) {
      const publication = row.workshopPublication;
      const expected = publicationProjection(kind, row);
      require(plain(publication) && nonempty(publication.preparedAt) && plain(publication.preview) &&
        Object.keys(publication.preview).length === Object.keys(expected).length &&
        Object.entries(expected).every(([key, value]) => typeof value === 'string' && publication.preview[key] === value),
      '发布预览无效：' + row.id);
    }
  }

  for (const key of ['projects', 'events', 'content']) {
    for (const row of state[key]) {
      const unified = key === 'content' && Object.hasOwn(contentTypes, row.type);
      const label = row.title || row.id;
      if (key === 'content') {
        validateResource(row, row, resourceContext);
        if (!row.deletedAt) reserveCardIdentity(row, deckProfiles, cardNumbers);
        if (!unified && Array.isArray(row.revisions)) {
          for (const version of row.revisions.filter(plain)) validateResource(version, row, resourceContext, { historical: true });
        }
      }
      require(nonempty(row.title) || (unified && (nonempty(row.body) || nonempty(row.sourceUrl) || row.assetIds?.length || row.coverAssetId)),
        '记录缺少内容：' + row.id);
      if (unified) {
        optionalList(row, 'topics', label);
        optionalFields(row, ['summary', 'type', 'status', 'provenance', 'visibility', 'parentContentId', 'revisionGroupId',
          'notionPageId', 'originalPath', 'originalBlockRange', 'deletedAt', 'series', 'sourceCollection', 'discoverCategory', 'folderId', 'reflectionLabelId',
          'trigger', 'question', 'experiment', 'excerpt', 'personalNotes', 'aiNotes', ...Object.keys(exerciseFields)], label);
        require((!row.status || Object.hasOwn(statuses, row.status)) && Object.hasOwn(provenances, row.provenance) &&
          Object.hasOwn(visibilities, row.visibility), '内容状态、来源或可见性无效：' + label);
        if (row.folderId) require(isDiscoverType(row.type) && folders.get(row.folderId)?.category === discoverCategory(row),
          '知识条目缺少对应文件夹：' + label);
        if (row.reflectionLabelId) require(labels.has(row.reflectionLabelId), '灵感记录缺少对应标签：' + label);
        if (row.parentContentId) {
          const parent = objectFor(state, 'discover', row.parentContentId);
          require(row.type === 'draft' && isSelfBoard(parent) && row.id !== parent.id, '草稿缺少来源文章：' + label);
        }
        if (row.revisions != null) {
          require(Array.isArray(row.revisions), '内容历史须为列表：' + label);
          const ids = new Set();
          for (const version of row.revisions) {
            require(plain(version) && nonempty(version.id) && !ids.has(version.id) &&
              typeof version.body === 'string', '内容历史版本无效：' + label);
            optionalFields(version, ['title', 'summary', 'createdAt', 'provenance', 'sourceUrl', 'sourceInfo'], label);
            validateAssets(version, label);
            validateResource(version, row, resourceContext, { historical: true });
            ids.add(version.id);
          }
        }
      }
      optionalFields(row, ['description', 'body', 'coverAssetId', 'coverUrl', 'posterUrl', 'sourceInfo', 'sourceUrl',
        'date', 'time', 'location', 'fee', 'theme', 'createdAt', 'updatedAt', 'contentType', 'category', 'primaryWorkspace'], row.title);
      optionalList(row, 'tags', row.title);
      optionalList(row, 'domains', row.title);
      optionalList(row, 'views', row.title);
      validateAssets(row, row.title);
      if (key !== 'content') {
        optionalList(row, 'tagIds', label);
        require((row.tagIds ?? []).every(id => tagIds.has(id)), '找不到 Workshop 标签：' + label);
      } else if (row.wikiStatus != null) {
        require(isWorkshopWiki(row) && has(wikiStatuses, row.wikiStatus), '共通资源状态无效：' + label);
      }
      if (key === 'events') {
        validateEventWorkspace(row);
        require(validOrder(row.workshopOrder) && validOrder(row.workshopGroupOrder), 'Event 排序无效：' + label);
        optionalList(row, 'formats', label);
        require((row.formats ?? []).every(format => has(eventFormats, format)), '活动形式无效：' + label);
        if (row.cardUses != null) {
          require(Array.isArray(row.cardUses) && row.cardUses.every(use => plain(use) && cardSetIds.has(use.cardSetId) &&
            has(cardRoles, use.role) && typeof use.usageNote === 'string') &&
            new Set(row.cardUses.map(use => use.cardSetId)).size === row.cardUses.length, '卡组用法无效：' + label);
          row.cardUses.forEach(use => validateUse(use, row.id, label));
        }
        if (row.workshopResources != null) {
          require(Array.isArray(row.workshopResources), 'Event 资源须为列表：' + label);
          const ids = new Set();
          const references = new Set();
          for (const resource of row.workshopResources) {
            require(plain(resource) && nonempty(resource.id) && !ids.has(resource.id) &&
              (resource.kind === 'asset' ? assets.has(resource.assetId) :
                resource.kind === 'link' ? nonempty(resource.url) && safeUrl(resource.url) :
                  resource.kind === 'material' && nonempty(resource.title)), 'Event 资源无效：' + label);
            optionalFields(resource, ['title', 'role'], label);
            const key = JSON.stringify([resource.kind, resource.assetId ?? resource.url ?? resource.title]);
            require(!references.has(key), 'Event 资源重复：' + label);
            references.add(key);
            ids.add(resource.id);
            validateUse(resource, row.id, label);
          }
        }
        require(row.projectId == null || row.projectId === '' || objectFor(state, 'project', row.projectId),
          row.title + ' 的所属 Project 已不可用。');
        require(row.attendeeCount == null || typeof row.attendeeCount === 'string' ||
          (Number.isInteger(row.attendeeCount) && row.attendeeCount >= 0), row.title + ' 的人数无效。');
      }
      if (key === 'projects') require(validOrder(row.workshopOrder), 'Project 排序无效：' + label);
    }
  }

  function validOrigin(session, sourceId) {
    const original = sessions.get(sourceId);
    return session.ownerType === 'event' && original?.ownerType === 'project' ? original : null;
  }

  const adoptions = new Set();
  for (const session of state.sessions) {
    const sections = session.ownerType === 'project' ? projectSections : session.ownerType === 'event' ? eventSections : {};
    require(objectFor(state, session.ownerType, session.ownerId) && has(sections, session.section) &&
      Array.isArray(session.versions), '文档缺少有效归属、类型或版本：' + session.id);
    optionalFields(session, ['createdAt', 'updatedAt'], session.id);
    optionalFields(session, ['workshopArchivedAt'], session.id);
    require(validOrder(session.workshopOrder) && (!session.workshopArchivedAt ||
      (session.ownerType === 'event' && areaFor(session.section) === 'flow')), '流程状态无效：' + session.id);
    const ids = new Set();
    if (session.adoptedFrom) {
      require(validOrigin(session, session.adoptedFrom), '文档的采用来源无效：' + session.id);
      const pair = JSON.stringify([session.ownerId, session.adoptedFrom]);
      require(!adoptions.has(pair), '同一 Event 重复采用同一来源：' + session.id);
      adoptions.add(pair);
    }
    for (const version of session.versions) {
      require(plain(version) && nonempty(version.id) && !ids.has(version.id) && nonempty(version.title) &&
        typeof version.body === 'string', '文档版本无效：' + session.id);
      ids.add(version.id);
      optionalFields(version, ['sourceInfo', 'sourceUrl', 'createdAt'], version.title);
      optionalFields(version, ['workshopPrompts', 'workshopNotes'], version.title);
      require(validOrder(version.workshopMinutes), '流程时长无效：' + version.title);
      validateAssets(version, version.title);
      if (version.source) {
        const source = version.source;
        require(plain(source) && session.adoptedFrom === source.sessionId && ['custom', 'adopted'].includes(source.mode) &&
          validOrigin(session, source.sessionId)?.versions?.some(row => row.id === source.versionId),
        '文档版本缺少 Project 来源：' + version.title);
      }
    }
    require(ids.has(session.currentVersionId), '找不到当前版本：' + session.id);
  }

  const edges = new Set();
  for (const edge of state.relations) {
    require(canRelate(state, edge.sourceType, edge.sourceId, edge.targetType, edge.targetId) && nonempty(edge.relationType),
      '关联缺少可用的对象或类型：' + edge.id);
    optionalFields(edge, ['createdAt', 'versionId'], edge.id);
    const eventId = edge.sourceType === 'event' ? edge.sourceId : edge.targetType === 'event' ? edge.targetId : undefined;
    validateUse(edge, eventId, edge.id);
    if (edge.versionId) {
      const eventIsSource = edge.sourceType === 'event' && edge.targetType === 'discover';
      const eventIsTarget = edge.targetType === 'event' && edge.sourceType === 'discover';
      const item = (eventIsSource || eventIsTarget) && objectFor(state, 'discover', eventIsSource ? edge.targetId : edge.sourceId);
      require(isWorkshopWiki(item) && item.revisions?.some(version => version.id === edge.versionId),
        '固定版本缺少关联的共通资源历史：' + edge.id);
    }
    const pair = relationKey(edge);
    require(!edges.has(pair), '同一对对象有重复关联：' + edge.id);
    edges.add(pair);
  }
  validateLibrary(state);
}

export function previewMigration(state, transfer, retained = [], { verifiedAssets } = {}) {
  require(transfer?.format === transferFormat, '请选择 Studio 迁移包或带映射的 IndexedDB 导出。');
  const next = { revision: state.revision };
  const conflicts = [];
  const additions = [];
  const counts = {};
  for (const collection of collections) {
    const rows = transfer[collection] ?? [];
    require(Array.isArray(rows), collection + ' 须为列表。');
    const stored = state[collection] ?? [];
    const existing = new Map(stored.map(row => [row.id, row]));
    const incoming = new Set();
    next[collection] = [...stored];
    counts[collection] = { added: 0, duplicate: 0, conflict: 0 };
    for (const row of rows) {
      require(plain(row) && nonempty(row.id) && row.id.length <= 2000, collection + ' 有无效 ID。');
      require(!incoming.has(row.id), collection + ' 有重复的迁移 ID：' + row.id);
      incoming.add(row.id);
      const prior = existing.get(row.id);
      if (prior) {
        if (canonical(prior) === canonical(row)) counts[collection].duplicate += 1;
        else {
          counts[collection].conflict += 1;
          conflicts.push({ collection, id: row.id, label: row.title || row.name || row.id });
        }
      } else {
        require(collection !== 'content' || isSelfBoard(row), '迁移的资料须属于 Self-board：' + row.id);
        next[collection].push(row);
        counts[collection].added += 1;
        additions.push({ collection, id: row.id, label: row.title || row.name || currentVersion(row.versions ? row : null)?.title || row.id });
      }
    }
  }
  if (!conflicts.length) validateRecords(next, verifiedAssets);
  return { next, counts, additions, conflicts, retained, integrity: {
    images: next.assets.filter(asset => imageTypes.includes(asset.mime)).length,
    covers: [...next.projects, ...next.events, ...next.content, ...next.collectionItems, ...next.explorationTopics]
      .filter(row => row.coverAssetId || row.coverUrl || row.posterUrl).length,
    versions: next.sessions.reduce((total, session) => total + (session.versions?.length ?? 0), 0),
    relations: next.relations.length,
  } };
}

export function importMigration(state, transfer, expectedRevision, retained = []) {
  require(state.revision === expectedRevision, 'Studio 数据已变化，请重新预览。');
  const plan = previewMigration(state, transfer, retained);
  require(!plan.conflicts.length && plan.additions.length, '没有可安全导入的新记录。');
  for (const key of collections) state[key] = plan.next[key];
  return plan;
}
