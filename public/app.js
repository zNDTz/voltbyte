const paths = {
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 4.7 4.7"/>',
  heart:'<path d="M20.8 4.9a5.5 5.5 0 0 0-7.8 0L12 6l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z"/>',
  settings:'<path d="m9.4 3 .5-1h4.2l.6 2 2 .9 1.9-.5 2.1 3.6-1.4 1.6.2 2.4 1.4 1.6-2.1 3.6-2-.4-2.1 1.1-.6 2h-4.2l-.6-2-2.1-1.1-2 .4-2.1-3.6L4.6 12l.1-2.4-1.4-1.6 2.1-3.6 2 .5 2-.9z" transform="translate(0 1)"/><circle cx="12" cy="12" r="3"/>',
  bag:'<path d="M5 7.5h14l1.2 13H3.8L5 7.5Z"/><path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
  sliders:'<path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  sort:'<path d="M4 6h16M4 12h11M4 18h6"/>',down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  gpu:'<path d="M2 6h19v11H3V4H1m5 13v2h9v-2"/><circle cx="8" cy="11.5" r="2.7"/><circle cx="16" cy="11.5" r="2.7"/>',
  cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx=".5"/><path d="M8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3m14-8h3m-3 4h3m-3 4h3"/>',
  ram:'<path d="M2 6h20v11h-2v2H4v-2H2zM6 16v3m3-3v3m6-3v3m3-3v3"/><path d="M5 9h3v4H5zm6 0h3v4h-3zm6 0h2v4h-2z"/>',
  ssd:'<rect x="2" y="6" width="20" height="12" rx="2"/><rect x="5" y="9" width="5" height="6" rx=".6"/><path d="M13 10h3m-3 3h3m3-6v10"/>',
  hdd:'<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="10" r="5"/><path d="m12 10 4 5M7 19h2m6 0h2"/>',
  board:'<rect x="4" y="2" width="16" height="20" rx="1.5"/><rect x="7" y="6" width="6" height="6" rx="1"/><path d="M16 5v8M7 16h10M7 19h6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="m6 6 12 12m0-12L6 18"/>',check:'<path d="m4 12 5 5 11-11"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M21 14a9 9 0 0 1-11-11A9 9 0 1 0 21 14Z"/>', trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>'
};
const $ = id => document.getElementById(id);
const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el => el.replaceWith(document.createRange().createContextualFragment(icon(el.dataset.icon))));
const money = n => new Intl.NumberFormat('vi-VN').format(n)+' ₫';
let csrfToken='';
async function getCsrfToken() {
  if(csrfToken)return csrfToken;
  const response=await fetch('/api/account',{credentials:'same-origin',cache:'no-store'});
  const value=await response.json();
  if(!response.ok||!value.csrfToken)throw new Error(value.error||'Phiên bảo mật đã hết hạn. Hãy tải lại trang.');
  csrfToken=value.csrfToken;
  return csrfToken;
}
async function requestApi(path, method='GET', data) {
  const options = {method, credentials:'same-origin', cache:'no-store'};
  if (data !== undefined) {
    options.headers = {'Content-Type':'application/json'};
    if(method!=='GET'&&path!=='session')options.headers['X-CSRF-Token']=await getCsrfToken();
    options.body = JSON.stringify(data);
  }
  const response = await fetch('/api/'+path,options);
  const value = await response.json();
  if(path==='account'&&response.ok)csrfToken=value.csrfToken||'';
  if (!response.ok) {
    const error = new Error(value.error || 'Máy chủ chưa xử lý được yêu cầu.');
    error.status = response.status;
    throw error;
  }
  return value;
}
async function storefront() {
const products = await requestApi('products');
const item = id => products.find(p=>p.id===id);
const category = id => categories.find(c=>c.id===id);
function read(key, fallback) { try {return JSON.parse(localStorage.getItem('voltbyte-'+key)) ?? fallback} catch {return fallback} }
function save(key,value) {try {localStorage.setItem('voltbyte-'+key, JSON.stringify(value))}catch{}}
const savedLikes=read('likes',[]);
let likes=new Set(Array.isArray(savedLikes)?savedLikes.filter(item):[]);
async function openSession() {
  return requestApi('session','POST',{legacyCart:read('cart',{})});
}
const initialCart = navigator.locks
  ? await navigator.locks.request('voltbyte-guest-session',openSession)
  : await openSession();
try {localStorage.removeItem('voltbyte-cart')}catch{}
let cart = initialCart.items;
let revision = initialCart.revision;
function syncCart(snapshot) {
  cart=snapshot.items;
  revision=snapshot.revision;
  refreshCart();
}
const state={category:'',brand:'',budget:'',liked:false,slide:0};
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function normalize(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')
    .replace(/(\d)\s*[x×]\s*(?=\d)/g,'$1 x ').replace(/(\d)\s+(?=(?:gb|tb|mb|mhz|ghz|mt|rpm)\b)/g,'$1').replace(/(ddr|rtx|pcie|cl|am|lga)\s+(?=\d)/g,'$1').replace(/(\d)[.,](?=\d)/g,'$1decimal').replace(/[^a-z0-9]+/g,' ').trim();
}
const index=new Map(products.map(p=>{
  const text=normalize([p.name,p.brand,p.sku,category(p.category).title,category(p.category).short,category(p.category).aliases,...p.tags,...Object.entries(p.specs).flat()].join(' '));
  const words=text.split(' ');
  return [p.id,[...words,...words.flatMap(word=>word.match(/^([a-z]+)(\d.*)$/)?.slice(1)||[])]];
}));
function matching() {
  const terms=normalize($('search').value).split(' ').filter(Boolean);
  let rows=products.filter(p=>(!state.liked||likes.has(p.id))&&(!state.category||p.category===state.category)&&(!state.brand||p.brand===state.brand)&&(!state.budget||p.price<=Number(state.budget))&&terms.every(term=>index.get(p.id).some(word=>word.startsWith(term))));
  if($('sort').value==='low')rows.sort((a,b)=>a.price-b.price);
  if($('sort').value==='high')rows.sort((a,b)=>b.price-a.price);
  if($('sort').value==='name')rows.sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  return rows;
}
const productImage=(p,lazy=true)=>{
  const image=/^[a-z0-9_-]+$/i.test(p.image)?p.image:'mark';
  return '<img '+(lazy?'loading="lazy" ':'')+'src="assets/'+image+'.webp" alt="'+escapeHtml(p.brand)+' '+escapeHtml(p.name)+'">';
};
function hero() {
  const i=state.slide, slide=collections[i],p=item(slide.id);
  $('hero').className='hero h'+i;
  $('hero').innerHTML=(i?'<div class="altArt">'+productImage(p,false)+'</div>':'')+'<div class="heroContent"><div class="heroLabel"><span></span>'+escapeHtml(slide.label)+'</div><h1>'+escapeHtml(slide.title)+'</h1><p>'+escapeHtml(slide.text)+'</p><button class="cta" data-action="detail" data-id="'+escapeHtml(p.id)+'">Khám phá ngay</button></div><div class="pager" role="group" aria-label="Chọn sản phẩm tiêu điểm">'+collections.map((s,n)=>'<button data-action="slide" data-slide="'+n+'" aria-pressed="'+(i===n)+'" aria-label="Xem '+escapeHtml(s.title)+'"><span></span></button>').join('')+'</div><div class="heroNav"><span><b>0'+(i+1)+'</b> / 03</span><button data-action="prev" aria-label="Tiêu điểm trước">'+icon('left')+'</button><button data-action="next" aria-label="Tiêu điểm sau">'+icon('right')+'</button></div>';
}
function drawCategories() {
  $('categories').innerHTML=categories.map(c=>'<button class="categoryTile '+(state.category===c.id?'selected':'')+'" data-action="category" data-id="'+c.id+'" aria-pressed="'+(state.category===c.id)+'"><span class="catIcon">'+icon(c.id)+'</span><span>'+c.title+'</span></button>').join('');
}
function card(p) {
  const liked=likes.has(p.id);
  return '<article class="card"><div class="photo"><button class="imageLink" data-action="detail" data-id="'+escapeHtml(p.id)+'" aria-label="Xem '+escapeHtml(p.brand)+' '+escapeHtml(p.name)+'">'+productImage(p)+'</button><span class="type">'+escapeHtml(category(p.category).short)+'</span><button class="heart '+(liked?'on':'')+'" data-action="like" data-id="'+escapeHtml(p.id)+'" aria-pressed="'+liked+'" aria-label="Yêu thích '+escapeHtml(p.name)+'">'+icon('heart')+'</button></div><div class="cardText"><div class="maker">'+escapeHtml(p.brand)+'</div><h3><button data-action="detail" data-id="'+escapeHtml(p.id)+'">'+escapeHtml(p.name)+'</button></h3><div class="tags">'+p.tags.map(t=>'<span>'+escapeHtml(t)+'</span>').join('')+'</div><div class="priceLine"><strong>'+money(p.price)+'</strong><button class="add" data-action="add" data-id="'+escapeHtml(p.id)+'" aria-label="Thêm '+escapeHtml(p.name)+' vào giỏ">'+icon('plus')+'</button></div></div></article>';
}
function render() {
  drawCategories();
  const rows=matching(), q=$('search').value.trim();
  $('catalogTitle').textContent=state.liked?'Linh kiện yêu thích':q?'Kết quả tìm kiếm':state.category?category(state.category).title:'Linh kiện nổi bật';
  $('resultCount').textContent=rows.length+' sản phẩm';
  $('resultsLive').textContent='Tìm thấy '+rows.length+' sản phẩm.';
  $('filterCount').textContent=[state.brand,state.budget].filter(Boolean).length||'';
  const chips=[['category',state.category&&category(state.category).title],['brand',state.brand],['budget',state.budget&&'Đến '+money(+state.budget)],['query',q],['liked',state.liked&&'Yêu thích']].filter(x=>x[1]);
  $('applied').innerHTML=chips.map(([key,value])=>'<button class="chip" data-action="clearOne" data-key="'+key+'" aria-label="Bỏ '+escapeHtml(value)+'">'+escapeHtml(value)+icon('x')+'</button>').join('');
  $('products').innerHTML=rows.length?rows.map(card).join(''):'<div class="empty">'+icon(state.liked?'heart':'search')+'<h3>'+ (state.liked&&!likes.size?'Chưa có linh kiện yêu thích':'Chưa tìm thấy linh kiện phù hợp')+'</h3><p>'+(state.liked&&!likes.size?'Chạm vào biểu tượng trái tim trên sản phẩm để lưu lại.':'Thử đổi thông số tìm kiếm hoặc bỏ bớt bộ lọc.')+'</p><button class="primary" data-action="reset">Xem tất cả linh kiện</button></div>';
  document.querySelector('[data-action="favorites"]').setAttribute('aria-pressed',String(state.liked));
}
function setPanel(title,html) {
  $('panelTitle').textContent=title;$('panelBody').innerHTML=html;
  if(!$('panel').open)$('panel').showModal();
}
function detail(p) {
  setPanel('Chi tiết linh kiện','<div class="detailImage">'+productImage(p,false)+'</div><div class="maker">'+escapeHtml(p.brand)+' · '+escapeHtml(category(p.category).short)+'</div><h3 class="detailName">'+escapeHtml(p.name)+'</h3><strong class="detailPrice">'+money(p.price)+'</strong><dl>'+Object.entries({...p.specs,'Mã sản phẩm':p.sku}).map(([k,v])=>'<div><dt>'+escapeHtml(k)+'</dt><dd>'+escapeHtml(v)+'</dd></div>').join('')+'</dl><button class="primary full" data-action="add" data-id="'+escapeHtml(p.id)+'">'+icon('bag')+'Thêm vào giỏ hàng</button>');
}
function settings() {
  const mode=document.documentElement.dataset.theme, options=[['light','sun','Sáng'],['dark','moon','Tối']];
  setPanel('Cài đặt','<h3 class="subhead">Giao diện</h3><p class="muted">Lựa chọn của bạn được lưu trên trình duyệt này.</p><div class="themes">'+options.map(([id,sym,title])=>'<button data-action="theme" data-id="'+id+'" aria-pressed="'+(id===mode)+'" class="themeOption '+(id===mode?'chosen':'')+'"><div class="preview '+id+'"><i></i><i></i><i></i></div><span>'+icon(sym)+title+(id===mode?icon('check'):'')+'</span></button>').join('')+'</div>');
}
function filters() {
  function options(list,selected) {return list.map(([id,label])=>'<option value="'+escapeHtml(id)+'" '+(id===selected?'selected':'')+'>'+escapeHtml(label)+'</option>').join('')}
  setPanel('Bộ lọc sản phẩm','<form id="filterForm"><label>Danh mục<select name="category">'+options([['','Tất cả danh mục'],...categories.map(c=>[c.id,c.title])],state.category)+'</select></label><label>Thương hiệu<select name="brand">'+options([['','Tất cả thương hiệu'],...[...new Set(products.map(p=>p.brand))].sort().map(b=>[b,b])],state.brand)+'</select></label><label>Mức giá<select name="budget">'+options([['','Tất cả mức giá'],...['2000000','3000000','5000000','10000000'].map(s=>[s,'Đến '+money(+s)])],state.budget)+'</select></label><div class="formActions"><button type="button" class="control" data-action="resetFilters">Xóa bộ lọc</button><button class="primary" type="submit">Áp dụng</button></div></form>');
  $('filterForm').onsubmit=e=>{e.preventDefault();Object.assign(state,Object.fromEntries(new FormData(e.target)));$('panel').close();render();toCatalog()};
}
function refreshCart(){$('count').textContent=Object.values(cart).reduce((a,b)=>a+b,0)}
function cartSubtotal(){return Object.entries(cart).reduce((sum,[id,qty])=>sum+item(id).price*qty,0)}
function showCart() {
  const rows=Object.entries(cart),sum=cartSubtotal();
  setPanel('Giỏ hàng', rows.length?rows.map(([id,n])=>{const p=item(id);return '<div class="cartRow">'+productImage(p)+'<div><strong>'+escapeHtml(p.name)+'</strong><small>'+money(p.price)+'</small><div class="qty"><button data-action="decrease" data-id="'+escapeHtml(id)+'" aria-label="Giảm số lượng">'+icon('minus')+'</button><span>'+n+'</span><button data-action="increase" data-id="'+escapeHtml(id)+'" aria-label="Tăng số lượng" '+(n>=99?'disabled':'')+'>'+icon('plus')+'</button></div></div><button class="ico" data-action="remove" data-id="'+escapeHtml(id)+'" aria-label="Xóa '+escapeHtml(p.name)+'">'+icon('trash')+'</button></div>'}).join('')+'<div class="total">Tạm tính<strong>'+money(sum)+'</strong></div><p class="muted">Đơn hàng được mô phỏng, không thu tiền thật.</p><button class="primary full" data-action="checkout">'+icon('bag')+'Tiếp tục đặt hàng</button>':'<div class="empty">'+icon('bag')+'<h3>Giỏ hàng đang trống</h3><p>Chọn một linh kiện để bắt đầu cấu hình của bạn.</p><button class="primary" data-action="browse">Khám phá linh kiện</button></div>');
  $('panelBody').insertAdjacentHTML('beforeend','<button class="historyLink" data-action="orders">Xem lịch sử đơn hàng</button>');
}
function checkoutForm() {
  const subtotal=cartSubtotal();
  if(!subtotal){showCart();return}
  setPanel('Thông tin nhận hàng','<form class="checkoutForm" id="checkoutForm">'+
    '<p class="demoNotice">Đơn hàng mô phỏng. Dùng thông tin giả lập, không nhập thông tin thật.</p>'+
    '<label>Người nhận<input name="recipientName" autocomplete="name" maxlength="80" required minlength="2" placeholder="Nguyễn Văn An"></label>'+
    '<label>Số điện thoại<input name="recipientPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required placeholder="0912 345 678"></label>'+
    '<label>Địa chỉ nhận hàng<textarea name="shippingAddress" autocomplete="street-address" minlength="8" maxlength="240" required rows="2" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"></textarea></label>'+
    '<label>Phương thức giao hàng<select name="shippingMethod"><option value="standard">Tiêu chuẩn · '+(subtotal>=5000000?'Miễn phí':money(30000))+'</option><option value="express">Nhanh · '+money(55000)+'</option></select></label>'+
    '<label>Thanh toán<select name="paymentMethod"><option value="cod">Tiền mặt khi nhận hàng</option><option value="transfer_demo">Chuyển khoản · mô phỏng</option></select></label>'+
    '<p class="paymentHint" id="paymentHint">Không thu tiền trong bản demo này.</p>'+
    '<div class="total">Tạm tính<strong>'+money(subtotal)+'</strong></div>'+
    '<div class="total">Phí giao hàng<strong id="shippingFee">'+money(0)+'</strong></div>'+
    '<div class="total checkoutTotal">Tổng thanh toán<strong id="grandTotal"></strong></div>'+
    '<p class="formError" role="alert"></p><button class="primary full">Xác nhận đơn hàng</button>'+
  '</form>');
  const form=$('checkoutForm');
  function totals(){
    const express=form.elements.shippingMethod.value==='express';
    const fee=express?55000:(subtotal>=5000000?0:30000);
    $('shippingFee').textContent=fee?money(fee):'Miễn phí';
    $('grandTotal').textContent=money(subtotal+fee);
    $('paymentHint').textContent=form.elements.paymentMethod.value==='transfer_demo'?'Chuyển khoản chỉ là lựa chọn mô phỏng, không hiển thị tài khoản nhận tiền.':'Không thu tiền trong bản demo này.';
  }
  form.elements.shippingMethod.onchange=totals;
  form.elements.paymentMethod.onchange=totals;
  totals();
  form.onsubmit=async event=>{
    event.preventDefault();
    const submit=form.querySelector('button'),error=$('panelBody').querySelector('[role="alert"]');
    submit.disabled=true;error.textContent='';
    try{await placeOrder(Object.fromEntries(new FormData(form)))}
    catch(reason){error.textContent=reason.status?reason.message:'Chưa kết nối được máy chủ. Vui lòng thử lại.';submit.disabled=false}
  };
}
function orderMarkup(order) {
  const stamp=new Date(order.createdAt).toLocaleString('vi-VN');
  const status=order.status==='awaiting_payment'?'Chờ thanh toán (mô phỏng)':'Đang xử lý';
  const shipping=order.shippingMethod==='express'?'Giao hàng nhanh':'Giao hàng tiêu chuẩn';
  const payment=order.paymentMethod==='transfer_demo'?'Chuyển khoản · mô phỏng':'Tiền mặt khi nhận hàng';
  return '<article class="receipt"><h3>Đơn #'+escapeHtml(order.id.slice(0,8).toUpperCase())+'</h3><small>'+stamp+'</small><p class="orderStatus">'+status+'</p>'+
    order.lines.map(line=>'<div class="receiptLine"><span>'+escapeHtml(line.name)+' × '+line.quantity+'</span><strong>'+money(line.price*line.quantity)+'</strong></div>').join('')+
    '<div class="receiptLine"><span>Phí giao hàng</span><strong>'+(order.shippingFee?money(order.shippingFee):'Miễn phí')+'</strong></div>'+
    '<p class="orderAddress"><strong>'+escapeHtml(order.recipientName||'')+'</strong><br>'+escapeHtml(order.recipientPhone||'')+'<br>'+escapeHtml(order.shippingAddress||'')+'<br>'+shipping+' · '+payment+'</p>'+
    '<div class="total">Tổng đơn<strong>'+money(order.total)+'</strong></div></article>';
}
async function orderHistory() {
  const orders=await requestApi('orders');
  setPanel('Lịch sử đơn hàng',orders.length?orders.map(orderMarkup).join(''):'<div class="empty"><h3>Chưa có đơn hàng</h3><p>Đơn mô phỏng của phiên mua sắm này sẽ xuất hiện tại đây.</p></div>');
}
async function placeOrder(details) {
  const saved=read('pending-order',null);
  const requestId=saved?.revision===revision?saved.requestId:crypto.randomUUID();
  save('pending-order',{requestId,revision});
  const order=await requestApi('orders','POST',{requestId,revision,...details});
  syncCart(await requestApi('cart'));
  save('pending-order',null);
  setPanel('Đặt hàng thành công',orderMarkup(order)+'<button class="primary full" data-action="browse">Tiếp tục mua sắm</button>');
}
let saving=false;
async function shoppingAction(action,id) {
  if(saving)return;
  saving=true;
  try {
    if(action==='cart'){syncCart(await requestApi('cart'));showCart();return}
    if(action==='orders'){await orderHistory();return}
    const current=cart[id]||0;
    const quantity=action==='remove'?0:current+(action==='decrease'?-1:1);
    if(quantity>99){toast('Tối đa 99 sản phẩm mỗi loại');return}
    syncCart(await requestApi('cart','PUT',{productId:id,quantity,revision}));
    if($('panel').open)showCart();else toast('Đã thêm vào giỏ hàng');
  } catch(error) {
    if(error.status===409) {
      try {syncCart(await requestApi('cart'));showCart()} catch {}
    }
    const msg=error.status?error.message:'Mất kết nối máy chủ. Vui lòng thử lại.';
    if($('panel').open) {
      let feedback=$('panelBody').querySelector('[role="alert"]');
      if(!feedback){feedback=document.createElement('p');feedback.setAttribute('role','alert');$('panelBody').append(feedback)}
      feedback.textContent=msg;
    } else toast(msg);
  } finally {saving=false}
}
let timer;
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2300)}
function toCatalog(){$('catalog').scrollIntoView({block:'start'});}
function reset(){Object.assign(state,{category:'',brand:'',budget:'',liked:false});$('search').value='';$('sort').value='featured';render()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b)return;
  const action=b.dataset.action,id=b.dataset.id,p=item(id);
  switch(action){
    case 'close':$('panel').close();break;
    case 'browse':$('panel').close();reset();toCatalog();break;
    case 'slide':case 'next':case 'prev':state.slide=action==='slide'?Number(b.dataset.slide):(state.slide+(action==='next'?1:collections.length-1))%collections.length;hero();document.querySelector(action==='slide'?'[data-slide="'+state.slide+'"]':'[data-action="'+action+'"]').focus({preventScroll:true});break;
    case 'category':state.category=state.category===id?'':id;state.liked=false;render();toCatalog();break;
    case 'favorites':state.liked=!state.liked;if(state.liked){state.category='';state.brand='';state.budget='';$('search').value=''}render();toCatalog();break;
    case 'like':likes.has(id)?likes.delete(id):likes.add(id);save('likes',[...likes]);render();document.querySelector('[data-action="like"][data-id="'+id+'"]')?.focus({preventScroll:true});toast(likes.has(id)?'Đã lưu vào yêu thích':'Đã bỏ khỏi yêu thích');break;
    case 'filters':filters();break;
    case 'resetFilters':for(const sel of $('filterForm').querySelectorAll('select'))sel.value='';break;
    case 'account':void accountUI.open();break;
    case 'settings':settings();break;
    case 'theme':document.documentElement.dataset.theme=id;try{localStorage.setItem('voltbyte-theme',id)}catch{}settings();document.querySelector('.themeOption.chosen').focus();break;
    case 'detail':detail(p);break;
    case 'checkout':checkoutForm();break;
    case 'add':case 'cart':case 'increase':case 'decrease':case 'remove':case 'orders':
      void shoppingAction(action,id);break;
    case 'clearOne':if(b.dataset.key==='query')$('search').value='';else state[b.dataset.key]=b.dataset.key==='liked'?false:'';render();break;
    case 'reset':reset();break;
  }
});
$('searchForm').onsubmit=e=>{e.preventDefault();render();toCatalog();$('search').blur()};
$('search').oninput=render;$('sort').onchange=render;
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('panel').open&&!e.target.closest('input,select,textarea')){e.preventDefault();$('search').focus()}});
$('panel').addEventListener('click',e=>{if(e.target===$('panel')){const r=$('panel').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('panel').close()}});
document.querySelectorAll('.brand,.footerBrand').forEach(a=>a.onclick=e=>{e.preventDefault();reset();window.scrollTo(0,0)});
const accountUI = createAccountUI({requestApi,setPanel,escapeHtml,toast,orderHistory});
void accountUI.refreshBadge();
hero();render();refreshCart();
}
storefront().catch(()=>{
  $('products').innerHTML='<div class="empty"><h3>Chưa kết nối được cửa hàng</h3><p>Kiểm tra kết nối đến máy chủ rồi tải lại trang.</p><button class="primary" id="reloadStore">Thử lại</button></div>';
  $('reloadStore').onclick=()=>location.reload();
});
