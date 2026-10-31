# -*- coding: utf-8 -*-
"""iconiq v6.4 — accounts + server-held materials + gateway checkout.
Removes the embedded client vault entirely; materials now come only from the
iconiq server, which decrypts them solely for entitled accounts."""
import io, re, sys

P = '/home/z/my-project/download/index.html'
s = io.open(P, encoding='utf-8').read()
orig = s

# E0 — strip the embedded vault (paid content no longer ships to the client)
pat = re.compile(r'<script>window\.__IQ_VAULT__=.*?</script>\n?', re.S)
if len(pat.findall(s)) != 1:
    sys.exit('ABORT: vault script block not found exactly once')
s = pat.sub('', s, count=1)

edits = []

# E1 — ownership: the server is the source of truth when reachable
edits.append((
"function owns(id){return !!owned()[id]}",
"""function ownedAll(){return SRV.ok?SRV.owned:owned()}
function owns(id){return !!ownedAll()[id]}"""))

# E2 — SRV/AUTH state + account functions (inserted before the ledger section)
edits.append((
"/* ============ PURCHASES — signed entitlement ledger ============ */",
"""/* ============ SERVER — accounts, server-held materials, gateway checkout ============
   Materials never ship in the bundle: the server decrypts a course's lessons
   only for an account holding a verified entitlement. Purchases attach to the
   ACCOUNT, so they survive cleared storage and new devices. */
var SRV={ok:false,mode:'demo',user:null,owned:{},hist:[]};
var AUTH={open:false,mode:'login',buyId:null,busy:false,err:''};
function srvFetch(url,opts){opts=opts||{};opts.credentials='same-origin';if(opts.body)opts.headers=opts.headers||{};if(opts.body)opts.headers['Content-Type']='application/json';return fetch(url,opts)}
function refreshServer(){
  return srvFetch('/api/purchases').then(function(r){return r.ok?r.json():null}).then(function(d){
    SRV.user=(d&&d.user)||null;SRV.owned={};SRV.hist=[];
    if(d){(d.purchases||[]).forEach(function(p){SRV.owned[p.courseId]={ref:p.ref,ts:p.ts}});SRV.hist=d.history||[]}
    renderHist();paintProfile();refreshLists();
  }).catch(function(){})
}
function mergeReceipts(){
  if(!SRV.user)return Promise.resolve();
  var rec=owned();if(!Object.keys(rec).length)return Promise.resolve();
  return srvFetch('/api/purchases/merge',{method:'POST',body:JSON.stringify({receipts:rec})})
    .then(function(r){return r.ok?r.json():null})
    .then(function(d){if(d&&d.granted&&d.granted.length)toastFx('Synced '+d.granted.length+' earlier purchase'+(d.granted.length===1?'':'s')+' to your account ✓')})
    .then(refreshServer).catch(function(){})
}
function openAuth(mode,buyId){
  AUTH={open:true,mode:mode||'login',buyId:buyId||null,busy:false,err:''};
  renderAuth();$('#authOv').classList.add('show');
  var av=$('.view.active');if(av)av.style.overflow='hidden';
}
function closeAuth(){
  AUTH.open=false;AUTH.busy=false;
  $('#authOv').classList.remove('show');
  var av=$('.view.active');if(av&&!CO.open&&!$('#lsOv').classList.contains('show'))av.style.overflow='';
}
function renderAuth(){
  var login=AUTH.mode==='login';
  var h='<div class="sh-h"><h3>'+icon('i-user')+(login?'Sign in':'Create account')+'</h3><button class="sh-x" data-authx aria-label="Close">'+icon('i-x')+'</button></div>'
    +(AUTH.err?'<div class="sh-err">'+icon('i-info')+'<span>'+esc(AUTH.err)+'</span></div>':'')
    +'<div class="auth-tabs"><button class="auth-tab'+(login?' on':'')+'" data-authtab="login">Sign in</button><button class="auth-tab'+(!login?' on':'')+'" data-authtab="register">Create account</button></div>'
    +'<div class="sh-newform">'
    +(!login?'<div class="f-field"><label for="auName">Name</label><input id="auName" type="text" placeholder="Alex Creative" autocomplete="name"></div>':'')
    +'<div class="f-field"><label for="auMail">Email</label><input id="auMail" type="email" placeholder="you@studio.com" autocomplete="email"></div>'
    +'<div class="f-field"><label for="auPass">Password</label><input id="auPass" type="password" placeholder="'+(login?'Your password':'At least 8 characters')+'" autocomplete="'+(login?'current-password':'new-password')+'"></div>'
    +'<p class="sh-hint">Purchases attach to your account and follow you to any device. Passwords are stored only as salted scrypt hashes — never in plain text.</p></div>'
    +'<button class="btn btn-grad" id="authGo">'+(login?'Sign in':'Create account')+'</button>';
  $('#authBody').innerHTML=h;
  $('#authGo').addEventListener('click',submitAuth);
}
function submitAuth(){
  if(AUTH.busy)return;
  var name=AUTH.mode==='register'?$('#auName').value.trim():'';
  var mail=$('#auMail').value.trim(),pass=$('#auPass').value;
  if(AUTH.mode==='register'&&!name){AUTH.err='Please enter your name.';renderAuth();return}
  if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(mail)){AUTH.err='Please enter a valid email address.';renderAuth();return}
  if(pass.length<8){AUTH.err='Password must be at least 8 characters.';renderAuth();return}
  AUTH.busy=true;
  var go=$('#authGo');if(go){go.setAttribute('disabled','');go.innerHTML='<span class="spin"></span>One moment…'}
  srvFetch('/api/auth/'+(AUTH.mode==='register'?'register':'login'),{method:'POST',body:JSON.stringify({name:name,email:mail,pass:pass})})
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){
      AUTH.busy=false;
      if(!x.ok){AUTH.err=x.d.error||'Something went wrong.';renderAuth();return}
      var wasBuy=AUTH.buyId;
      closeAuth();
      toastFx('Welcome'+(AUTH.mode==='register'?' to iconiq':' back')+', '+x.d.user.name.split(' ')[0]+' 👋');
      return refreshServer().then(mergeReceipts).then(function(){
        if(wasBuy)openCheckout(wasBuy);
        else if(location.hash.indexOf('#/course/')===0)router();
      });
    })
    .catch(function(){AUTH.busy=false;AUTH.err='Network error — is the iconiq server running?';renderAuth()})
}
function signOut(){
  srvFetch('/api/auth/logout',{method:'POST'}).catch(function(){}).then(function(){
    SRV.user=null;SRV.owned={};SRV.hist=[];
    RAM={};
    refreshLists();paintProfile();renderHist();
    toastFx('Signed out — purchases stay safe on your account');
  })
}

/* ============ PURCHASES — signed entitlement ledger ============ */"""))

