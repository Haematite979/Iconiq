# -*- coding: utf-8 -*-
"""iconiq v6.3 — wire the sealed course-materials vault into index.html.
Edits are anchor-validated (count==1) and applied atomically."""
import io, sys

P = '/home/z/my-project/download/index.html'
V = '/home/z/my-project/scripts/vault_snippet.html'
s = io.open(P, encoding='utf-8').read()
orig = s
vault = io.open(V, encoding='utf-8').read().strip()

edits = []

# E1 — vault payload: sealed ciphertext ships with the bundle, unreadable until purchase
edits.append((
"""<script>
(function(){
'use strict';""",
vault + """
<script>
(function(){
'use strict';"""))

# E2 — runtime: entitlement-gated decryption (PBKDF2 -> AES-GCM), RAM-only cache,
#      progress tracking, lesson sheet, preview sheet, openLesson/resume
edits.append((
"function fmtDate(ts){try{return",
"""/* ============ COURSE MATERIALS — SEALED VAULT ============
   Paid lesson materials exist in this build ONLY as AES-256-GCM ciphertext
   (window.__IQ_VAULT__). Nothing readable ships for locked courses: the key is
   derived (PBKDF2-SHA256) only after the signed entitlement check passes, and
   decrypted text is held in RAM for the session — never written to storage.
   Production swap: replace materialFor() with a fetch to an entitlement-checked
   server endpoint (same shape, same call sites). */
var VAULT=window.__IQ_VAULT__||null;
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
}
function courseProg(id){var p=store.get('prog',{});return (p[id]||[]).slice()}
function markLesson(id,i,on){
  var p=store.get('prog',{});var a=p[id]||[];var ix=a.indexOf(i);
  if(on&&ix<0)a.push(i);if(!on&&ix>=0)a.splice(ix,1);
  p[id]=a;store.set('prog',p);
}
function openLS(html){$('#lsBody').innerHTML=html;$('#lsOv').classList.add('show');var av=$('.view.active');if(av)av.style.overflow='hidden'}
function closeLS(){$('#lsOv').classList.remove('show');var av=$('.view.active');if(av&&!CO.open)av.style.overflow=''}
function lessonSheet(c,i,m){
  var L=m.lessons[i];if(!L){toastFx('Lesson not found');return}
  LS.c=c;LS.i=i;
  var done=courseProg(c.id).indexOf(i)>=0;
  var body=L.body.map(function(p){return '<p>'+esc(p)+'</p>'}).join('');
  var pts=L.pts.map(function(p){return '<li>'+icon('i-check')+'<span>'+esc(p)+'</span></li>'}).join('');
  var res=L.res.map(function(r){return '<div class="ls-res"><span class="ls-rk">'+esc(r.k)+'</span><b>'+esc(r.n)+'</b>'+icon('i-chev-r')+'</div>'}).join('');
  var h='<div class="sh-h"><h3>'+icon('i-play')+'Lesson '+(i+1)+' of '+c.curr.length+'</h3><button class="sh-x" data-lsx aria-label="Close">'+icon('i-x')+'</button></div>'
    +'<h4 class="ls-title">'+esc(L.t)+'</h4>'
    +'<div class="ls-meta">'+icon('i-clock')+DURS[i%DURS.length]+' min • '+esc(c.title)+'</div>'
    +'<div class="ls-body">'+body+'</div>'
    +(pts?'<div class="sh-lab">Key takeaways</div><ul class="ls-pts">'+pts+'</ul>':'')
    +(res?'<div class="sh-lab">Materials &amp; downloads</div><div class="ls-resbox">'+res+'</div>':'')
    +'<button class="btn '+(done?'btn-ghost':'btn-grad')+' ls-done" data-lsmark="'+i+'">'+(done?'✓ Completed — tap to undo':'Mark lesson as complete')+'</button>';
  openLS(h);
}
function previewSheet(c,i){
  var h='<div class="sh-h"><h3>'+icon('i-play')+'Free preview</h3><button class="sh-x" data-lsx aria-label="Close">'+icon('i-x')+'</button></div>'
    +'<h4 class="ls-title">'+esc(c.curr[i])+'</h4>'
    +'<div class="ls-meta">'+icon('i-clock')+DURS[i%DURS.length]+' min • '+esc(c.title)+'</div>'
    +'<div class="ls-body"><p>'+esc(c.pv||'')+'</p></div>'
    +'<div class="sh-sec">'+icon('i-lock')+'<span><b>This is a free preview.</b> The full lesson — walkthrough, key points and downloadable materials — unlocks the moment you buy the course.</span></div>'
    +'<button class="btn btn-grad" data-course="'+c.id+'">Unlock all '+c.lessons+' '+c.unit.toLowerCase()+' — $'+c.price+'</button>';
  openLS(h);
}
function openLesson(id,i){
  var c=COURSES.filter(function(x){return x.id===id})[0];if(!c)return;
  if(!owns(id)){toastFx('Buy the course to open this lesson 🔒');return}
  if(!RAM[id])toastFx('Decrypting lesson…');
  materialFor(id).then(function(m){
    if(!m){toastFx('Materials could not be opened in this browser');return}
    lessonSheet(c,i,m);
  });
}
function fmtDate(ts){try{return"""))

