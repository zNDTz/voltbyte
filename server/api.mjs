import { products as starterProducts } from '../db/seed.mjs';

import {uuid,cookieName,ApiError,json,body,stmt,ownerOf,sessionCookie} from './http.mjs';
import {accountRoutes, resolveAccount} from './accounts.mjs';

async function catalog(db) {
  const query = db.prepare('SELECT * FROM products ORDER BY position, id');
  let {results} = await query.all();
  if (!results.length) {
    const sql = 'INSERT OR IGNORE INTO products (id,position,category,brand,name,sku,image,price,tags,specs) VALUES (?,?,?,?,?,?,?,?,?,?)';
    await db.batch(starterProducts.map((p,i) => stmt(db,sql,p.id,i,p.category,p.brand,p.name,p.sku,p.image,p.price,JSON.stringify(p.tags),JSON.stringify(p.specs))));
    ({results} = await query.all());
  }
  return results.map(({position, tags, specs, ...product}) => ({...product,tags:JSON.parse(tags),specs:JSON.parse(specs)}));
}
const cartState = row => ({items:JSON.parse(row.items), revision:row.revision});
const findCart = (db,owner) => stmt(db,'SELECT items,revision FROM carts WHERE owner=?',owner).first();
async function openSession(request, db, current) {
  const input = await body(request);
  if (current) return json(cartState(current));
  const token = crypto.randomUUID();
  const owner = await ownerOf(token);
  const legacy = input.legacyCart;
  const validIds = new Set((await catalog(db)).map(p=>p.id));
  const items = Object.fromEntries(Object.entries(legacy && typeof legacy === 'object' ? legacy : {}).filter(
    ([id,qty]) => validIds.has(id) && Number.isInteger(qty) && qty>0 && qty<=99
  ));
  await stmt(db,'INSERT INTO carts (owner,items) VALUES (?,?)',owner,JSON.stringify(items)).run();
  return json({items,revision:0},201,{'Set-Cookie':sessionCookie(request,token,31536000)});
}
const conflict = () => new ApiError(409,'Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại.');
async function updateCart(request, db, owner, current) {
  const {productId, quantity, revision} = await body(request);
  if (typeof productId !== 'string' || !Number.isInteger(quantity) || quantity<0 || quantity>99) throw new ApiError(400,'Số lượng phải từ 0 đến 99.');
  if (revision !== current.revision) throw conflict();
  const product = await stmt(db,'SELECT id FROM products WHERE id=?',productId).first();
  if (!product) throw new ApiError(404,'Linh kiện không tồn tại.');
  const {items} = cartState(current);
  if (quantity) items[productId] = quantity;
  else delete items[productId];
  const result = await stmt(db,'UPDATE carts SET items=?, revision=revision+1 WHERE owner=? AND revision=?',JSON.stringify(items),owner,revision).run();
  if (!result.meta.changes) throw conflict();
  return json({items,revision:revision+1});
}
async function receipts(db, owner, id) {
  const sql = `SELECT o.id,o.created_at,o.recipient_name,o.recipient_phone,o.shipping_address,
    o.shipping_method,o.shipping_fee,o.payment_method,o.status,l.name,l.price,l.quantity FROM orders o
    JOIN order_lines l ON l.order_id=o.id WHERE o.owner=? ${id ? 'AND o.id=?' : ''}
    ORDER BY o.created_at DESC,o.id,l.product_id`;
  const {results} = await stmt(db,sql,owner,...(id ? [id] : [])).all();
  const byId = new Map();
  for (const line of results) {
    const order = byId.get(line.id) ?? {
      id:line.id,createdAt:line.created_at,recipientName:line.recipient_name,
      recipientPhone:line.recipient_phone,shippingAddress:line.shipping_address,
      shippingMethod:line.shipping_method,shippingFee:line.shipping_fee,
      paymentMethod:line.payment_method,status:line.status,total:line.shipping_fee,lines:[]
    };
    order.lines.push({name:line.name,quantity:line.quantity,price:line.price});
    order.total += line.quantity * line.price;
    byId.set(line.id,order);
  }
  return [...byId.values()];
}
async function checkout(request,db,owner,current) {
  const {requestId, revision, recipientName, recipientPhone, shippingAddress, shippingMethod, paymentMethod} = await body(request);
  if (typeof requestId !== 'string' || !uuid.test(requestId)) throw new ApiError(400,'Mã yêu cầu không hợp lệ.');
  const previous = (await receipts(db,owner,requestId))[0];
  if (previous) return json(previous);
  if (revision !== current.revision) throw conflict();
  const items = cartState(current).items;
  if (!Object.keys(items).length) throw new ApiError(400,'Giỏ hàng đang trống.');
  if (typeof recipientName!=='string' || recipientName.trim().length<2 || Array.from(recipientName.trim()).length>80) throw new ApiError(400,'Tên người nhận cần từ 2 đến 80 ký tự.');
  if (typeof recipientPhone!=='string' || !/^(?:\+?84|0)(?:\d[ .-]?){8,10}\d$/.test(recipientPhone.trim())) throw new ApiError(400,'Vui lòng nhập số điện thoại Việt Nam hợp lệ.');
  if (typeof shippingAddress!=='string' || shippingAddress.trim().length<8 || Array.from(shippingAddress.trim()).length>240) throw new ApiError(400,'Địa chỉ nhận hàng cần từ 8 đến 240 ký tự.');
  if (!['standard','express'].includes(shippingMethod)) throw new ApiError(400,'Phương thức giao hàng không hợp lệ.');
  if (!['cod','transfer_demo'].includes(paymentMethod)) throw new ApiError(400,'Phương thức thanh toán không hợp lệ.');
  const productsById = new Map((await catalog(db)).map(p=>[p.id,p]));
  const subtotal = Object.entries(items).reduce((sum,[id,quantity])=>sum+(productsById.get(id)?.price||0)*quantity,0);
  const shippingFee = shippingMethod==='express'?55000:(subtotal>=5000000?0:30000);
  const status = paymentMethod==='transfer_demo'?'awaiting_payment':'processing';
  // Each statement uses the same cart version. The batch commits the receipt,
  // its price snapshots and clearing the cart as one transaction.
  const guard = "FROM carts WHERE owner=? AND revision=? AND items <> '{}'";
  let changes;
  try {
    [changes] = await db.batch([
      stmt(db,`INSERT INTO orders (id,owner,created_at,recipient_name,recipient_phone,shipping_address,shipping_method,shipping_fee,payment_method,status)
        SELECT ?,owner,?,?,?,?,?,?,?,? ${guard}`,requestId,new Date().toISOString(),recipientName.trim(),recipientPhone.trim(),shippingAddress.trim(),shippingMethod,shippingFee,paymentMethod,status,owner,revision),
      stmt(db,`INSERT INTO order_lines (order_id,product_id,name,price,quantity)
        SELECT ?,p.id,p.name,p.price,j.value FROM carts c,json_each(c.items) j
        JOIN products p ON p.id=j.key WHERE c.owner=? AND c.revision=?`,requestId,owner,revision),
      stmt(db,"UPDATE carts SET items='{}',revision=revision+1 WHERE owner=? AND revision=?",owner,revision)
    ]);
  } catch (error) {
    const replay = (await receipts(db,owner,requestId))[0];
    if (replay) return json(replay);
    throw error;
  }
  const order = (await receipts(db,owner,requestId))[0];
  if (!order) throw conflict();
  return json(order,changes.meta.changes ? 201 : 200);
}
export async function api(request, db, options={}) {
  try {
    const url = new URL(request.url);
    const route = request.method+' '+url.pathname;
    const changesState = request.method !== 'GET' && request.method !== 'HEAD';
    if (changesState && route !== 'POST /api/session' && request.headers.get('Origin') !== url.origin) {
      throw new ApiError(403,'Nguồn yêu cầu không hợp lệ.');
    }
    if (route === 'GET /api/products') return json(await catalog(db));
    const token = (request.headers.get('cookie')||'').split(/;\s*/).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    const tokenHash = token && uuid.test(token) ? await ownerOf(token) : null;
    if (request.method !== 'GET' && route !== 'POST /api/session' &&
        (!tokenHash || request.headers.get('x-csrf-token') !== tokenHash)) {
      throw new ApiError(403,'Phiên bảo mật không hợp lệ. Hãy tải lại trang và thử lại.');
    }
    const account = tokenHash ? await resolveAccount(db,tokenHash) : null;
    const owner = account ? 'account:'+account.id : tokenHash;
    const current = owner ? await findCart(db,owner) : null;
    if (route === 'POST /api/session') return await openSession(request,db,current);
    if (!current) throw new ApiError(401,'Phiên mua sắm đã hết hạn. Vui lòng tải lại trang.');
    if (url.pathname === '/api/account' || url.pathname.startsWith('/api/auth/')) {
      return await accountRoutes({request,route,db,options,account,tokenHash});
    }
    if (route === 'GET /api/cart') return json(cartState(current));
    if (route === 'PUT /api/cart') return await updateCart(request,db,owner,current);
    if (route === 'GET /api/orders') return json(await receipts(db,owner));
    if (route === 'POST /api/orders') return await checkout(request,db,owner,current);
    throw new ApiError(404,'Đường dẫn không tồn tại.');
  } catch (error) {
    if (!(error instanceof ApiError)) console.error('Voltbyte API:',error.message);
    return json({error:error instanceof ApiError ? error.message : 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.'},error.status||500);
  }
}
