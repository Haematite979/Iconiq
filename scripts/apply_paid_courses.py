# -*- coding: utf-8 -*-
"""iconiq v6.2 — apply paid-courses gate (remaining 14 edits).
All non-ASCII chars are written as \\uXXXX escapes so nothing can be mangled in transit."""
import io, sys

P = '/home/z/my-project/index.html'
s = io.open(P, encoding='utf-8').read()
orig = s

BUL = '\u2022'   # bullet
MDOT = '\u00b7'  # middle dot
EMD = '\u2014'   # em dash
RSQ = '\u2019'   # right single quote
LDQ = '\u201c'
RDQ = '\u201d'
ARR = '\u2192'   # rightwards arrow
CLAP = '\U0001F3AC'  # clapper
GRAD = '\U0001F389'  # tada
GRAD2 = '\U0001F3A9' # graduation cap
LOCKE = '\U0001F512' # lock

edits = []

# E1 — search results: show course price  (anchor starts at +c.title: '<b>' does not exist as literal)
edits.append((
  "+c.title+'</b><small>'+c.lessons+' '+c.unit+' " + BUL + " '+c.hrs+'</small></span>'",
  "+c.title+'</b><small>'+c.lessons+' '+c.unit+' " + BUL + " '+c.hrs+' " + BUL + " $'+c.price+'</small></span>'"
))

# E2 — renderCourse: ownership-aware curriculum
edits.append((
"""  var en=enrolls();var on=!!en[id];
  var curr=c.curr.map(function(t,i){
    var free=i<2;
    return '<div class="curr-row"><span class="curr-n">'+(i+1)+'</span><span class="curr-tx"><b>'+t+'</b><small>'+(DURS[i%DURS.length])+' min</small></span>'+icon(free?'i-play':'i-lock',free?'free':'')+'</div>';
  }).join('');""",
"""  var en=owned();var on=!!en[id];
  var curr=c.curr.map(function(t,i){
    var unlocked=on||i<2;
    var act=!on?(i<2?' data-preview="'+t+'"':' data-locked="'+t+'"'):'';
    return '<div class="curr-row tap"'+act+'><span class="curr-n">'+(i+1)+'</span><span class="curr-tx"><b>'+t+'</b><small>'+DURS[i%DURS.length]+' min'+(unlocked?'':' " + BUL + " locked')+'</small></span>'+icon(unlocked?'i-play':'i-lock',unlocked?'free':'')+'</div>';
  }).join('');"""
))

# E3 — renderCourse: receipt line (owned) / price card (locked)
edits.append((
"""      +'<div class="m"><b>'+c.hrs.split(' ')[0]+'</b><small>Total time</small></div>'
    +'</div>'
    +(on?'<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">25%</span></div><div class="progress"><i style="width:25%"></i></div></div>':'')""",
"""      +'<div class="m"><b>'+c.hrs.split(' ')[0]+'</b><small>Total time</small></div>'
    +'</div>'
    +(on?'<p class="own-ref">'+icon('i-check')+'Purchased " + BUL + " Ref '+en[id].ref+' " + BUL + " '+fmtDate(en[id].ts)+'</p>'
        :'<div class="price-card" style="margin-top:16px"><span class="price-ic">'+icon('i-card')+'</span><span class="price-tx"><small>One-time payment</small><b>$'+c.price+' <small>lifetime access</small></b></span><button class="btn btn-grad" data-course="'+c.id+'" style="width:auto;padding:12px 20px;font-size:13.5px">Buy Now</button></div>')
    +(on?'<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">25%</span></div><div class="progress"><i style="width:25%"></i></div></div>':'')"""
))

