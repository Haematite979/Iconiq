# -*- coding: utf-8 -*-
"""iconiq v6.5 — course completion certificates (client).
Edits are anchor-validated (count==1) and applied atomically."""
import io, sys
sys.path.insert(0, '/home/z/my-project/scripts')
from certs_client_block1 import CSS, STATE, SHEET

P = '/home/z/my-project/download/index.html'
s = io.open(P, encoding='utf-8').read()
orig = s
edits = []

# E1 — certificate CSS
edits.append((
""".curr-row.tap{cursor:pointer}
.curr-row.tap:active{transform:scale(.985)}""",
""".curr-row.tap{cursor:pointer}
.curr-row.tap:active{transform:scale(.985)}
""" + CSS.strip()))

# E2 — version bump
edits.append((
"""<p class="ver">iconiq • v6.4 • CREATIVE STUDIO</p>""",
"""<p class="ver">iconiq • v6.5 • CREATIVE STUDIO</p>"""))

# E3 — profile menu row: My Certificates
edits.append((
"""        <button class="m-row" data-go="#/payments">
          <span class="m-ic" style="background:linear-gradient(140deg,#8a3ff2,#6d2fe0)"><svg class="ic"><use href="#i-card"/></svg></span>
          <span class="m-tx"><b>Payment Methods</b><small>Cards &amp; billing</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>""",
"""        <button class="m-row" data-go="#/payments">
          <span class="m-ic" style="background:linear-gradient(140deg,#8a3ff2,#6d2fe0)"><svg class="ic"><use href="#i-card"/></svg></span>
          <span class="m-tx"><b>Payment Methods</b><small>Cards &amp; billing</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>
        <button class="m-row" data-go="#/certificates">
          <span class="m-ic" style="background:linear-gradient(140deg,#f6d87c,#e3b34c)"><svg class="ic"><use href="#i-star"/></svg></span>
          <span class="m-tx"><b>My Certificates</b><small id="certCount">Complete a course to earn one</small></span>
          <svg class="ic"><use href="#i-chev-r"/></svg>
        </button>"""))

# E4 — Certificates + Verify views before </main>
edits.append((
"""      <div class="hist" id="histList"></div>
    </div>
  </div>
</section>

</main>""",
"""      <div class="hist" id="histList"></div>
    </div>
  </div>
</section>

<!-- ================= CERTIFICATES ================= -->
<section class="view" id="v-certificates">
  <header class="p-head">
    <div class="wrap">
      <div class="p-row">
        <button class="back" data-back aria-label="Back"><svg class="ic"><use href="#i-chev-l"/></svg></button>
        <div class="p-title"><h1>Certificates</h1><p id="certsSub">Finish a course to earn one</p></div>
      </div>
    </div>
  </header>
  <div class="wrap" style="padding-bottom:28px">
    <div class="sec"><div id="certList" style="display:grid;gap:10px"></div></div>
    <div style="height:28px"></div>
  </div>
</section>

<!-- ================= VERIFY ================= -->
<section class="view" id="v-verify">
  <header class="p-head">
    <div class="wrap">
      <div class="p-row">
        <button class="back" data-back aria-label="Back"><svg class="ic"><use href="#i-chev-l"/></svg></button>
        <div class="p-title"><h1>Verify certificate</h1><p>Public authenticity check</p></div>
      </div>
    </div>
  </header>
  <div class="wrap" style="padding-bottom:28px"><div class="sec" id="verifyBody"></div></div>
</section>

</main>"""))

# E5 — SRV gains certs
edits.append((
"""var SRV={ok:false,mode:'demo',user:null,owned:{},hist:[]};""",
"""var SRV={ok:false,mode:'demo',user:null,owned:{},hist:[],certs:[]};"""))

# E6 — state + progress/cert sync helpers after LS
edits.append((
"""var RAM={};
var LS={c:null,i:0};""",
"""var RAM={};
var LS={c:null,i:0};
""" + STATE.strip()))

# E7 — refreshServer also reloads certificates
edits.append((
"""    renderHist();paintProfile();refreshLists();
  }).catch(function(){})""",
"""    renderHist();paintProfile();refreshLists();loadCerts();
  }).catch(function(){})"""))

# E8 — signOut clears certificate state
edits.append((
"""    SRV.user=null;SRV.owned={};SRV.hist=[];
    RAM={};""",
"""    SRV.user=null;SRV.owned={};SRV.hist=[];SRV.certs=[];
    RAM={};CERT.cache={};
    paintCertCount();"""))

# E9 — unread() counts live feed entries too
edits.append((
"""function unread(){var s=seenList();return UPDATES.filter(function(u){return s.indexOf(u.id)<0}).length}""",
"""function unread(){var s=seenList();return DYN.concat(UPDATES).filter(function(u){return s.indexOf(u.id)<0}).length}"""))

# E10 — Updates feed shows live entries first
edits.append((
"""$('#updList').innerHTML=UPDATES.map(function(u){""",
"""$('#updList').innerHTML=DYN.concat(UPDATES).map(function(u){"""))

