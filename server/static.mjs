export const mediaTypes = {
  html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8',
  css:'text/css; charset=utf-8', svg:'image/svg+xml', jpg:'image/jpeg',
  webp:'image/webp', woff2:'font/woff2'
};
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  "script-src 'self' https://accounts.google.com/gsi/client",
  "style-src 'self' https://accounts.google.com/gsi/style",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://accounts.google.com/gsi/",
  "frame-src https://accounts.google.com/gsi/"
].join('; ');
function headersFor(request, filename) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Content-Security-Policy': contentSecurityPolicy,
    'Cache-Control': 'no-store'
  };
  if (new URL(request.url).protocol === 'https:') {
    headers['Strict-Transport-Security'] = 'max-age=31536000';
  }
  if (filename.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=3600';
  return headers;
}
export function assetResponse(request, bytes, filename) {
  const headers = headersFor(request, filename);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null,{status:405,headers:{...headers,Allow:'GET, HEAD'}});
  if (!bytes) return new Response('Not found',{status:404,headers});
  headers['Content-Type'] = mediaTypes[filename.split('.').pop()]||'application/octet-stream';
  return new Response(request.method==='HEAD'?null:bytes,{headers:{
    ...headers
  }});
}
export const assetPath = pathname => pathname==='/'?'/index.html':pathname;