# E3 — materialFor: fetch server-decrypted materials (client holds NO content)
edits.append((
"""var VAULT=window.__IQ_VAULT__||null;
var RAM={};
var LS={c:null,i:0};
function _rev(s){return s.split('').reverse().join('')}
function _b64(b){var s=atob(b),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
function _te(s){return new TextEncoder().encode(s)}
function materialFor(id){
  if(RAM[id])return Promise.resolve(RAM[id]);
  if(!VAULT||!VAULT.d||!VAULT.d[id]||!owns(id)||!window.crypto||!crypto.subtle)return Promise.resolve(null);
  var pass=VAULT.k.map(_rev).join('');
  return crypto.subtle.importKey('raw',_te(pass),'PBKDF2',false,['deriveKey'])
   .then(function(base){return crypto.subtle.deriveKey({name:'PBKDF2',salt:_b64(VAULT.salt),iterations:VAULT.it,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt'])})
   .then(function(key){return crypto.subtle.decrypt({name:'AES-GCM',iv:_b64(VAULT.d[id].i),additionalData:_te('iconiq.material.'+id)},key,_b64(VAULT.d[id].c))})
   .then(function(pt){var m=JSON.parse(new TextDecoder().decode(pt));RAM[id]=m;return m})
   .catch(function(){return null});
}""",
"""/* Materials come from the iconiq server, which decrypts them only for an
   entitled account. This bundle contains NO paid content at all — decrypted
   text is cached in RAM for the session only, never written to storage. */
var RAM={};
var LS={c:null,i:0};
function materialFor(id){
  if(RAM[id])return Promise.resolve(RAM[id]);
  if(!SRV.ok)return Promise.resolve(null);
  return srvFetch('/api/materials/'+encodeURIComponent(id))
   .then(function(r){
     if(r.ok)return r.json();
     if(r.status===401)toastFx('Please sign in to open lessons');
     else if(r.status===403)toastFx('Buy the course to open its materials');
     return null;
   })
   .then(function(m){if(m)RAM[id]=m;return m})
   .catch(function(){return null});
}"""))