# E11 — mark-all-read covers live entries
edits.append((
"""  store.set('seen',UPDATES.map(function(u){return u.id}));""",
"""  store.set('seen',DYN.concat(UPDATES).map(function(u){return u.id}));"""))

# E12 — curriculum rows show a green tick on completed lessons
edits.append((
"""  var curr=c.curr.map(function(t,i){
    var unlocked=on||i<2;
    var act=on?' data-lesson="'+i+'"':(i<2?' data-prev="'+i+'"':' data-locked="'+t+'"');
    return '<div class="curr-row tap"'+act+'><span class="curr-n">'+(i+1)+'</span><span class="curr-tx"><b>'+t+'</b><small>'+DURS[i%DURS.length]+' min'+(unlocked?'':' • locked')+'</small></span>'+icon(unlocked?'i-play':'i-lock',unlocked?'free':'')+'</div>';
  }).join('');""",
"""  var curr=c.curr.map(function(t,i){
    var unlocked=on||i<2;
    var act=on?' data-lesson="'+i+'"':(i<2?' data-prev="'+i+'"':' data-locked="'+t+'"');
    var done=on&&doneA.indexOf(i)>=0;
    return '<div class="curr-row tap"'+act+'><span class="curr-n'+(done?' done':'')+'">'+(done?'✓':(i+1))+'</span><span class="curr-tx"><b>'+t+'</b><small>'+DURS[i%DURS.length]+' min'+(done?' • completed':(unlocked?'':' • locked'))+'</small></span>'+icon(done?'i-check':(unlocked?'i-play':'i-lock'),done?'done-ic':(unlocked?'free':''))+'</div>';
  }).join('');"""))

# E13 — certificate CTA on the course page once every lesson is done
edits.append((
"""      return '<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">'+pct+'%</span></div><div class="progress"><i style="width:'+pct+'%"></i></div><small class="prog-sub">'+doneA.length+' of '+c.curr.length+' lessons completed</small></div>'})()""",
"""      return '<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">'+pct+'%</span></div><div class="progress"><i style="width:'+pct+'%"></i></div><small class="prog-sub">'+doneA.length+' of '+c.curr.length+' lessons completed</small></div>'})()
    +(function(){if(!on||doneA.length<c.curr.length)return '';var cert=CERT.cache[id];
      if(!SRV.ok)return '<div class="sec"><div class="cert-cta"><h4>'+icon('i-star')+'Course completed! 🎓</h4><p>Start the iconiq server (node server.js) and sign in — your verifiable certificate is issued there.</p></div></div>';
      if(!SRV.user)return '<div class="sec"><div class="cert-cta"><h4>'+icon('i-star')+'Course completed! 🎓</h4><p>Sign in to claim your certificate on your account — it is signed by the iconiq server and verifiable by anyone.</p><button class="btn" data-auth>Sign in to claim</button></div></div>';
      if(!cert)return '<div class="sec"><div class="cert-cta"><h4>'+icon('i-star')+'Course completed! 🎓</h4><p>All '+c.curr.length+' '+c.unit.toLowerCase()+' done. Claim your signed certificate — share it with clients and employers.</p><button class="btn" data-claimcert="'+c.id+'">Claim your certificate</button></div></div>';
      return '<div class="sec"><div class="cert-cta"><h4>'+icon('i-star')+'Certificate earned 🎓</h4><p>Signed by the iconiq server — download it as a PNG or share the verification link.</p><button class="btn" data-claimcert="'+c.id+'">View your certificate</button></div><div class="cert-chip" data-claimcert="'+c.id+'">'+icon('i-star')+'<span style="flex:1;min-width:0"><b>'+esc(cert.name)+' — course completed</b><small>Cert '+esc(cert.certId)+' • '+fmtDate(cert.ts)+'</small></span>'+icon('i-chev-r')+'</div></div>';
    })()"""))

# E14 — renderCourse keeps progress/cert in sync while the page is open
edits.append((
"""        :'<div class="sec"><button class="btn btn-grad" id="buyCta" data-course="'+c.id+'">Buy Now — $'+c.price+'</button><p class="buy-note">'+icon('i-lock')+'Secure checkout • Instant access • 7-day refund</p></div>')
   +'</div>';
}""",
"""        :'<div class="sec"><button class="btn btn-grad" id="buyCta" data-course="'+c.id+'">Buy Now — $'+c.price+'</button><p class="buy-note">'+icon('i-lock')+'Secure checkout • Instant access • 7-day refund</p></div>')
   +'</div>';
  if(on&&SRV.ok&&SRV.user)syncCourse(id);
}"""))

# E15 — certificate sheet + canvas export + list/verify renderers
edits.append((
"""/* ============ TOAST ============ */
var tTimer=null;""",
SHEET.strip() + """

/* ============ TOAST ============ */
var tTimer=null;"""))

