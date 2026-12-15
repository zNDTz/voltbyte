import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair, SignJWT} from 'jose';
import {api} from '../server/api.mjs';
import {openDatabase} from '../server/sqlite.mjs';
import {ownerOf} from '../server/http.mjs';

function client(db,options={}) {
  let cookie='';
  return async function call(path,method='GET',value) {
    const csrfToken=cookie&&method!=='GET'&&path!=='session'?await ownerOf(cookie.split('=')[1]):'';
    const response=await api(new Request('https://voltbyte.test/api/'+path,{
      method,headers:{cookie,Origin:'https://voltbyte.test','Content-Type':'application/json',...(csrfToken?{'X-CSRF-Token':csrfToken}:{})},
      body:value===undefined?undefined:JSON.stringify(value)
    }),db,options);
    if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
    return {status:response.status,data:await response.json()};
  };
}
test('local accounts carry carts, orders and profile across sign-ins',async t=>{
  const db=openDatabase(':memory:');t.after(()=>db.close());
  const a=client(db), b=client(db);
  const user={username:'test.user',password:'sample-password-for-tests',name:'Người dùng'};
  await a('session','POST',{legacyCart:{ventus:1}});
  await a('orders','POST',{revision:0,requestId:crypto.randomUUID(),recipientName:'Nguyen An',recipientPhone:'0912345678',shippingAddress:'12 Demo Street, Hanoi',shippingMethod:'standard',paymentMethod:'cod'});
  await a('cart','PUT',{productId:'vengeance',revision:1,quantity:2});
  assert.equal((await a('auth/register','POST',user)).status,200);
  assert.equal((await a('account')).data.account.name,user.name);
  assert.equal((await a('account','PATCH',{name:'Tên mới'})).status,200);
  assert.equal((await a('orders')).data.length,1);
  await b('session','POST',{legacyCart:{vengeance:3}});
  assert.equal((await b('auth/login','POST',{...user,password:'wrong'})).status,401);
  assert.equal((await b('auth/login','POST',user)).data.account.name,'Tên mới');
  assert.deepEqual((await a('cart')).data.items,{vengeance:5});
  await b('auth/logout','POST',{});
  assert.equal((await b('orders')).status,401);
  await b('session','POST',{});
  assert.deepEqual((await b('orders')).data,[]);
  assert.equal((await a('orders')).data.length,1);
});
test('Google ID tokens are bound to audience, issuer, guest nonce and stable subject',async t=>{
  const db=openDatabase(':memory:');t.after(()=>db.close());
  const {privateKey,publicKey}=await generateKeyPair('RS256');
  const options={clientId:'test-client',googleKeys:publicKey};
  const a=client(db,options);
  await a('session','POST',{});
  const {nonce}= (await a('account')).data;
  const defaults={nonce,sub:'google-test-id',email:'test@example.test',email_verified:true,name:'Tên Google',iss:'https://accounts.google.com',aud:options.clientId};
  function token(changes) {
    return new SignJWT({...defaults,...changes}).setProtectedHeader({alg:'RS256'}).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  }
  for(const invalid of [{nonce:'different'},{aud:'different'},{iss:'different'},{email_verified:false}]) {
    assert.equal((await a('auth/google','POST',{credential:await token(invalid)})).status,401);
  }
  const credential=await token({});
  assert.equal((await a('auth/google','POST',{credential})).data.account.provider,'google');
  await a('account','PATCH',{name:'Tên đã lưu'});
  const b=client(db,options);
  await b('session','POST',{});
  assert.equal((await b('auth/google','POST',{credential})).status,401);
  const fresh=await token({nonce:(await b('account')).data.nonce,email:'updated@example.test'});
  const result=await b('auth/google','POST',{credential:fresh});
  assert.equal(result.data.account.name,'Tên đã lưu');
  assert.equal(result.data.account.email,'updated@example.test');
  assert.equal(db.prepare('SELECT count(*) AS n FROM accounts').first().n,1);
});