# E4 — renderCourse: curriculum header + Buy CTA
edits.append((
"""    +'<div class="sec"><div class="sec-h"><h3 style="font-size:17px;font-weight:700">Curriculum</h3><span class="sp"></span><span style="font-size:12px;color:var(--mut);font-weight:500">2 free previews</span></div><div class="curr">'+curr+'</div></div>'
    +'<div class="sec"><button class="btn '+(on?'btn-ghost':'btn-grad')+' enroll" data-course="'+c.id+'">'+(on?'Continue learning':'Enroll Now " + EMD + " Free')+'</button></div>'""",
"""    +'<div class="sec"><div class="sec-h"><h3 style="font-size:17px;font-weight:700">Curriculum</h3><span class="sp"></span><span style="font-size:12px;color:var(--mut);font-weight:500">'+(on?'All lessons unlocked':'2 free previews')+'</span></div><div class="curr">'+curr+'</div></div>'
    +(on?'<div class="sec"><button class="btn btn-ghost" data-course="'+c.id+'">Continue learning</button></div>'
        :'<div class="sec"><button class="btn btn-grad" id="buyCta" data-course="'+c.id+'">Buy Now " + EMD + " $'+c.price+'</button><p class="buy-note">'+icon('i-lock')+'Secure checkout " + BUL + " Instant access " + BUL + " 7-day refund</p></div>')"""
))

# E5 — renderHist: merged history + txn refs
edits.append((
"""function renderHist(){
  $('#histList').innerHTML=HIST.map(function(h){
    var plus=h.a.charAt(0)==='+';
    return '<div class="h-row"><span class="h-ic">'+icon('i-cal')+'</span><span class="h-tx"><b>'+h.t+'</b><small>'+h.d+'</small></span><span class="h-amt'+(plus?' ok':'')+'"'+(plus?' style="color:#12a150"':'')+'>'+h.a+'</span></div>';
  }).join('');
}""",
"""function renderHist(){
  $('#histList').innerHTML=histAll().map(function(h){
    var plus=h.a.charAt(0)==='+';
    return '<div class="h-row"><span class="h-ic">'+icon('i-cal')+'</span><span class="h-tx"><b>'+h.t+'</b><small>'+h.d+(h.ref?' " + BUL + " Ref '+h.ref:'')+'</small></span><span class="h-amt'+(plus?' ok':'')+'"'+(plus?' style="color:#12a150"':'')+'>'+h.a+'</span></div>';
  }).join('');
}"""
))

# E6 — paintProfile: count owned courses
edits.append((
  "  var en=enrolls();var keys=Object.keys(en);",
  "  var en=owned();var keys=Object.keys(en);"
))

# E7 — handleEnroll gates to checkout + full checkout module
OLD_ENROLL = """function handleEnroll(id){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  var en=enrolls();
  if(en[id]){
    if($('#v-course').classList.contains('active'))toastFx('Resuming where you left off " + CLAP + "');
    else location.hash='#/course/'+id;
    return;
  }
  en[id]=Date.now();store.set('enrolls',en);
  toastFx('Enrolled in \u201c'+c.title+'\u201d " + GRAD + "');
  refreshLists();paintProfile();
}"""

