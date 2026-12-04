export const mediaTypes = {
  html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8', svg:'image/svg+xml', jpg:'image/jpeg',
  webp:'image/webp', woff2:'font/woff2'
};
export function assetResponse(request, bytes, filename) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if (!bytes) return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:bytes,{headers:{
    'Content-Type':mediaTypes[filename.split('.').pop()]||'application/octet-stream',
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':filename.startsWith('/assets/')?'public, max-age=3600':'no-cache'
  }});
}
export const assetPath = pathname => pathname==='/'?'/index.html':pathname;