# E4 — lesson loading toast
edits.append((
"  if(!RAM[id])toastFx('Decrypting lesson…');",
"  if(!RAM[id])toastFx('Loading lesson…');"))

# E5 — checkout requires the server and a signed-in account
edits.append((
"""function openCheckout(id){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  var cs=cardsForPay();
  CO={open:true,c:c,stage:'form',sel:cs.length?cs[0].id:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
  closeLS();
  renderSheet();""",
"""function openCheckout(id){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  if(!SRV.ok){toastFx('Checkout needs the iconiq server — run “node server.js” and reload');return}
  if(!SRV.user){openAuth('login',id);return}
  CO={open:true,c:c,stage:'form',sel:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
  closeLS();
  renderSheet();"""))

# E6 — checkout sheet: single card form (gateway handles saved methods)
edits.append((
"""    +'<div class="sh-lab">Payment method</div><div class="pm">';
  cs.forEach(function(k){
    h+='<button class="pm-row'+(CO.sel===k.id?' on':'')+'" data-pm="'+k.id+'"><span class="pm-dot"></span>'
      +'<span class="card-ic v-'+k.brand+'">'+brandLabel(k.brand)+'</span>'
      +'<span class="pm-tx"><b>•••• '+k.last4+'</b><small>'+esc(k.name)+' • exp '+k.exp+'</small></span></button>';
  });
  h+='<button class="pm-row'+(CO.sel==='new'?' on':'')+'" data-pm="new"><span class="pm-dot"></span>'
    +'<span class="card-ic v-card"><svg class="ic" style="width:15px;height:15px;stroke-width:2.2"><use href="#i-plus"/></svg></span>'
    +'<span class="pm-tx"><b>Use a new card</b><small>Visa or Mastercard</small></span></button></div>';
  if(CO.sel==='new'){""",
"""    +'<div class="sh-lab">Payment method</div>'
    +'<div class="pm-note">'+icon('i-card')+'Visa or Mastercard · handled by the secure gateway</div>';
  {"""))

# E7 — startPay: gateway session → server-side validation
edits.append((
"""function startPay(){
  if(CO.busy)return;
  var c=CO.c;
  if(CO.sel==='new'){
    CO.formVals={name:$('#coName').value,num:$('#coNum').value,exp:$('#coExp').value,cvc:$('#coCvc').value};
    var digits=CO.formVals.num.replace(/\\D/g,'');
    var bad=false;
    function flag(id,isBad){var e2=$(id);if(e2)e2.classList.toggle('err',isBad);if(isBad)bad=true}
    flag('#coName',!CO.formVals.name.trim());
    flag('#coNum',!luhn(digits));
    flag('#coExp',!/^(0[1-9]|1[0-2])\\/\\d{2}$/.test(CO.formVals.exp.trim()));
    flag('#coCvc',!/^\\d{3,4}$/.test(CO.formVals.cvc.trim()));
    if(bad){CO.err='Please check the highlighted card details.';renderSheet();return}
    CO.newLast4=digits.slice(-4);CO.newBrand=brandOf(digits);
  } else {
    var card=null;cardsForPay().forEach(function(k){if(k.id===CO.sel)card=k});
    if(!card){CO.err='Pick a payment method to continue.';renderSheet();return}
    CO.newLast4=card.last4;CO.newBrand=card.brand;
  }
  CO.busy=true;
  var pb=$('#payBtn');if(pb){pb.setAttribute('disabled','');pb.innerHTML='<span class="spin"></span>Processing…'}
  setTimeout(function(){
    CO.busy=false;
    var l=CO.newLast4;
    if(l==='0002'){CO.err='Your card was declined by the issuer (demo •••• '+l+'). Try another card.';renderSheet();return}
    if(l==='9995'){CO.err='Insufficient funds on •••• '+l+' (demo). Try another card.';renderSheet();return}
    CO.stage='otp';renderSheet();
  },1100);
}""",
"""function startPay(){
  if(CO.busy)return;
  var c=CO.c;
  CO.formVals={name:$('#coName')?$('#coName').value:'',num:$('#coNum')?$('#coNum').value:'',exp:$('#coExp')?$('#coExp').value:'',cvc:$('#coCvc')?$('#coCvc').value:''};
  var digits=CO.formVals.num.replace(/\\D/g,'');
  var bad=false;
  function flag(id,isBad){var e2=$(id);if(e2)e2.classList.toggle('err',isBad);if(isBad)bad=true}
  flag('#coName',!CO.formVals.name.trim());
  flag('#coNum',!luhn(digits));
  flag('#coExp',!/^(0[1-9]|1[0-2])\\/\\d{2}$/.test(CO.formVals.exp.trim()));
  flag('#coCvc',!/^\\d{3,4}$/.test(CO.formVals.cvc.trim()));
  if(bad){CO.err='Please check the highlighted card details.';renderSheet();return}
  CO.busy=true;
  var pb=$('#payBtn');if(pb){pb.setAttribute('disabled','');pb.innerHTML='<span class="spin"></span>Processing…'}
  var sid=null;
  srvFetch('/api/checkout',{method:'POST',body:JSON.stringify({courseId:c.id})})
   .then(function(r){return r.json().then(function(d){if(!r.ok)throw d;return d})})
   .then(function(d){
     if(d.provider==='stripe'){location.href=d.url;throw{silent:true}}
     sid=d.sid;
     return srvFetch('/api/checkout/confirm',{method:'POST',body:JSON.stringify({sid:sid,card:CO.formVals})})
       .then(function(r){return r.json().then(function(d2){if(!r.ok)throw d2;return d2})});
   })
   .then(function(d2){
     CO.busy=false;CO.sid=sid;CO.newLast4=d2.last4;CO.newBrand=d2.brand;
     CO.stage='otp';renderSheet();
   })
   .catch(function(e){
     CO.busy=false;
     if(e&&e.silent)return;
     CO.err=(e&&e.error)||'Payment could not be started — is the iconiq server running?';
     renderSheet();
   });
}"""))