NEW_ENROLL = """function handleEnroll(id){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  if(owns(id)){
    if($('#v-course').classList.contains('active'))toastFx('Resuming where you left off " + CLAP + "');
    else location.hash='#/course/'+id;
    return;
  }
  openCheckout(id);
}

/* ============ CHECKOUT \u2014 simulated, PCI-conscious payment flow ============ */
var CO={open:false,c:null,stage:'form',sel:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
var DEF_CARD=[{id:1,brand:'visa',name:'Alex Creative',last4:'4242',exp:'09/28'}];
function cardsForPay(){return store.get('cards',DEF_CARD)}
function openCheckout(id){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  var cs=cardsForPay();
  CO={open:true,c:c,stage:'form',sel:cs.length?cs[0].id:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
  renderSheet();
  $('#sheetOv').classList.add('show');
  var av=$('.view.active');if(av)av.style.overflow='hidden';
}
function closeCheckout(){
  CO.open=false;CO.busy=false;
  $('#sheetOv').classList.remove('show');
  var av=$('.view.active');if(av)av.style.overflow='';
}
function sheetForm(c){
  var cs=cardsForPay();
  var h='<div class="sh-h"><h3>'+icon('i-lock')+'Secure Checkout</h3><button class="sh-x" data-shx aria-label="Close">'+icon('i-x')+'</button></div>';
  if(CO.err)h+='<div class="sh-err">'+icon('i-info')+'<span>'+CO.err+'</span></div>';
  h+='<div class="sh-order"><span class="res-ic" style="width:52px;height:52px">'+icon(c.icon)+'</span>'
    +'<span class="sh-otx"><b>'+c.title+'</b><small>'+c.lessons+' '+c.unit+' " + BUL + " '+c.hrs+' " + BUL + " lifetime access</small></span>'
    +'<span class="sh-amt">$'+c.price+'</span></div>'
    +'<div class="sh-tots"><div class="sh-t"><span>Subtotal</span><span>$'+c.price+'.00</span></div>'
    +'<div class="sh-t"><span>Studio fee</span><span style="color:#12a150;font-weight:700">$0.00</span></div>'
    +'<div class="sh-t tot"><span>Total due today</span><span>$'+c.price+'.00</span></div></div>'
    +'<div class="sh-lab">Payment method</div><div class="pm">';
  cs.forEach(function(k){
    h+='<button class="pm-row'+(CO.sel===k.id?' on':'')+'" data-pm="'+k.id+'"><span class="pm-dot"></span>'
      +'<span class="card-ic v-'+k.brand+'">'+brandLabel(k.brand)+'</span>'
      +'<span class="pm-tx"><b>" + BUL*4 + " '+k.last4+'</b><small>'+esc(k.name)+' " + BUL + " exp '+k.exp+'</small></span></button>';
  });
  h+='<button class="pm-row'+(CO.sel==='new'?' on':'')+'" data-pm="new"><span class="pm-dot"></span>'
    +'<span class="card-ic v-card"><svg class="ic" style="width:15px;height:15px;stroke-width:2.2"><use href="#i-plus"/></svg></span>'
    +'<span class="pm-tx"><b>Use a new card</b><small>Visa or Mastercard</small></span></button></div>';
  if(CO.sel==='new'){
    var fv=CO.formVals||{};
    h+='<div class="sh-newform">'
      +'<div class="f-field"><label for="coName">Name on card</label><input id="coName" type="text" placeholder="ALEX CREATIVE" autocomplete="off" value="'+esc(fv.name)+'"></div>'
      +'<div class="f-field"><label for="coNum">Card number</label><input id="coNum" type="text" inputmode="numeric" placeholder="1234 5678 9012 3456" maxlength="19" autocomplete="off" value="'+esc(fv.num)+'"></div>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'
      +'<div class="f-field"><label for="coExp">Expiry</label><input id="coExp" type="text" inputmode="numeric" placeholder="MM/YY" maxlength="5" autocomplete="off" value="'+esc(fv.exp)+'"></div>'
      +'<div class="f-field"><label for="coCvc">CVC</label><input id="coCvc" type="password" inputmode="numeric" placeholder="\u2022\u2022\u2022" maxlength="4" autocomplete="off" value="'+esc(fv.cvc)+'"></div></div>'
      +'<p class="sh-hint">Demo cards \u2014 any valid number succeeds \u00b7 ending 0002 is declined \u00b7 ending 9995 has insufficient funds.</p></div>';
  }
  h+='<div class="sh-sec">'+icon('i-lock')+'<span><b>Demo checkout \u2014 no real money moves.</b> Card numbers and CVC are validated in memory only and never saved: storage keeps just the brand and last 4 digits, the same tokenization rule real gateways enforce.</span></div>';
  h+='<button class="btn btn-grad" id="payBtn">'+icon('i-lock')+'Pay $'+c.price+'.00</button>';
  return h;
}
function sheetOtp(c){
  var last=CO.sel==='new'?(CO.newLast4||'0000'):(function(){var k=null;cardsForPay().forEach(function(x){if(x.id===CO.sel)k=x});return k?k.last4:'0000'})();
  var h='<div class="sh-h"><h3>'+icon('i-lock')+'Verify it\u2019s you</h3><button class="sh-x" data-shx aria-label="Close">'+icon('i-x')+'</button></div>'
    +'<p class="sh-otp-sub">3-D Secure check \u2014 enter the 6-digit code sent to the phone registered with card <b>" + BUL*4 + " '+last+'</b>.</p>'
    +'<div class="otp">'+(function(){var s='';for(var i=0;i<6;i++)s+='<input type="text" inputmode="numeric" maxlength="1" data-otp="'+i+'" aria-label="Digit '+(i+1)+'">';return s})()+'</div>'
    +'<p class="sh-hint" style="text-align:center">Demo step \u2014 any 6 digits work. Mirrors PSD2 / SCA strong customer authentication.</p>'
    +'<button class="btn btn-grad" id="otpBtn" style="margin-top:14px">Verify &amp; Pay $'+c.price+'.00</button>'
    +'<button class="btn btn-ghost" id="otpBack" style="margin-top:10px">Back</button>';
  return h;
}
function sheetOk(c){
  var rec=owned()[c.id]||{};
  var last,brand;
  if(CO.sel==='new'){last=CO.newLast4||'0000';brand=CO.newBrand||'card'}
  else{var k=null;cardsForPay().forEach(function(x){if(x.id===CO.sel)k=x});last=k?k.last4:'0000';brand=k?k.brand:'card'}
  return '<div class="sh-ok"><span class="ok-c">'+icon('i-check')+'</span><h3>Payment successful</h3>'
    +'<p>\u201c'+c.title+'\u201d is unlocked on this device \u2014 forever. A receipt was added to your billing history.</p>'
    +'<div class="sh-tots">'
    +'<div class="sh-t"><span>Amount paid</span><span style="color:var(--ink);font-weight:700">$'+c.price+'.00</span></div>'
    +'<div class="sh-t"><span>Method</span><span style="color:var(--ink)">'+brandLabel(brand)+' " + BUL*4 + " '+last+'</span></div>'
    +'<div class="sh-t"><span>Reference</span><span style="color:var(--ink)">'+(rec.ref||'\u2014')+'</span></div>'
    +'<div class="sh-t"><span>Date</span><span style="color:var(--ink)">'+(rec.ts?fmtDate(rec.ts):'\u2014')+'</span></div>'
    +'</div>'
    +'<button class="btn btn-grad" id="startBtn">Start learning</button>'
    +'<button class="btn btn-ghost" data-shx style="margin-top:10px">Close</button></div>';
}
function renderSheet(){
  var c=CO.c;if(!c)return;
  var b=$('#sheetBody');
  if(CO.stage==='form')b.innerHTML=sheetForm(c);
  else if(CO.stage==='otp')b.innerHTML=sheetOtp(c);
  else b.innerHTML=sheetOk(c);
  wireSheet();
}
function wireSheet(){
  var pay=$('#payBtn');if(pay)pay.addEventListener('click',startPay);
  var ob=$('#otpBtn');if(ob)ob.addEventListener('click',verifyOtp);
  var bk=$('#otpBack');if(bk)bk.addEventListener('click',function(){CO.stage='form';CO.err='';renderSheet()});
  var st=$('#startBtn');if(st)st.addEventListener('click',function(){
    var id=CO.c.id;closeCheckout();
    toastFx('Course unlocked \u2014 happy learning " + GRAD2 + "');
    var t='#/course/'+id;if(location.hash===t)router();else location.hash=t;
  });
  var n=$('#coNum');
  if(n){
    n.addEventListener('input',function(e){var d=e.target.value.replace(/\\D/g,'').slice(0,16);e.target.value=d.replace(/(\\d{4})(?=\\d)/g,'$1 ')});
    $('#coExp').addEventListener('input',function(e){var d=e.target.value.replace(/\\D/g,'').slice(0,4);e.target.value=d.length>2?d.slice(0,2)+'/'+d.slice(2):d});
  }
  $$('.otp input').forEach(function(inp,i){
    inp.addEventListener('input',function(){inp.value=inp.value.replace(/\\D/g,'').slice(0,1);if(inp.value&&i<5)$$('.otp input')[i+1].focus()});
    inp.addEventListener('keydown',function(e){if(e.key==='Backspace'&&!inp.value&&i>0)$$('.otp input')[i-1].focus()});
  });
  if(CO.stage==='otp'){var f=$('.otp input');if(f)try{f.focus()}catch(e){}}
}
function startPay(){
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
  var pb=$('#payBtn');if(pb){pb.setAttribute('disabled','');pb.innerHTML='<span class="spin"></span>Processing\u2026'}
  setTimeout(function(){
    CO.busy=false;
    var l=CO.newLast4;
    if(l==='0002'){CO.err='Your card was declined by the issuer (demo " + BUL*4 + " '+l+'). Try another card.';renderSheet();return}
    if(l==='9995'){CO.err='Insufficient funds on " + BUL*4 + " '+l+' (demo). Try another card.';renderSheet();return}
    CO.stage='otp';renderSheet();
  },1100);
}
function verifyOtp(){
  if(CO.busy)return;
  var ds=$$('.otp input').map(function(i){return i.value}).join('');
  if(ds.length<6){toastFx('Enter all 6 digits of your verification code');return}
  CO.busy=true;
  var ob=$('#otpBtn');if(ob){ob.setAttribute('disabled','');ob.innerHTML='<span class="spin"></span>Confirming payment\u2026'}
  setTimeout(function(){
    CO.busy=false;
    grantPurchase(CO.c);
    CO.stage='ok';CO.formVals=null;CO.err='';
    renderSheet();
  },1000);
}
function grantPurchase(c){
  var own=owned();
  if(own[c.id])return;
  var ts=Date.now(),rf=txnRef();
  own[c.id]=mkOwn(c.id,c.price,ts,rf);
  store.set('owned',own);
  var p=store.get('purch',[]);
  p.unshift({t:c.title+' \u2014 Enrollment',d:fmtDate(ts),a:'$'+c.price.toFixed(2),ref:rf,ts:ts});
  store.set('purch',p);
  renderHist();refreshLists();paintProfile();
}"""