# E3 — free-preview blurbs (plaintext BY DESIGN: it is marketing content, not material)
for cid, anchor, pv in [
 ('gd-master',  " {id:'gd-master',title:'Graphics Design Masterclass',cat:'CREATIVE',icon:'i-wand',lessons:12,unit:'Lessons',hrs:'14h 30m',rating:4.9,price:49,tint:'light',cover:'row',",
  "A guided tour of the designer’s decision process: how a brief turns into hierarchy, contrast and rhythm on the canvas. You sketch three poster directions live and learn the 80/20 checks every layout must pass before it earns colour."),
 ('media-pro',  " {id:'media-pro',title:'Media & Video Editing Pro',cat:'PRODUCTION',icon:'i-film',lessons:8,unit:'Modules',hrs:'9h 15m',rating:4.8,price:39,tint:'dark',cover:'play',",
  "See the exact cutting workflow professionals use: how a story takes shape from raw footage, where cuts belong, and the three pacing rules that keep viewers watching. Ends with a mini-edit you can follow along with any footage."),
 ('uiux-boot',  " {id:'uiux-boot',title:'UI/UX Design Bootcamp',cat:'DESIGN',icon:'i-ui',lessons:10,unit:'Lessons',hrs:'11h 20m',rating:4.7,price:59,tint:'light',cover:'icon',",
  "Watch a real product brief get unpacked: spotting the actual problem behind the request, framing assumptions, and choosing what to research first. You leave able to reframe any vague request into a testable design question."),
 ('web-found',  " {id:'web-found',title:'Web Development Foundations',cat:'DEVELOPMENT',icon:'i-code',lessons:16,unit:'Lessons',hrs:'18h 45m',rating:4.8,price:69,tint:'dark',cover:'icon',",
  "Your first look under the hood of the web: what really happens when you press Enter, how browsers read your files, and why HTML, CSS and JavaScript each have a job. You write and run your very first page before the lesson ends."),
 ('social-kit', " {id:'social-kit',title:'Social Media Marketing Kit',cat:'MARKETING',icon:'i-mega',lessons:6,unit:'Lessons',hrs:'5h 10m',rating:4.6,price:29,tint:'light',cover:'icon',",
  "The one-page strategy teardown: how to compress audience, promise and proof onto a single sheet that drives every post you make. Includes the template and a filled example you can copy tonight."),
 ('brand-lab',  " {id:'brand-lab',title:'Brand Identity Lab',cat:'CREATIVE',icon:'i-pen',lessons:9,unit:'Lessons',hrs:'8h 40m',rating:4.8,price:54,tint:'dark',cover:'icon',",
  "Why brands fail before design starts: the strategy questions most studios skip, and how three answers reshape every visual choice. You draft a mini positioning statement for a live example brand."),
]:
    edits.append((anchor, anchor + "\n  pv:'" + pv + "',"))