# E8 — verifyOtp: server grants the entitlement
edits.append((
"""function verifyOtp(){
  if(CO.busy)return;
  var ds=$$('.otp input').map(function(i){return i.value}).join('');
  if(ds.length<6){toastFx('Enter all 6 digits of your verification code');return}
  CO.busy=true;
  var ob=$('#otpBtn');if(ob){ob.setAttribute('disabled','');ob.innerHTML='<span class="spin"></span>Confirming payment…'}
  setTimeout(function(){
    CO.busy=false;
    grantPurchase(CO.c);
    CO.stage='ok';CO.formVals=null;CO.err='';
    renderSheet();
  },1000);
}""",
"""function verifyOtp(){
  if(CO.busy)return;
  var ds=$$('.otp input').map(function(i){return i.value}).join('');
  if(ds.length<6){toastFx('Enter all 6 digits of your verification code');return}
  CO.busy=true;
  var ob=$('#otpBtn');if(ob){ob.setAttribute('disabled','');ob.innerHTML='<span class="spin"></span>Confirming payment…'}
  srvFetch('/api/checkout/verify',{method:'POST',body:JSON.stringify({sid:CO.sid,code:ds})})
   .then(function(r){return r.json().then(function(d){if(!r.ok)throw d;return d})})
   .then(function(d){
     CO.busy=false;
     SRV.owned[d.courseId]={ref:d.ref,ts:d.ts};
     SRV.hist.unshift({t:CO.c.title+' — Enrollment',d:fmtDate(d.ts),a:'$'+CO.c.price.toFixed(2),ref:d.ref});
     CO.stage='ok';CO.formVals=null;CO.err='';
     closeLS();renderHist();refreshLists();paintProfile();
     renderSheet();
   })
   .catch(function(e){
     CO.busy=false;
     CO.err=(e&&e.error)||'Verification failed — please try again.';
     CO.stage='form';CO.formVals=CO.formVals||null;renderSheet();
   });
}"""))

# E9 — remove the local grant path (server grants now)
edits.append((
"""function grantPurchase(c){
  var own=owned();
  if(own[c.id])return;
  var ts=Date.now(),rf=txnRef();
  own[c.id]=mkOwn(c.id,c.price,ts,rf);
  store.set('owned',own);
  var p=store.get('purch',[]);
  p.unshift({t:c.title+' — Enrollment',d:fmtDate(ts),a:'$'+c.price.toFixed(2),ref:rf,ts:ts});
  store.set('purch',p);
  closeLS();renderHist();refreshLists();paintProfile();
}
""",""))

