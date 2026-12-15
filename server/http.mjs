export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const cookieName = 'voltbyte_guest';
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function json(value, status = 200, headers = {}) {
  const responseHeaders = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    ...headers
  });
  return Response.json(value, {status, headers: responseHeaders});
}
export async function body(request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    throw new ApiError(415, 'Vui lòng gửi dữ liệu JSON.');
  }
  const raw = await request.text();
  if (raw.length > 16384) throw new ApiError(413, 'Dữ liệu gửi lên quá lớn.');
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  throw new ApiError(400, 'Nội dung yêu cầu không hợp lệ.');
}
export const stmt = (db, sql, ...args) => args.length ? db.prepare(sql).bind(...args) : db.prepare(sql);
export async function ownerOf(token) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
}

export function sessionCookie(request, token, age) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return cookieName+'='+token+'; Path=/; Max-Age='+age+'; HttpOnly; SameSite=Lax'+secure;
}