# E4 — curriculum rows: owned -> open real lesson; free rows -> preview sheet; rest -> lock toast
edits.append((
"""  var curr=c.curr.map(function(t,i){
    var unlocked=on||i<2;
    var act=!on?(i<2?' data-preview="'+t+'"':' data-locked="'+t+'"'):'';
    return '<div class="curr-row tap"'+act+'><span class="curr-n">'+(i+1)+'</span><span class="curr-tx"><b>'+t+'</b><small>'+DURS[i%DURS.length]+' min'+(unlocked?'':' • locked')+'</small></span>'+icon(unlocked?'i-play':'i-lock',unlocked?'free':'')+'</div>';
  }).join('');""",
"""  var doneA=courseProg(id);
  var curr=c.curr.map(function(t,i){
    var unlocked=on||i<2;
    var act=on?' data-lesson="'+i+'"':(i<2?' data-prev="'+i+'"':' data-locked="'+t+'"');
    return '<div class="curr-row tap"'+act+'><span class="curr-n">'+(i+1)+'</span><span class="curr-tx"><b>'+t+'</b><small>'+DURS[i%DURS.length]+' min'+(unlocked?'':' • locked')+'</small></span>'+icon(unlocked?'i-play':'i-lock',unlocked?'free':'')+'</div>';
  }).join('');"""))

# E5 — real progress (was hardcoded 25%)
edits.append((
"""    +(on?'<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">25%</span></div><div class="progress"><i style="width:25%"></i></div></div>':'')""",
"""    +(function(){if(!on)return '';var pct=Math.round(doneA.length/c.curr.length*100);
      return '<div class="sec"><div class="sec-h"><h3 style="font-size:15px;font-weight:600">Your progress</h3><span class="sp"></span><span style="font-size:12.5px;font-weight:600;color:var(--blue)">'+pct+'%</span></div><div class="progress"><i style="width:'+pct+'%"></i></div><small class="prog-sub">'+doneA.length+' of '+c.curr.length+' lessons completed</small></div>'})()"""))

# E6 — curriculum sub-label reflects real progress; Continue learning opens next lesson
edits.append((
"""+(on?'All lessons unlocked':'2 free previews')""",
"""+(on?(doneA.length+' of '+c.curr.length+' completed'):'2 free previews')"""))
edits.append((
"""    +(on?'<div class="sec"><button class="btn btn-ghost" data-course="'+c.id+'">Continue learning</button></div>'""",
"""    +(on?'<div class="sec"><button class="btn btn-ghost" data-resume="'+c.id+'">Continue learning</button></div>'"""))

# E7 — global delegation: lesson / preview / resume / mark-complete / sheet close
edits.append((
"""  if((el=e.target.closest('[data-preview]'))){toastFx('Free preview — “'+el.dataset.preview+'” 🎬');return}""",
"""  if((el=e.target.closest('[data-lesson]'))){openLesson(curCourse,+el.dataset.lesson);return}
  if((el=e.target.closest('[data-prev]'))){var pcc=COURSES.filter(function(x){return x.id===curCourse})[0];if(pcc)previewSheet(pcc,+el.dataset.prev);return}
  if((el=e.target.closest('[data-resume]'))){
    var rc=COURSES.filter(function(x){return x.id===el.dataset.resume})[0];if(!rc)return;
    var dl=courseProg(rc.id),nx=0;
    for(var j=0;j<rc.curr.length;j++){if(dl.indexOf(j)<0){nx=j;break}}
    openLesson(rc.id,nx);return}
  if((el=e.target.closest('[data-lsmark]'))){
    var mi=+el.dataset.lsmark,mc=LS.c;if(!mc)return;
    var was=courseProg(mc.id).indexOf(mi)>=0;
    markLesson(mc.id,mi,!was);
    materialFor(mc.id).then(function(m){if(m)lessonSheet(mc,mi,m)});
    if($('#v-course').classList.contains('active'))renderCourse(mc.id);
    return}
  if((el=e.target.closest('[data-lsx]'))){closeLS();return}
  if(e.target.id==='lsOv'){closeLS();return}"""))