edits.append((OLD_ENROLL, NEW_ENROLL))

# E8 — global delegation: sheet + locked/preview rows + data-course
edits.append((
"""document.addEventListener('click',function(e){
  var el;
  if((el=e.target.closest('[data-back]'))){e.preventDefault();goBack();return}
  if((el=e.target.closest('.enroll'))){e.preventDefault();handleEnroll(el.dataset.course);return}""",
"""document.addEventListener('click',function(e){
  var el;
  if((el=e.target.closest('[data-back]'))){e.preventDefault();goBack();return}
  if((el=e.target.closest('[data-shx]'))){closeCheckout();return}
  if(e.target.id==='sheetOv'){closeCheckout();return}
  if((el=e.target.closest('[data-pm]'))){var v=el.dataset.pm;CO.sel=v==='new'?'new':+v;CO.err='';renderSheet();return}
  if((el=e.target.closest('[data-locked]'))){
    toastFx('\u201c'+el.dataset.locked+'\u201d unlocks after purchase " + LOCKE + "');
    var bb=$('#buyCta');
    if(bb){bb.scrollIntoView({behavior:'smooth',block:'center'});bb.classList.remove('pulse');void bb.offsetWidth;bb.classList.add('pulse')}
    return}
  if((el=e.target.closest('[data-preview]'))){toastFx('Free preview \u2014 \u201c'+el.dataset.preview+'\u201d " + CLAP + "');return}
  if((el=e.target.closest('[data-course]'))){e.preventDefault();handleEnroll(el.dataset.course);return}"""
))

