import {compare, getRounds, hash} from 'bcryptjs';
import {createRemoteJWKSet, jwtVerify} from 'jose';
import {ApiError, body, json, ownerOf, sessionCookie, stmt} from './http.mjs';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const month = 30*24*60*60;
const publicColumns = 'a.id,a.identity,a.display_name,a.email';
const dummyPasswordHash = '$2b$12$rSBKM0xIi79ANCCcLRUZ.OC0dq07Os17boeaXuPbHzlZj5CZLIjgm';
const now = () => Math.floor(Date.now()/1000);

export function resolveAccount(db,tokenHash) {
  return stmt(db,`SELECT ${publicColumns} FROM accounts a JOIN account_sessions s
    ON s.account_id=a.id WHERE s.token_hash=? AND s.expires>?`,tokenHash,now()).first();
}
function profile(row) {
  const local=row.identity.startsWith('local:');
  return {name:row.display_name,email:row.email,provider:local?'local':'google',username:local?row.identity.slice(6):null};
}
function displayName(value) {
  if(typeof value!=='string' || !value.trim() || Array.from(value.trim()).length>64) {
    throw new ApiError(400,'Tên hiển thị cần từ 1 đến 64 ký tự.');
  }
  return value.trim();
}
async function limit(db,key,maximum) {
  const window=now()-now()%600;
  await stmt(db,'DELETE FROM login_limits WHERE window<?',window-86400).run();
  const row=await stmt(db,`INSERT INTO login_limits (key,window,attempts) VALUES (?,?,1)
    ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN attempts+1 ELSE 1 END,
    window=excluded.window RETURNING attempts`,key,window).first();
  if(row.attempts>maximum)throw new ApiError(429,'Bạn đã thử nhiều lần. Vui lòng thử lại sau 10 phút.');
}
async function passwordAccount(db,input,register) {
  const username=typeof input.username==='string'?input.username.toLowerCase().trim():'';
  if(!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username))throw new ApiError(400,'Tên đăng nhập cần 3–32 ký tự gồm chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.');
  const password=input.password;
  if(typeof password!=='string'||!password.length||new TextEncoder().encode(password).length>72)throw new ApiError(400,'Mật khẩu cần từ 1 đến 72 byte.');
  const identity='local:'+username;
  await limit(db,identity,12);
  if(register) {
    const name=displayName(input.name);
    if(password.length<12)throw new ApiError(400,'Mật khẩu mới cần ít nhất 12 ký tự.');
    const digest=await hash(password,12);
    const inserted=await stmt(db,'INSERT INTO accounts (id,identity,display_name,password_hash) VALUES (?,?,?,?) ON CONFLICT(identity) DO NOTHING',crypto.randomUUID(),identity,name,digest).run();
    if(!inserted.meta.changes)throw new ApiError(409,'Tên đăng nhập đã được sử dụng.');
  }
  const row=await stmt(db,'SELECT * FROM accounts WHERE identity=?',identity).first();
  if(!register) {
    // Perform equivalent hash work when the supplied username has no account.
    const matches=await compare(password,row?.password_hash??dummyPasswordHash);
    if(!row||!matches)throw new ApiError(401,'Tên đăng nhập hoặc mật khẩu chưa đúng.');
    if(getRounds(row.password_hash)<12) {
      const upgraded=await hash(password,12);
      await stmt(db,'UPDATE accounts SET password_hash=? WHERE id=?',upgraded,row.id).run();
    }
  }
  return row;
}
async function googleAccount(db,input,options,nonce) {
  if(!options.clientId)throw new ApiError(503,'Voltbyte chưa cấu hình đăng nhập Google.');
  if(typeof input.credential!=='string')throw new ApiError(400,'Thiếu thông tin đăng nhập Google.');
  let claims;
  try {
    ({payload:claims}=await jwtVerify(input.credential,options.googleKeys??googleKeys,{
      algorithms:['RS256'],issuer:['accounts.google.com','https://accounts.google.com'],audience:options.clientId,
      requiredClaims:['sub','nonce','exp','iat'],maxTokenAge:'10m'
    }));
  } catch(error) {
    if(error.code==='ERR_JWKS_TIMEOUT'||error instanceof TypeError)throw new ApiError(503,'Chưa kết nối được Google. Vui lòng thử lại.');
    throw new ApiError(401,'Google chưa xác nhận phiên đăng nhập này. Vui lòng thử lại.');
  }
  if(claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub||claims.email_verified!==true||typeof claims.email!=='string')throw new ApiError(401,'Phiên Google hoặc địa chỉ email chưa được xác nhận.');
  const identity='google:'+claims.sub;
  const name=Array.from(String(claims.name||claims.email)).slice(0,64).join('');
  await stmt(db,`INSERT INTO accounts (id,identity,display_name,email) VALUES (?,?,?,?)
    ON CONFLICT(identity) DO UPDATE SET email=excluded.email`,crypto.randomUUID(),identity,name,claims.email).run();
  return stmt(db,'SELECT * FROM accounts WHERE identity=?',identity).first();
}
async function signIn(request,db,guest,row) {
  const token=crypto.randomUUID();
  const target='account:'+row.id;
  const sessionHash=await ownerOf(token);
  // Only the transaction that consumes the guest cart can issue a session for it.
  const [issued]=await db.batch([
    stmt(db,'INSERT INTO account_sessions (token_hash,account_id,expires) SELECT ?,?,? FROM carts WHERE owner=?',sessionHash,row.id,now()+month,guest),
    stmt(db,'INSERT OR IGNORE INTO carts (owner) VALUES (?)',target),
    stmt(db,`UPDATE carts SET items=(SELECT json_group_object(product,qty) FROM (
        SELECT j.key AS product,min(sum(j.value),99) AS qty FROM carts source,json_each(source.items) j
        WHERE source.owner IN (?,?) GROUP BY j.key
      )), revision=revision+1 WHERE owner=? AND EXISTS (SELECT 1 FROM carts WHERE owner=?)`,target,guest,target,guest),
    stmt(db,'UPDATE orders SET owner=? WHERE owner=?',target,guest),
    stmt(db,'DELETE FROM carts WHERE owner=?',guest),
    stmt(db,'DELETE FROM account_sessions WHERE expires<=?',now()),
    stmt(db,'DELETE FROM login_limits WHERE window<?',now()-1200)
  ]);
  if(!issued.meta.changes)throw new ApiError(409,'Phiên khách đã thay đổi. Vui lòng tải lại trang.');
  return json({account:profile(row)},200,{'Set-Cookie':sessionCookie(request,token,month)});
}
export async function accountRoutes({request,route,db,options,account,tokenHash}) {
  if(route==='GET /api/account')return json({account:account?profile(account):null,googleClientId:options.clientId||null,nonce:account?null:tokenHash,csrfToken:tokenHash});
  if(route==='PATCH /api/account') {
    if(!account)throw new ApiError(401,'Bạn cần đăng nhập để sửa hồ sơ.');
    const name=displayName((await body(request)).name);
    await stmt(db,'UPDATE accounts SET display_name=? WHERE id=?',name,account.id).run();
    return json({account:profile({...account,display_name:name})});
  }
  if(route==='POST /api/auth/logout') {
    await body(request);
    await stmt(db,'DELETE FROM account_sessions WHERE token_hash=?',tokenHash).run();
    return json({account:null},200,{'Set-Cookie':sessionCookie(request,'',0)});
  }
  if(route==='POST /api/auth/password') {
    if(!account)throw new ApiError(401,'Bạn cần đăng nhập để đổi mật khẩu.');
    if(!account.identity.startsWith('local:'))throw new ApiError(400,'Tài khoản Google không dùng mật khẩu Voltbyte.');
    const input=await body(request);
    if(typeof input.currentPassword!=='string'||typeof input.newPassword!=='string'||
       new TextEncoder().encode(input.currentPassword).length>72||
       new TextEncoder().encode(input.newPassword).length>72||input.newPassword.length<12) {
      throw new ApiError(400,'Mật khẩu mới cần ít nhất 12 ký tự và không quá 72 byte.');
    }
    await limit(db,'password:'+account.id,8);
    const stored=await stmt(db,'SELECT password_hash FROM accounts WHERE id=?',account.id).first();
    if(!stored?.password_hash||!await compare(input.currentPassword,stored.password_hash)) {
      throw new ApiError(401,'Mật khẩu hiện tại chưa đúng.');
    }
    if(input.currentPassword===input.newPassword)throw new ApiError(400,'Mật khẩu mới cần khác mật khẩu hiện tại.');
    const digest=await hash(input.newPassword,12);
    const nextToken=crypto.randomUUID(), nextHash=await ownerOf(nextToken);
    const [rotated]=await db.batch([
      stmt(db,'UPDATE account_sessions SET token_hash=?,expires=? WHERE account_id=? AND token_hash=? AND expires>?',nextHash,now()+month,account.id,tokenHash,now()),
      stmt(db,'UPDATE accounts SET password_hash=? WHERE id=? AND EXISTS (SELECT 1 FROM account_sessions WHERE account_id=? AND token_hash=?)',digest,account.id,account.id,nextHash),
      stmt(db,'DELETE FROM account_sessions WHERE account_id=? AND token_hash<>? AND EXISTS (SELECT 1 FROM account_sessions WHERE account_id=? AND token_hash=?)',account.id,nextHash,account.id,nextHash)
    ]);
    if(!rotated.meta.changes)throw new ApiError(401,'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    return json({account:profile(account)},200,{'Set-Cookie':sessionCookie(request,nextToken,month)});
  }
  if(!['POST /api/auth/login','POST /api/auth/register','POST /api/auth/google'].includes(route))throw new ApiError(404,'Đường dẫn không tồn tại.');
  if(account)throw new ApiError(409,'Bạn đang đăng nhập. Hãy đăng xuất trước khi chuyển tài khoản.');
  const input=await body(request);
  await limit(db,'source:'+await ownerOf(options.clientAddress||tokenHash),80);
  const row=route.endsWith('/google')?await googleAccount(db,input,options,tokenHash):await passwordAccount(db,input,route.endsWith('/register'));
  return signIn(request,db,tokenHash,row);
}
