import { wallApi } from '../worker/year-end-wall.js';

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      const upload = /^\/api\/year-end-wall\/[a-f0-9-]{36}$/.test(pathname);
      if (!upload || request.method !== 'POST' ||
          request.headers.get('Origin') !== origin ||
          request.headers.get('X-Studio-Request') !== '1' ||
          request.headers.has('X-Wall-Host')) {
        return new Response(null, { status: 403 });
      }
      return wallApi(request, env.WALL_BUCKET, null);
    }
    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    response.headers.set('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    return response;
  }
};