# E9 — INIT: seed pre-owned entitlements (matches seeded billing history), purge legacy key
edits.append((
"""/* ============ INIT ============ */
renderServices();renderFeat();""",
"""/* ============ INIT ============ */
if(store.get('owned',null)===null){
  var seedOwn={};
  seedOwn['gd-master']=mkOwn('gd-master',49,Date.parse('2026-10-24T09:12:00'),'ICQ-8F3K2A');
  seedOwn['media-pro']=mkOwn('media-pro',39,Date.parse('2026-10-09T14:40:00'),'ICQ-5D9Q1X');
  store.set('owned',seedOwn);
}
try{localStorage.removeItem('iq_enrolls')}catch(e){}
renderServices();renderFeat();"""
))

# E10 — ESC closes checkout
edits.append((
"""window.addEventListener('hashchange',router);
router();""",
"""window.addEventListener('hashchange',router);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&CO.open)closeCheckout()});
router();"""
))

# E11 — checkout sheet markup
edits.append((
"""<div id="toast" role="status" aria-live="polite"></div>""",
"""<!-- ================= CHECKOUT SHEET ================= -->
<div class="sheet-ov" id="sheetOv">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Secure checkout">
    <div class="sh-handle"></div>
    <div id="sheetBody"></div>
  </div>
</div>

<div id="toast" role="status" aria-live="polite"></div>"""
))

