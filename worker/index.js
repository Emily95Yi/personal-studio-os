import { wallApi, cleanWalls } from './year-end-wall.js';
import { authenticateCapture, captureApi } from './capture.js';
import { cleanupUploads } from './capture-files.js';
import { storageUsage } from './capture-storage.js';
import { caldavEnabled, createCalDavService } from './caldav-sync.js';
import { authenticate, isConfigured } from './auth.js';
import { feedView, getSource, refreshDue, refreshSource, removeSource, saveSource } from './feed.js';
import { getPlanner, savePlanner, validSnapshot } from './planner.js';
import { normalizeSource, readText } from './source.js';
import { studioCloudApi } from './studio-cloud.js';
import { readStudio } from './capture-state.js';
import { publicEvents } from '../site/public-event-data.js';

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data: https:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
  'X-Robots-Tag': 'noindex',
};

function json(value, status = 200, headers = {}) {
  if (value instanceof ReadableStream) {
    return new Response(value, { status, headers: { ...privateHeaders, 'Content-Type': 'application/json', ...headers } });
  }
  return Response.json(value, { status, headers: { ...privateHeaders, ...headers } });
}

async function body(request, limit) {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') ?? '') ||
      Number(request.headers.get('Content-Length')) > limit) return null;
  try {
    return JSON.parse(await readText(request.body, limit));
  } catch {
    return null;
  }
}

function syncLater(ctx, job) {
  ctx.waitUntil(job.catch(() => {}));
}

async function planner(request, env, ctx, owner, caldav) {
  if (request.method === 'GET') return json(await getPlanner(env.DB, owner));
  if (request.method !== 'PUT') return json({ error: 'method' }, 405);
  const input = await body(request, 256 * 1024);
  if (!input || !Number.isSafeInteger(input.revision) || input.revision < 0 || !validSnapshot(input.snapshot)) {
    return json({ error: 'invalid_planner' }, 400);
  }
  const saved = await savePlanner(env.DB, owner, input.revision, input.snapshot);
  if (saved && caldavEnabled(env)) {
    syncLater(ctx, caldav.enqueue(env, owner, input.snapshot.events).then(() => caldav.run(env, owner)));
  }
  return saved ? json(saved) : json({ error: 'conflict' }, 409);
}

async function caldavApi(request, env, ctx, owner, path, service) {
  const method = request.method;
  if (path === '/api/calendar/caldav' && method === 'GET') {
    if (!caldavEnabled(env)) return json({ enabled: false });
    syncLater(ctx, getPlanner(env.DB, owner)
      .then(data => service.enqueue(env, owner, data.snapshot?.events ?? []))
      .then(() => service.run(env, owner)));
    return json(await service.view(env, owner));
  }
  if (!caldavEnabled(env)) return json({ error: 'not_found' }, 404);
  let result;
  if (path === '/api/calendar/caldav' && method === 'DELETE') {
    result = await service.disconnect(env, owner);
  } else if (path === '/api/calendar/caldav/discover' && method === 'POST') {
    result = await service.discover(env, owner, await body(request, 1024));
  } else if (path === '/api/calendar/caldav/select' && method === 'POST') {
    const input = await body(request, 512);
    result = await service.select(env, owner, input?.id, input?.secondaryId);
    if (!result.error) syncLater(ctx, service.run(env, owner, { manual: true }));
  } else if (path === '/api/calendar/caldav/refresh' && method === 'POST') {
    const busy = await service.run(env, owner, { manual: true }) === false;
    result = await service.view(env, owner);
    if (busy) result.refreshPending = true;
  } else {
    const event = /^\/api\/calendar\/caldav\/event\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/.exec(path);
    if (!event || !['PUT', 'POST'].includes(method)) return json({ error: 'not_found' }, 404);
    const input = await body(request, 64 * 1024);
    result = await (method === 'PUT' ? service.create : service.command)(env, owner, event[1], input);
    if (!result.error) syncLater(ctx, service.run(env, owner, { manual: input?.action === 'accept_remote' }));
  }
  return json(result, result.status ?? 200);
}

