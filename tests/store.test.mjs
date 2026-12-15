import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase} from '../server/sqlite.mjs';
import {api} from '../server/api.mjs';
import {ownerOf} from '../server/http.mjs';

test('catalog, guest isolation, atomic checkout, replay and disk persistence',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'voltbyte-test-'));
  const file=join(directory,'test.sqlite');
  let db=openDatabase(file);
  t.after(async()=>{db.close();await rm(directory,{recursive:true,force:true})});
  async function call(route,method='GET',data,cookie='') {
    const csrfToken=cookie&&method!=='GET'&&route!=='session'?await ownerOf(cookie.split('=')[1]):'';
    const request=new Request('https://voltbyte.test/api/'+route,{method,headers:{cookie,Origin:'https://voltbyte.test','Content-Type':'application/json',...(csrfToken?{'X-CSRF-Token':csrfToken}:{})},body:data===undefined?undefined:JSON.stringify(data)});
    const res=await api(request,db);
    return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  assert.equal((await call('products')).data.length,8);
  const guest=await call('session','POST',{legacyCart:{ventus:2,missing:10}});
  const other=await call('session','POST',{});
  assert.deepEqual(guest.data.items,{ventus:2});
  assert.equal((await call('cart')).status,401);
  assert.deepEqual((await call('cart','GET',undefined,other.cookie)).data.items,{});
  const mutate=(quantity,revision)=>call('cart','PUT',{productId:'vengeance',quantity,revision},guest.cookie);
  assert.equal((await mutate(-1,0)).status,400);
  assert.equal((await mutate(1,0)).status,200);
  assert.equal((await mutate(4,0)).status,409);
  const requestId=crypto.randomUUID();
  const checkout={recipientName:'Nguyen An',recipientPhone:'0912345678',shippingAddress:'12 Demo Street, Hanoi',shippingMethod:'standard',paymentMethod:'cod'};
  const order=()=>call('orders','POST',{requestId,revision:1,...checkout},guest.cookie);
  // Force a mid-checkout error and verify that the cart and order tables roll back together.
  db.prepare("CREATE TRIGGER test_failure BEFORE INSERT ON order_lines BEGIN SELECT RAISE(ABORT,'test rollback'); END").run();
  assert.equal((await order()).status,500);
  assert.equal((await call('cart','GET',undefined,guest.cookie)).data.revision,1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM orders').first().n,0);
  db.prepare('DROP TRIGGER test_failure').run();
  const results=await Promise.all([order(),order()]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,201]);
  assert.equal(results[0].data.total,18990000*2+2790000);
  assert.equal(results[0].data.lines.length,2);
  assert.deepEqual((await call('cart','GET',undefined,guest.cookie)).data.items,{});
  assert.equal((await call('orders','POST',{requestId:crypto.randomUUID(),revision:2,...checkout},guest.cookie)).status,400);
  await mutate(2,2);
  await order();
  db.close();db=openDatabase(file);
  assert.deepEqual((await call('cart','GET',undefined,guest.cookie)).data.items,{vengeance:2});
  db.prepare("UPDATE products SET price=10 WHERE id='ventus'").run();
  const history=await call('orders','GET',undefined,guest.cookie);
  assert.equal(history.data.length,1);
  assert.equal(history.data[0].total,results[0].data.total);
  assert.deepEqual((await call('orders','GET',undefined,other.cookie)).data,[]);
});
