function createAccountUI({requestApi,setPanel,escapeHtml,toast,orderHistory}) {
  const button=document.querySelector('.accountButton');
  const guestIcon=button.innerHTML;
  let sdkPromise;
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('voltbyte-account'):null;
  if(channel)channel.onmessage=()=>location.reload();
  function updateBadge(account) {
    button.classList.toggle('signedIn',Boolean(account));
    button.title=account?'Tài khoản của '+account.name:'Tài khoản';
    button.setAttribute('aria-label',button.title);
    if(account)button.textContent=Array.from(account.name)[0]?.toUpperCase()||'V';
    else button.innerHTML=guestIcon;
  }
  async function refreshBadge() {
    try{updateBadge((await requestApi('account')).account)}catch{}
  }
  function changeSession() {
    try{localStorage.removeItem('voltbyte-pending-order')}catch{}
    channel?.postMessage('changed');
    location.reload();
  }
  function loadGoogle() {
    if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
    if(!sdkPromise)sdkPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://accounts.google.com/gsi/client';
      script.async=true;
      script.onload=()=>resolve(window.google.accounts.id);
      script.onerror=()=>{sdkPromise=null;script.remove();reject(new Error('Chưa tải được nút Google. Hãy thử mở lại phần tài khoản.'))};
      document.head.append(script);
    });
    return sdkPromise;
  }
  const errorText=error=>error.status?error.message:'Chưa kết nối được máy chủ. Vui lòng thử lại.';
  async function googleButton(state,slot,feedback) {
    if(!state.googleClientId){
      slot.innerHTML='<p>Đăng nhập Google sẽ khả dụng sau khi cửa hàng kết nối Google.</p>';
      return;
    }
    try {
      const sdk=await loadGoogle();
      if(!slot.isConnected)return;
      sdk.initialize({client_id:state.googleClientId,nonce:state.nonce,auto_select:false,callback:async ({credential})=>{
        try{await requestApi('auth/google','POST',{credential});changeSession()}
        catch(error){feedback.textContent=errorText(error)}
      }});
      sdk.renderButton(slot,{theme:'outline',size:'large',locale:'vi',text:'continue_with',width:Math.min(320,slot.clientWidth||240)});
    } catch(error){slot.textContent=error.message}
  }
  function signInForm(state,register=false) {
    const label=register?'Tạo tài khoản':'Đăng nhập';
    setPanel('Tài khoản Voltbyte',
      '<div class="accountTabs"><button id="tabLogin" aria-pressed="'+!register+'">Đăng nhập</button><button id="tabRegister" aria-pressed="'+register+'">Tạo tài khoản</button></div>'+
      '<form class="accountForm" id="signInForm">'+
      (register?'<label>Tên hiển thị<input name="name" autocomplete="nickname" maxlength="64" required></label>':'')+
      '<label>Tên đăng nhập<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="32" required></label>'+
      '<label>Mật khẩu<input type="password" name="password" autocomplete="'+(register?'new-password':'current-password')+'" '+(register?'minlength="12" placeholder="Ít nhất 12 ký tự"':'')+' required></label>'+
      '<p role="alert"></p><button class="primary" type="submit">'+label+'</button></form><div class="accountGoogle"></div>');
    const form=document.getElementById('signInForm'),feedback=form.querySelector('[role=alert]');
    document.getElementById('tabLogin').onclick=()=>signInForm(state,false);
    document.getElementById('tabRegister').onclick=()=>signInForm(state,true);
    form.onsubmit=async event=>{
      event.preventDefault();
      const submit=form.querySelector('button');submit.disabled=true;feedback.textContent='';
      try{await requestApi(register?'auth/register':'auth/login','POST',Object.fromEntries(new FormData(form)));changeSession()}
      catch(error){feedback.textContent=errorText(error);submit.disabled=false}
    };
    void googleButton(state,document.querySelector('.accountGoogle'),feedback);
  }
  function profileForm(account) {
    const identifier=account.provider==='google'?'Google · '+account.email:'Tên đăng nhập · '+account.username;
    const passwordForm=account.provider==='local'?'<details class="passwordSection"><summary>Đổi mật khẩu</summary><form class="accountForm" id="passwordForm"><label>Mật khẩu hiện tại<input name="currentPassword" type="password" autocomplete="current-password" maxlength="72" required></label><label>Mật khẩu mới<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="72" required><small>Dùng ít nhất 12 ký tự. Đổi mật khẩu sẽ đăng xuất các thiết bị khác.</small></label><p role="alert"></p><button class="primary">Cập nhật mật khẩu</button></form></details>':'';
    setPanel('Tài khoản của bạn','<p class="muted">'+escapeHtml(identifier)+'</p><form class="accountForm" id="profileForm"><label>Tên hiển thị<input name="name" autocomplete="nickname" maxlength="64" value="'+escapeHtml(account.name)+'" required></label><p role="alert"></p><button class="primary">Lưu thay đổi</button></form>'+passwordForm+'<div class="accountLinks"><button class="control" id="accountOrders">Lịch sử đơn hàng</button><button class="control" id="signOut">Đăng xuất</button></div>');
    const form=document.getElementById('profileForm');
    const feedback=form.querySelector('[role=alert]');
    form.onsubmit=async event=>{
      event.preventDefault();const submit=form.querySelector('button');submit.disabled=true;
      try{const {account}=await requestApi('account','PATCH',{name:form.elements.name.value});updateBadge(account);feedback.textContent='Đã lưu tên hiển thị.'}
      catch(error){feedback.textContent=errorText(error)}finally{submit.disabled=false}
    };
    const password=document.getElementById('passwordForm');
    if(password)password.onsubmit=async event=>{
      event.preventDefault();
      const submit=password.querySelector('button'),message=password.querySelector('[role=alert]');
      submit.disabled=true;message.textContent='';
      try {
        await requestApi('auth/password','POST',Object.fromEntries(new FormData(password)));
        window.google?.accounts?.id?.disableAutoSelect();
        changeSession();
      } catch(error) {
        message.textContent=errorText(error);submit.disabled=false;
      }
    };
    document.getElementById('accountOrders').onclick=()=>orderHistory().catch(error=>{feedback.textContent=errorText(error)});
    document.getElementById('signOut').onclick=async()=>{
      try{await requestApi('auth/logout','POST',{});window.google?.accounts?.id?.disableAutoSelect();changeSession()}
      catch(error){feedback.textContent=errorText(error)}
    };
  }
  async function open() {
    try{const state=await requestApi('account');updateBadge(state.account);if(state.account)profileForm(state.account);else signInForm(state)}
    catch(error){toast(errorText(error))}
  }
  return {open,refreshBadge};
}