# E10 — profile header + stats reflect the account; account row state
edits.append((
"""  var u=user();var name=u.name||'Alex Creative';
  $('#profAva').textContent=name.charAt(0).toUpperCase();
  $('#profAva').style.background=HUES[u.hue||0];
  $('#profName').textContent=name;
  $('#profMail').textContent=u.email||'alex@iconiq.studio';""",
"""  var u=user();var name=u.name||'Alex Creative';
  if(SRV.user){name=SRV.user.name;u.email=SRV.user.email}
  $('#profAva').textContent=name.charAt(0).toUpperCase();
  $('#profAva').style.background=HUES[u.hue||0];
  $('#profName').textContent=name;
  $('#profMail').textContent=u.email||'alex@iconiq.studio';"""))
edits.append((
"  var en=owned();var keys=Object.keys(en);",
"  var en=ownedAll();var keys=Object.keys(en);\n  var at=$('#authTitle'),as=$('#authSub');\n  if(at&&as){if(!SRV.ok){at.textContent='Server offline';as.textContent='Run node server.js for accounts'}else if(SRV.user){at.textContent=SRV.user.email;as.textContent='Tap to sign out'}else{at.textContent='Sign in';as.textContent='Sync purchases across devices'}}"))

# E11 — history: server rows first when signed in
edits.append((
"function histAll(){return store.get('purch',[]).concat(HIST)}",
"function histAll(){return SRV.ok?SRV.hist.concat(HIST):store.get('purch',[]).concat(HIST)}"))

# E12 — sheetOk reads merged ownership
edits.append((
"  var rec=owned()[c.id]||{};",
"  var rec=ownedAll()[c.id]||{};"))

# E13 — delegation: auth sheet handlers
edits.append((
"""  if((el=e.target.closest('[data-lsx]'))){closeLS();return}
  if(e.target.id==='lsOv'){closeLS();return}""",
"""  if((el=e.target.closest('[data-lsx]'))){closeLS();return}
  if(e.target.id==='lsOv'){closeLS();return}
  if((el=e.target.closest('[data-authx]'))){closeAuth();return}
  if(e.target.id==='authOv'){closeAuth();return}
  if((el=e.target.closest('[data-authtab]'))){AUTH.mode=el.dataset.authtab;AUTH.err='';renderAuth();return}
  if((el=e.target.closest('[data-auth]'))){if(SRV.user)signOut();else openAuth('login');return}"""))

# E14 — INIT: boot after server probe; ESC also closes the auth sheet
edits.append((
"""try{localStorage.removeItem('iq_enrolls')}catch(e){}
renderServices();renderFeat();
renderChipRow($('#sChips'),SCATS,'All');
renderChipRow($('#cChips'),CCATS,'All');
renderCourses('All');renderSearch();renderRecents();
renderUpdates();renderCards();renderHist();
paintProfile();paintBadges();
window.addEventListener('hashchange',router);
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(CO.open)closeCheckout();if($('#lsOv').classList.contains('show'))closeLS()});
router();
})();""",
"""try{localStorage.removeItem('iq_enrolls')}catch(e){}
window.addEventListener('hashchange',router);
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(CO.open)closeCheckout();if($('#lsOv').classList.contains('show'))closeLS();if($('#authOv').classList.contains('show'))closeAuth()});
var booted=false;
function bootUi(){
  if(booted)return;booted=true;
  renderServices();renderFeat();
  renderChipRow($('#sChips'),SCATS,'All');
  renderChipRow($('#cChips'),CCATS,'All');
  renderCourses('All');renderSearch();renderRecents();
  renderUpdates();renderCards();renderHist();
  paintProfile();paintBadges();
  router();
}
/* Probe for the iconiq server (accounts + server-held materials).
   If it is not running, the app still works as a storefront. */
fetch('/api/health',{credentials:'same-origin'})
  .then(function(r){return r.ok?r.json():null})
  .then(function(h){if(h&&h.ok){SRV.ok=true;SRV.mode=h.gateway||'demo';return refreshServer().then(mergeReceipts)}})
  .catch(function(){})
  .then(bootUi);
})();"""))