async function calendar(request, env, ctx, owner, path) {
  const db = env.DB;
  const method = request.method;
  if (path === '/api/calendar/settings') {
    if (method === 'GET') return json({ configured: Boolean(await getSource(db, owner)) });
    if (method === 'PUT') {
      const input = await body(request, 1024);
      const url = normalizeSource(input?.url);
      if (!url) return json({ error: 'invalid_source' }, 400);
      await saveSource(env, owner, url);
      const row = await getSource(db, owner);
      ctx.waitUntil(refreshSource(env, owner, row).catch(() => {}));
      return json({ configured: true });
    }
    if (method === 'DELETE') {
      await removeSource(db, owner);
      return json({ configured: false });
    }
    return json({ error: 'method' }, 405);
  }
  if (path !== '/api/calendar/feed' && path !== '/api/calendar/refresh') return json({ error: 'not_found' }, 404);
  const manual = path === '/api/calendar/refresh';
  if (method !== (manual ? 'POST' : 'GET')) return json({ error: 'method' }, 405);
  const row = await getSource(db, owner);
  const now = Date.now();
  if (manual && row) {
    await refreshSource(env, owner, row, now);
    return json(feedView(await getSource(db, owner), now));
  }
  if (refreshDue(row, now)) ctx.waitUntil(refreshSource(env, owner, row, now).catch(() => {}));
  return json(feedView(row, now));
}

// Dependency injection is used by isolated tests. The deployed handler always verifies Access.
export function createHandler(authorize = authenticate, caldav = createCalDavService()) {
  return async (request, env, ctx) => {
    const url = new URL(request.url);
    if (!isConfigured(env)) return json({ error: 'unavailable' }, 503);
    if (url.origin !== env.STUDIO_ORIGIN) return json({ error: 'forbidden' }, 403);
    const path = url.pathname;
    if (path === '/api/capture/mobile' || path.startsWith('/api/capture/mobile/')) {
      try {
        const device = await authenticateCapture(request, env);
        if (!device) return json({ error: 'unauthorized' }, 401);
        return await captureApi(request, env, ctx, device.owner, url, { body, json }, device);
      } catch (error) {
        return json({ error: error.captureCode ?? 'unavailable' }, error.status ?? 503);
      }
    }
    const owner = await authorize(request, env);
    if (!owner) return json({ error: 'unauthorized' }, 401);

    if (!path.startsWith('/api/')) {
      const asset = await env.ASSETS.fetch(request);
      const headers = new Headers(asset.headers);
      for (const [name, value] of Object.entries(privateHeaders)) headers.set(name, value);
      return new Response(asset.body, { status: asset.status, headers });
    }
    const captureDownload = request.method === 'GET' && /^\/api\/capture\/items\/[0-9a-f-]{36}\/attachment$/.test(path);
    if ((!captureDownload && request.headers.get('X-Studio-Request') !== '1') ||
        (request.method !== 'GET' && request.headers.get('Origin') !== env.STUDIO_ORIGIN)) {
      return json({ error: 'forbidden' }, 403);
    }
    try {
      if (/^\/api\/year-end-wall(?:\/|$)/.test(path)) return await wallApi(request,env.STUDIO_CONTENT,owner);
      if (path === '/api/capture' || path.startsWith('/api/capture/')) {
        return await captureApi(request, env, ctx, owner, url, { body, json });
      }
      if (path === '/api/storage' && ['GET', 'POST'].includes(request.method)) {
        return json(await storageUsage(env, request.method === 'POST'));
      }
      if (path === '/api/studio/posters') {
        if (request.method !== 'GET') return json({ error: 'method' }, 405);
        if (!env.STUDIO_CONTENT) return json({ error: 'not_found' }, 404);
        const result = await readStudio(env, owner, url.searchParams.get('revision'));
        return result.unchanged ? new Response(null, { status: 204, headers: privateHeaders }) :
          json({ revision: result.row?.revision ?? 0, events: publicEvents(result.state) });
      }
      if (url.pathname === '/api/studio' || url.pathname === '/api/studio/lease') {
        return await studioCloudApi(request, env, ctx, owner, url, { body, json });
      }
      if (url.pathname === '/api/planner') return await planner(request, env, ctx, owner, caldav);
      if (url.pathname === '/api/calendar/caldav' || url.pathname.startsWith('/api/calendar/caldav/')) {
        return await caldavApi(request, env, ctx, owner, url.pathname, caldav);
      }
      return await calendar(request, env, ctx, owner, url.pathname);
    } catch (error) {
      return json({ error: error.captureCode ?? 'unavailable' }, error.status ?? 503);
    }
  };
}

const caldavService = createCalDavService();
export default {
  fetch: createHandler(authenticate, caldavService),
  scheduled(_controller, env, ctx) {
    if (caldavEnabled(env)) syncLater(ctx, caldavService.drain(env));
    syncLater(ctx, cleanupUploads(env));
    syncLater(ctx, cleanWalls(env.STUDIO_CONTENT));
  },
};