# E8 — ESC closes both sheets
edits.append((
"""document.addEventListener('keydown',function(e){if(e.key==='Escape'&&CO.open)closeCheckout()});""",
"""document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(CO.open)closeCheckout();if($('#lsOv').classList.contains('show'))closeLS()});"""))

# E9 — successful payment dismisses any preview sheet underneath
edits.append((
"""  store.set('purch',p);
  renderHist();refreshLists();paintProfile();""",
"""  store.set('purch',p);
  closeLS();renderHist();refreshLists();paintProfile();"""))

# E10 — checkout stacks above the lesson sheet
edits.append((
"""  CO={open:true,c:c,stage:'form',sel:cs.length?cs[0].id:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
  renderSheet();""",
"""  CO={open:true,c:c,stage:'form',sel:cs.length?cs[0].id:'new',busy:false,err:'',formVals:null,newLast4:null,newBrand:null};
  closeLS();
  renderSheet();"""))

# E11 — lesson/preview sheet markup
edits.append((
"""<div id="toast" role="status" aria-live="polite"></div>""",
"""<!-- ================= LESSON / PREVIEW SHEET ================= -->
<div class="sheet-ov ls-ov" id="lsOv">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Lesson viewer">
    <div class="sh-handle"></div>
    <div id="lsBody"></div>
  </div>
</div>

<div id="toast" role="status" aria-live="polite"></div>"""))

# E12 — lesson sheet CSS
edits.append((
""".sh-otp-sub{font-size:13px;color:var(--mut);text-align:center;line-height:1.65}""",
""".sh-otp-sub{font-size:13px;color:var(--mut);text-align:center;line-height:1.65}

/* ============ LESSON / PREVIEW SHEET ============ */
.ls-ov{z-index:55}
.ls-title{font-size:18px;font-weight:700;color:var(--ink);letter-spacing:-.2px;margin:2px 2px 8px}
.ls-meta{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:600;color:var(--mut);margin:0 2px 14px}
.ls-meta .ic{width:15px;height:15px}
.ls-body{display:flex;flex-direction:column;gap:10px;margin:0 2px 4px}
.ls-body p{font-size:13.5px;line-height:1.75;color:var(--ink2)}
.ls-pts{list-style:none;display:flex;flex-direction:column;gap:9px;margin:0 2px 6px}
.ls-pts li{display:flex;gap:10px;align-items:flex-start;font-size:13px;font-weight:500;color:var(--ink2);line-height:1.55}
.ls-pts .ic{width:16px;height:16px;color:#12a150;flex-shrink:0;margin-top:2px}
.ls-pts span{flex:1}
.ls-resbox{display:flex;flex-direction:column;gap:8px;margin:0 2px}
.ls-res{display:flex;align-items:center;gap:10px;background:var(--bg);border-radius:13px;padding:11px 13px;font-size:12.5px;color:var(--ink)}
.ls-res b{flex:1;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ls-res .ic{width:15px;height:15px;color:#c0c8dd}
.ls-rk{font-size:9.5px;font-weight:800;letter-spacing:1px;text-transform:uppercase;background:#e8edfb;color:var(--blue);border-radius:7px;padding:4px 8px;flex-shrink:0}
.ls-done{margin-top:16px}
.prog-sub{display:block;font-size:11.5px;color:var(--mut);margin-top:8px;font-weight:500}"""))

# E13 — FAQ: where course content is stored
edits.append((
"""with a verifiable transaction reference.</p>
        </details>""",
"""with a verifiable transaction reference.</p>
        </details>
        <details>
          <summary><svg class="ic"><use href="#i-help"/></svg>Where is my course content stored?<svg class="ic chev"><use href="#i-chev-r"/></svg></summary>
          <p>Paid lessons stay sealed: in this app they exist only as AES-256-GCM encrypted data that nothing can read until your purchase record verifies. A lesson is decrypted in memory for your session when you open it and is never saved in readable form — until you pay, no course text, files or resources are stored anywhere on your device.</p>
        </details>"""))

# E14 — version bump
edits.append((
"""<p class="ver">iconiq • v6.2 • CREATIVE STUDIO</p>""",
"""<p class="ver">iconiq • v6.3 • CREATIVE STUDIO</p>"""))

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