# E16 — click delegation: claim / view certificate
edits.append((
"""  if((el=e.target.closest('[data-lsx]'))){closeLS();return}""",
"""  if((el=e.target.closest('[data-claimcert]'))){
    var ccx=COURSES.filter(function(x){return x.id===el.dataset.claimcert})[0];
    if(ccx)openCertSheet(ccx,CERT.cache[ccx.id]);
    return}
  if((el=e.target.closest('[data-viewcert]'))){
    var ctv=null;(SRV.certs||[]).forEach(function(x){if(x.certId===el.dataset.viewcert)ctv=x});
    if(ctv)openCertSheet(certCourseOf(ctv),ctv);
    return}
  if((el=e.target.closest('[data-lsx]'))){closeLS();return}"""))

# E16b — lesson complete button also mirrors progress to the server + fires unlock
edits.append((
"""  if((el=e.target.closest('[data-lsmark]'))){
    var mi=+el.dataset.lsmark,mc=LS.c;if(!mc)return;
    var was=courseProg(mc.id).indexOf(mi)>=0;
    markLesson(mc.id,mi,!was);
    materialFor(mc.id).then(function(m){if(m)lessonSheet(mc,mi,m)});
    if($('#v-course').classList.contains('active'))renderCourse(mc.id);
    return}""",
"""  if((el=e.target.closest('[data-lsmark]'))){
    var mi=+el.dataset.lsmark,mc=LS.c;if(!mc)return;
    var was=courseProg(mc.id).indexOf(mi)>=0;
    markLesson(mc.id,mi,!was);
    materialFor(mc.id).then(function(m){if(m)lessonSheet(mc,mi,m)});
    if($('#v-course').classList.contains('active'))renderCourse(mc.id);
    var justDone=!was;
    pushLesson(mc.id,mi,!was).then(function(d){
      if(!d)return;
      if($('#v-course').classList.contains('active')&&curCourse===mc.id)renderCourse(mc.id);
      if(justDone&&d.complete){
        if(d.cert){CERT.cache[mc.id]=d.cert;pushCertUpdate(mc,d.cert);toastFx('🎓 Certificate unlocked for “'+mc.title+'”!')}
        else toastFx('Course complete 🎓 Claim your certificate on the course page');
      }
    });
    return}"""))

# E17 — router map gains certificates/verify
edits.append((
"""var NAV_MAP={home:'home',search:'search',updates:'updates',profile:'profile',edit:'profile',help:'profile',pay:'profile',courses:null,course:null,service:null};""",
"""var NAV_MAP={home:'home',search:'search',updates:'updates',profile:'profile',edit:'profile',help:'profile',pay:'profile',certificates:null,verify:null,courses:null,course:null,service:null};"""))

# E18 — titles
edits.append((
"""var TITLES={home:'Creative Studio',search:'Search',courses:'All Courses',course:'Course',service:'Service',updates:'Updates',profile:'Profile',edit:'Edit Profile',help:'Help & Support',pay:'Payments'};""",
"""var TITLES={home:'Creative Studio',search:'Search',courses:'All Courses',course:'Course',service:'Service',updates:'Updates',profile:'Profile',edit:'Edit Profile',help:'Help & Support',pay:'Payments',certificates:'My Certificates',verify:'Verify Certificate'};"""))

# E19 — router renders the new pages
edits.append((
"""  if(page==='course')renderCourse(arg);
  if(page==='service')renderService(arg);""",
"""  if(page==='course')renderCourse(arg);
  if(page==='service')renderService(arg);
  if(page==='certificates')renderCerts();
  if(page==='verify')renderVerify(arg);"""))

# E20 — boot: sync progress after receipts merge
edits.append((
"""  .then(function(h){if(h&&h.ok){SRV.ok=true;SRV.mode=h.gateway||'demo';return refreshServer().then(mergeReceipts)}})""",
"""  .then(function(h){if(h&&h.ok){SRV.ok=true;SRV.mode=h.gateway||'demo';return refreshServer().then(mergeReceipts).then(syncAllProgress)}})"""))

# E21 — FAQ answer reflects the real flow
edits.append((
"""          <p>Yes — completing 100% of a course unlocks a shareable iconiq certificate, available in the Updates feed and on your profile.</p>""",
"""          <p>Yes — complete 100% of a course and a signed, shareable certificate unlocks on the course page and under Profile → My Certificates. Export it as a PNG or share its ID: anyone can confirm it on the in-app Verify page, which checks the iconiq server’s signature — no sign-in needed.</p>"""))

# ---- apply with count checks ----
applied = 0
for i, (old, new) in enumerate(edits, 1):
    n = s.count(old)
    if n != 1:
        print(f'FAIL edit {i}: anchor count={n} (expected 1)')
        print('--- anchor head ---')
        print(old[:160])
        sys.exit(1)
    s = s.replace(old, new, 1)
    applied += 1

if s == orig:
    print('FAIL: no changes applied')
    sys.exit(1)

io.open(P, 'w', encoding='utf-8').write(s)
print(f'PASS — {applied}/{len(edits)} edits applied to {P}')