# E15 — auth sheet markup (after the lesson sheet)
edits.append((
"""<div class="sheet-ov ls-ov" id="lsOv">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Lesson viewer">
    <div class="sh-handle"></div>
    <div id="lsBody"></div>
  </div>
</div>""",
"""<div class="sheet-ov ls-ov" id="lsOv">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Lesson viewer">
    <div class="sh-handle"></div>
    <div id="lsBody"></div>
  </div>
</div>

<!-- ================= AUTH SHEET ================= -->
<div class="sheet-ov ls-ov" id="authOv" style="z-index:57">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Account">
    <div class="sh-handle"></div>
    <div id="authBody"></div>
  </div>
</div>"""))

# E16 — account row in the profile menu
edits.append((
"""        <button class="m-row" data-go="#/edit-profile">
          <span class="m-ic" style="background:var(--grad-soft)"><svg class="ic"><use href="#i-edit"/></svg></span>
          <span class="m-tx"><b>Edit Profile</b><small>Name, email &amp; avatar</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>""",
"""        <button class="m-row" id="authRow" data-auth>
          <span class="m-ic" style="background:var(--grad)"><svg class="ic"><use href="#i-user"/></svg></span>
          <span class="m-tx"><b id="authTitle">Sign in</b><small id="authSub">Sync purchases across devices</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>
        <button class="m-row" data-go="#/edit-profile">
          <span class="m-ic" style="background:var(--grad-soft)"><svg class="ic"><use href="#i-edit"/></svg></span>
          <span class="m-tx"><b>Edit Profile</b><small>Name, email &amp; avatar</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>"""))

# E17 — CSS for pm-note and auth tabs
edits.append((
".prog-sub{display:block;font-size:11.5px;color:var(--mut);margin-top:8px;font-weight:500}",
""".prog-sub{display:block;font-size:11.5px;color:var(--mut);margin-top:8px;font-weight:500}
.pm-note{display:flex;gap:8px;align-items:center;font-size:12px;font-weight:600;color:var(--ink2);background:var(--bg);border-radius:12px;padding:11px 13px;margin:2px 2px 12px}
.pm-note .ic{width:16px;height:16px;color:var(--blue)}
.auth-tabs{display:flex;gap:6px;background:var(--bg);border-radius:14px;padding:4px;margin:0 2px 14px}
.auth-tab{flex:1;padding:10px;border-radius:11px;font-size:13px;font-weight:600;color:var(--mut);transition:.2s}
.auth-tab.on{background:#fff;color:var(--ink);box-shadow:var(--shadow-1)}"""))

# E18 — FAQ reflects the new storage answer
edits.append((
"""          <p>Paid lessons stay sealed: in this app they exist only as AES-256-GCM encrypted data that nothing can read until your purchase record verifies. A lesson is decrypted in memory for your session when you open it and is never saved in readable form — until you pay, no course text, files or resources are stored anywhere on your device.</p>""",
"""          <p>Paid lessons are no longer stored in the app at all. They live on iconiq’s server, encrypted at rest, and are delivered only to your signed-in account after a purchase is verified — the app asks the server for each lesson the moment you open it. Nothing readable is kept on your device, and your purchases follow your account to any device you sign in on.</p>"""))

# E19 — checkout security note reflects the gateway split
edits.append((
"""<b>Demo checkout — no real money moves.</b> Card numbers and CVC are validated in memory only and never saved: storage keeps just the brand and last 4 digits, the same tokenization rule real gateways enforce.""",
"""<b>Gateway: demo — no real money moves.</b> Card details are validated by the iconiq server and never stored — only the brand and last 4 digits remain, on the checkout session. Set IQ_STRIPE_SECRET to route this same button through real Stripe Checkout."""))

# E20 — version bump
edits.append((
"""<p class="ver">iconiq • v6.3 • CREATIVE STUDIO</p>""",
"""<p class="ver">iconiq • v6.4 • CREATIVE STUDIO</p>"""))

fails = []
for i, (old, new) in enumerate(edits):
    n = s.count(old)
    if n != 1:
        fails.append((i, n, old[:110]))
if fails:
    for i, n, frag in fails:
        print('EDIT %d count=%d :: %r' % (i, n, frag))
    sys.exit('ABORT: %d edit(s) with bad anchors' % len(fails))

for old, new in edits:
    s = s.replace(old, new, 1)

io.open(P, 'w', encoding='utf-8').write(s)
print('APPLIED %d edits. size %d -> %d' % (len(edits), len(orig), len(s)))