# E12 — FAQ: buy flow + one-time payment
edits.append((
"""          <summary><svg class="ic"><use href="#i-help"/></svg>How do I enroll in a course?<svg class="ic chev"><use href="#i-chev-r"/></svg></summary>
          <p>Open any course from the home feed or the All Courses page and tap \u201cEnroll Now\u201d. The course is added to your profile instantly and you can start learning right away \u2014 no payment needed for preview lessons.</p>
        </details>""",
"""          <summary><svg class="ic"><use href="#i-help"/></svg>How do I buy a course?<svg class="ic chev"><use href="#i-chev-r"/></svg></summary>
          <p>Open any course and tap \u201cBuy Now\u201d. Checkout accepts any saved card or a new one, verifies with a 3-D Secure code, and unlocks everything instantly \u2014 pay once, learn forever. The first two lessons of every course stay free to preview, no purchase needed.</p>
        </details>
        <details>
          <summary><svg class="ic"><use href="#i-help"/></svg>Are courses one-time payments?<svg class="ic chev"><use href="#i-chev-r"/></svg></summary>
          <p>Yes \u2014 every course is a single one-time purchase with lifetime access, future updates and the completion certificate included. No subscriptions, no hidden fees. Each purchase lands in Profile " + ARR + " Payments " + ARR + " Billing history with a verifiable transaction reference.</p>
        </details>"""
))

# E13 — Payments page: tokenization note
edits.append((
"""      <div class="cards" id="cardsList"></div>
      <form class="form sec" id="payForm\"""",
"""      <div class="cards" id="cardsList"></div>
      <p class="tok-note"><svg class="ic"><use href="#i-lock"/></svg><span>Cards are tokenized \u2014 only the brand and last 4 digits are ever stored on this device. Full card numbers and CVC are never written to storage.</span></p>
      <form class="form sec" id="payForm\""""
))

# E14 — version bump
edits.append((
  "<p class=\"ver\">iconiq " + BUL + " v6.1 " + BUL + " CREATIVE STUDIO</p>",
  "<p class=\"ver\">iconiq " + BUL + " v6.2 " + BUL + " CREATIVE STUDIO</p>"
))

# --- repair literal tokens that ended up inside triple-quoted templates ---
def fix(t):
    for tok, val in [('" + BUL*4 + "', BUL*4), ('" + BUL + "', BUL), ('" + EMD + "', EMD),
                     ('" + MDOT + "', MDOT), ('" + CLAP + "', CLAP), ('" + GRAD + "', GRAD),
                     ('" + GRAD2 + "', GRAD2), ('" + LOCKE + "', LOCKE), ('" + ARR + "', ARR)]:
        t = t.replace(tok, val)
    return t
edits = [(fix(o), fix(n)) for o, n in edits]

# --- validate all old strings exist exactly once, then apply atomically ---
fails = []
for i, (old, new) in enumerate(edits):
    n = s.count(old)
    if n != 1:
        fails.append((i, n))
if fails:
    for i, n in fails:
        print('EDIT %d count=%d' % (i, n))
        print(repr(edits[i][0][:120]))
    sys.exit('ABORT: %d edit(s) with bad anchors' % len(fails))

for old, new in edits:
    s = s.replace(old, new, 1)

io.open(P, 'w', encoding='utf-8').write(s)
print('APPLIED %d edits. size %d -> %d' % (len(edits), len(orig), len(s)))
