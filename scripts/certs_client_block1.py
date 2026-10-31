# -*- coding: utf-8 -*-
"""Shared JS/CSS blocks for iconiq v6.5 certificates (imported by apply_certs.py)."""

CSS = r"""
/* ============ CERTIFICATES ============ */
.cert-cta{background:linear-gradient(135deg,#1d2a63,#31318f 52%,#5a2ec9);border-radius:var(--r-lg);padding:18px;color:#fff;position:relative;overflow:hidden}
.cert-cta:after{content:'';position:absolute;right:-44px;top:-44px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.09)}
.cert-cta h4{font-size:16px;font-weight:700;display:flex;align-items:center;gap:9px;position:relative}
.cert-cta h4 .ic{width:19px;height:19px;color:#f6d87c;flex-shrink:0}
.cert-cta p{font-size:12.5px;opacity:.85;margin:7px 0 13px;font-weight:500;line-height:1.55;position:relative}
.cert-cta .btn{background:#fff;color:#31318f;position:relative}
.cert-chip{display:flex;align-items:center;gap:12px;background:#fff8ea;border:1.5px solid #f0dfae;border-radius:var(--r-md);padding:12px 14px;margin-top:12px;cursor:pointer}
.cert-chip .ic{color:#c9962b;width:19px;height:19px;flex-shrink:0}
.cert-chip .ic:last-child{color:#d9c077}
.cert-chip b{font-size:13.5px;color:#7a5b12;display:block}
.cert-chip small{font-size:11.5px;color:#a3843c;font-weight:600;display:block;margin-top:1px}
.curr-n.done{background:#12a150;color:#fff}
.curr-row .ic.done-ic{color:#12a150}
.cert-doc{background:linear-gradient(160deg,#fffdf6,#faf4e4);border:1px solid #e8d9ae;border-radius:18px;padding:26px 20px 20px;text-align:center;position:relative;box-shadow:0 18px 44px rgba(31,26,64,.16);overflow:hidden}
.cert-doc:before{content:'';position:absolute;inset:7px;border:1.5px solid #d9c077;border-radius:13px;pointer-events:none}
.cert-wm{font-weight:700;font-size:17px;color:#1d2a63;letter-spacing:-.3px}
.cert-wm i{color:#7b3ff2;font-style:normal}
.cert-studio{font-size:9px;letter-spacing:3.2px;color:#a3843c;font-weight:700;margin-top:2px}
.cert-kind{margin-top:18px;font-size:10.5px;letter-spacing:2.4px;color:#c9962b;font-weight:700;text-transform:uppercase}
.cert-name{font-family:Georgia,'Times New Roman',serif;font-size:clamp(23px,6.2vw,30px);color:#1d2a63;margin:10px 0 0;line-height:1.15;word-break:break-word}
.cert-rule{width:130px;height:2px;background:linear-gradient(90deg,transparent,#c9962b,transparent);margin:10px auto 0}
.cert-for{font-size:12px;color:#697396;margin-top:14px;font-weight:500}
.cert-course{font-size:15px;font-weight:700;color:#2a3560;margin-top:4px}
.cert-meta{font-size:11px;color:#a3843c;font-weight:600;margin-top:5px;letter-spacing:.3px}
.cert-body-row{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;margin-top:26px;text-align:center}
.cert-sig b,.cert-date b{display:block}
.cert-sig b{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:400;font-size:16px;color:#1d2a63}
.cert-sig,.cert-date{flex:1;border-top:1.5px solid #d9c077;padding-top:7px;max-width:120px}
.cert-sig small,.cert-date small{display:block;font-size:8.5px;letter-spacing:1.1px;color:#a3843c;font-weight:700;margin-top:4px;text-transform:uppercase}
.cert-date b{font-size:12.5px;color:#2a3560}
.cert-seal{width:76px;height:76px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#f6d87c,#e3b34c 58%,#c9962b);display:grid;place-items:center;color:#7a5b12;box-shadow:0 6px 14px rgba(160,120,30,.35);position:relative;flex-shrink:0;margin-bottom:6px}
.cert-seal:after{content:'';position:absolute;inset:5px;border-radius:50%;border:1.5px dashed rgba(122,91,18,.55)}
.cert-seal b{font-size:17px;letter-spacing:1px;font-family:Georgia,serif}
.cert-id{margin-top:16px;font-size:10px;color:#a3843c;font-weight:600;letter-spacing:.3px}
.cert-id b{letter-spacing:.6px}
.cert-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
.cert-row{display:flex;align-items:center;gap:13px;background:var(--card);border-radius:var(--r-md);padding:13px 15px;box-shadow:var(--shadow-1);cursor:pointer}
.cert-row .cr-ic{width:42px;height:42px;border-radius:12px;background:linear-gradient(140deg,#f6d87c,#e3b34c);display:grid;place-items:center;color:#7a5b12;flex-shrink:0}
.cert-row .cr-ic .ic{width:20px;height:20px}
.cert-row b{font-size:14px;color:var(--ink);display:block}
.cert-row small{font-size:11.5px;color:var(--mut);font-weight:600;display:block;margin-top:1px}
"""

# State + server sync, inserted right after `var LS={c:null,i:0};`
STATE = r"""
/* ============ CERTIFICATES — state & server sync ============
   Lesson progress is mirrored to the iconiq server per ACCOUNT, and the
   certificate itself is minted + HMAC-signed THERE once every lesson of the
   course is recorded. CERT.cache holds issued certs in RAM; DYN feeds the
   Updates tab with live "certificate unlocked" entries. */
var CERT={cache:{}};
var DYN=[];
function pushLesson(id,i,on){
  if(!SRV.ok||!SRV.user||!owns(id))return Promise.resolve(null);
  return srvFetch('/api/progress',{method:'POST',body:JSON.stringify({courseId:id,lessonId:i,on:!!on})})
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){
      if(!x.ok){if(x.d&&x.d.error)toastFx(x.d.error);return null}
      CERT.cache[id]=x.d.cert||null;
      return x.d;
    }).catch(function(){return null});
}
function syncCourse(id){
  if(!SRV.ok||!SRV.user||!owns(id))return Promise.resolve();
  return srvFetch('/api/progress/'+encodeURIComponent(id))
    .then(function(r){return r.ok?r.json():null})
    .then(function(d){
      if(!d)return null;
      var local=courseProg(id);
      var missing=local.filter(function(i){return d.done.indexOf(i)<0});
      var seq=missing.length
        ? missing.reduce(function(pr,i){return pr.then(function(){return pushLesson(id,i,true)})},Promise.resolve())
        : Promise.resolve();
      return seq.then(function(){
        if(!missing.length)return d;
        return srvFetch('/api/progress/'+encodeURIComponent(id)).then(function(r){return r.ok?r.json():null});
      });
    })
    .then(function(d){
      if(!d)return;
      CERT.cache[id]=d.cert||null;
      var local=courseProg(id),merged=local.slice(),changed=false;
      d.done.forEach(function(i){if(merged.indexOf(i)<0){merged.push(i);changed=true}});
      if(changed){merged.sort(function(a,b){return a-b});var p=store.get('prog',{});p[id]=merged;store.set('prog',p)}
      if(changed||d.cert){if($('#v-course').classList.contains('active')&&curCourse===id)renderCourse(id)}
      paintCertCount();
    }).catch(function(){});
}
function syncAllProgress(){
  if(!SRV.ok||!SRV.user)return Promise.resolve();
  var ids=Object.keys(ownedAll());
  return ids.reduce(function(pr,id){return pr.then(function(){return syncCourse(id)})},Promise.resolve());
}
function loadCerts(){
  if(!SRV.ok||!SRV.user){SRV.certs=[];paintCertCount();renderCerts();return Promise.resolve()}
  return srvFetch('/api/certificates').then(function(r){return r.ok?r.json():null}).then(function(d){
    SRV.certs=(d&&d.certs)||[];
    paintCertCount();renderCerts();
  }).catch(function(){});
}
function paintCertCount(){
  var el=$('#certCount');if(!el)return;
  var n=(SRV.certs||[]).length;
  el.textContent=n?(n+' earned • tap to view'):'Complete a course to earn one';
}
function pushCertUpdate(c,cert){
  var id='cert-'+cert.certId;
  for(var i=0;i<DYN.length;i++)if(DYN[i].id===id)return;
  DYN.unshift({id:id,t:'Certificate unlocked',p:'Congrats! Your certificate for “'+c.title+'” is signed and ready to share.',time:'Just now',icon:'i-star',v:'v-cyan'});
  var s=seenList();if(s.indexOf(id)>=0){s=s.filter(function(x){return x!==id});store.set('seen',s)}
  renderUpdates();paintBadges();
}
"""

# Sheet, canvas export, list view, verify view — inserted before the TOAST section
SHEET = r"""
/* ============ CERTIFICATE SHEET — claim, display, export, share ============ */
var CF={open:false,c:null,cert:null,stage:'claim',busy:false,err:'',name:''};
function certCourseOf(ct){
  return COURSES.filter(function(x){return x.id===ct.courseId})[0]
    ||{id:ct.courseId,title:String(ct.courseId).replace(/-/g,' ').replace(/\b\w/g,function(m){return m.toUpperCase()}),cat:'COURSE',icon:'i-star',lessons:ct.lessons,unit:'Lessons',hrs:'',price:0,tint:'light',cover:'icon',curr:[],rating:5};
}
function openCertSheet(c,cert){
  if(!SRV.ok){toastFx('Certificates are issued by the iconiq server — run “node server.js”');return}
  if(!SRV.user){openAuth('login');return}
  var have=cert||CERT.cache[c.id]||null;
  CF={open:true,c:c,cert:have,stage:have?'show':'claim',busy:false,err:'',name:((SRV.user&&SRV.user.name)||(user().name||''))};
  certSheetRender();
}
function certSheetRender(){
  openLS(CF.stage==='show'?certShowHTML(CF.c,CF.cert):certClaimHTML(CF.c));
  var go=$('#certGo');if(go)go.addEventListener('click',issueCert);
  var dl=$('#certDl');if(dl)dl.addEventListener('click',function(){downloadCert(CF.cert,CF.c)});
  var sh=$('#certShare');if(sh)sh.addEventListener('click',shareCert);
  var nm=$('#certName');if(nm&&CF.stage==='claim')try{nm.focus()}catch(e){}
}
function certClaimHTML(c){
  return '<div class="sh-h"><h3>'+icon('i-star')+'Claim your certificate</h3><button class="sh-x" data-lsx aria-label="Close">'+icon('i-x')+'</button></div>'
    +(CF.err?'<div class="sh-err">'+icon('i-info')+'<span>'+esc(CF.err)+'</span></div>':'')
    +'<p class="sh-otp-sub">You finished all '+c.curr.length+' '+c.unit.toLowerCase()+' of “'+esc(c.title)+'”. The certificate is signed by the iconiq server and verifiable by anyone — no account needed.</p>'
    +'<div class="f-field" style="margin-top:14px"><label for="certName">Name on the certificate</label><input id="certName" type="text" maxlength="64" placeholder="Your full name" value="'+esc(CF.name)+'"></div>'
    +'<p class="sh-hint">The name is frozen when the certificate is issued — double-check the spelling.</p>'
    +'<button class="btn btn-grad" id="certGo" style="margin-top:14px">'+icon('i-star')+'Issue my certificate</button>';
}
function certShowHTML(c,cert){
  return '<div class="sh-h"><h3>'+icon('i-star')+'Certificate of Completion</h3><button class="sh-x" data-lsx aria-label="Close">'+icon('i-x')+'</button></div>'
    +'<div class="cert-doc">'
      +'<div class="cert-wm">iconiq<i>.</i></div><div class="cert-studio">CREATIVE STUDIO</div>'
      +'<div class="cert-kind">Certificate of Completion</div>'
      +'<div class="cert-name">'+esc(cert.name)+'</div><div class="cert-rule"></div>'
      +'<div class="cert-for">has successfully completed all lessons of</div>'
      +'<div class="cert-course">'+esc(c.title)+'</div>'
      +'<div class="cert-meta">'+cert.lessons+' lessons'+(c.hrs?' • '+esc(c.hrs):'')+' • '+fmtDate(cert.ts)+'</div>'
      +'<div class="cert-body-row">'
        +'<div class="cert-sig"><b>M. Okafor</b><small>Head of Curriculum</small></div>'
        +'<div class="cert-seal"><b>IQ</b></div>'
        +'<div class="cert-date"><b>'+fmtDate(cert.ts)+'</b><small>Issued</small></div>'
      +'</div>'
      +'<div class="cert-id">Cert ID <b>'+esc(cert.certId)+'</b></div>'
    +'</div>'
    +'<div class="cert-actions">'
      +'<button class="btn btn-grad" id="certDl">'+icon('i-box')+'Download PNG</button>'
      +'<button class="btn btn-ghost" id="certShare">'+icon('i-share')+'Share link</button>'
    +'</div>'
    +'<p class="sh-hint" style="text-align:center">Anyone can verify this ID on the iconiq Verify page — no sign-in needed.</p>';
}
function issueCert(){
  if(CF.busy)return;
  var name=($('#certName')?$('#certName').value:'').trim().replace(/\s+/g,' ');
  if(!name){CF.err='Enter the name to print on the certificate.';CF.name='';certSheetRender();return}
  CF.name=name;CF.busy=true;CF.err='';
  var go=$('#certGo');if(go){go.setAttribute('disabled','');go.innerHTML='<span class="spin"></span>Signing…'}
  srvFetch('/api/certificate/'+encodeURIComponent(CF.c.id),{method:'POST',body:JSON.stringify({name:name})})
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){
      CF.busy=false;
      if(!x.ok){CF.err=(x.d&&x.d.error)||'Could not issue the certificate.';certSheetRender();return}
      CF.cert=x.d.cert;CERT.cache[CF.c.id]=x.d.cert;CF.stage='show';
      loadCerts();pushCertUpdate(CF.c,CF.cert);
      certSheetRender();
      toastFx('🎓 Certificate signed and issued!');
    })
    .catch(function(){CF.busy=false;CF.err='Network error — is the iconiq server running?';certSheetRender()});
}
function certVerifyURL(cert){return location.origin+'/#/verify/'+encodeURIComponent(cert.certId)}
function shareCert(){
  var c=CF.c,cert=CF.cert;if(!c||!cert)return;
  var text=cert.name+' completed “'+c.title+'” on iconiq — verify: ';
  var url=certVerifyURL(cert);
  if(navigator.share){navigator.share({title:'iconiq certificate',text:text,url:url}).catch(function(){})}
  else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text+url).then(function(){toastFx('Verification link copied ✓')},function(){toastFx(url)})}
  else toastFx(url);
}
function downloadCert(cert,c){
  if(!cert||!c)return;
  var draw=function(){
    try{
      var cv=drawCertCanvas(cert,c);
      cv.toBlob(function(blob){
        if(!blob){toastFx('Could not export the certificate');return}
        var a=document.createElement('a');
        a.href=URL.createObjectURL(blob);
        a.download='iconiq-certificate-'+c.id+'.png';
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(function(){URL.revokeObjectURL(a.href)},4000);
        toastFx('Certificate saved as PNG ✓');
      },'image/png');
    }catch(e){toastFx('Could not export the certificate')}
  };
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(draw);else draw();
}
function spaced(t){return String(t).split('').join(' ')}
function fitFont(g,text,size,min,maxW,mk){
  var s=size;g.font=mk(s);
  while(s>min&&g.measureText(text).width>maxW){s-=2;g.font=mk(s)}
  return s;
}
function drawCertCanvas(cert,c){
  var W=1600,H=1131,cv=document.createElement('canvas');
  cv.width=W;cv.height=H;
  var g=cv.getContext('2d');
  var P='Poppins, Arial, sans-serif',G='Georgia, "Times New Roman", serif';
  var bg=g.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#fffdf6');bg.addColorStop(1,'#f6eedb');
  g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(201,150,43,.06)';
  g.beginPath();g.arc(150,120,260,0,7);g.fill();
  g.beginPath();g.arc(W-140,H-110,300,0,7);g.fill();
  g.strokeStyle='#d9c077';g.lineWidth=6;g.strokeRect(34,34,W-68,H-68);
  g.strokeStyle='#ead9ab';g.lineWidth=2;g.strokeRect(52,52,W-104,H-104);
  function dia(x,y){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#c9962b';g.fillRect(-8,-8,16,16);g.restore()}
  dia(34,34);dia(W-34,34);dia(34,H-34);dia(W-34,H-34);
  g.textAlign='center';
  g.fillStyle='#1d2a63';g.font='700 62px '+P;g.fillText('iconiq.',W/2,172);
  g.fillStyle='#a3843c';g.font='700 21px '+P;g.fillText(spaced('CREATIVE STUDIO'),W/2,206);
  g.fillStyle='#c9962b';g.font='700 34px '+P;g.fillText(spaced('CERTIFICATE OF COMPLETION'),W/2,330);
  g.fillStyle='#697396';g.font='500 29px '+P;g.fillText('This certificate is proudly presented to',W/2,416);
  g.fillStyle='#1d2a63';
  fitFont(g,String(cert.name||''),100,44,W-360,function(s){return 'italic 400 '+s+'px '+G});
  g.fillText(String(cert.name||''),W/2,536);
  var lg=g.createLinearGradient(W/2-270,0,W/2+270,0);
  lg.addColorStop(0,'rgba(201,150,43,0)');lg.addColorStop(.5,'#c9962b');lg.addColorStop(1,'rgba(201,150,43,0)');
  g.fillStyle=lg;g.fillRect(W/2-270,566,540,4);
  g.fillStyle='#697396';g.font='500 29px '+P;g.fillText('for completing all lessons of',W/2,648);
  fitFont(g,c.title,52,30,W-320,function(s){return '700 '+s+'px '+P});
  g.fillStyle='#2a3560';g.fillText(c.title,W/2,716);
  g.fillStyle='#a3843c';g.font='600 27px '+P;
  g.fillText(cert.lessons+' lessons'+(c.hrs?'   •   '+c.hrs:'')+'   •   '+fmtDate(cert.ts),W/2,768);
  g.strokeStyle='#d9c077';g.lineWidth=3;
  g.beginPath();g.moveTo(240,952);g.lineTo(640,952);g.stroke();
  g.fillStyle='#1d2a63';g.font='italic 400 44px '+G;g.fillText('M. Okafor',440,938);
  g.fillStyle='#a3843c';g.font='700 21px '+P;
  g.fillText(spaced('HEAD OF CURRICULUM'),440,992);
  g.fillText(spaced('ICONIQ STUDIO'),440,1022);
  var cx=W-440,cy=880,r=104;
  g.fillStyle='#c9962b';
  g.beginPath();g.moveTo(cx-26,cy+r-14);g.lineTo(cx-52,cy+r+66);g.lineTo(cx-8,cy+r+34);g.closePath();g.fill();
  g.beginPath();g.moveTo(cx+26,cy+r-14);g.lineTo(cx+52,cy+r+66);g.lineTo(cx+8,cy+r+34);g.closePath();g.fill();
  var rg=g.createRadialGradient(cx-r*.35,cy-r*.4,r*.15,cx,cy,r);
  rg.addColorStop(0,'#f6d87c');rg.addColorStop(.6,'#e3b34c');rg.addColorStop(1,'#c9962b');
  g.fillStyle=rg;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();
  g.strokeStyle='rgba(122,91,18,.55)';g.lineWidth=3;g.setLineDash([8,8]);
  g.beginPath();g.arc(cx,cy,r*.76,0,7);g.stroke();g.setLineDash([]);
  g.fillStyle='#7a5b12';g.font='700 52px '+G;g.fillText('IQ',cx,cy-8);
  g.font='700 17px '+P;g.fillText(spaced('VERIFIED'),cx,cy+30);
  g.fillStyle='#a3843c';g.font='600 26px '+P;g.fillText('Issued '+fmtDate(cert.ts),cx,1032);
  g.fillStyle='#a3843c';g.font='600 23px '+P;
  g.fillText('Cert ID '+cert.certId+'   •   verify: '+certVerifyURL(cert),W/2,H-84);
  return cv;
}
function renderCerts(){
  var box=$('#certList');if(!box)return;
  var certs=SRV.certs||[];
  var sub=$('#certsSub');if(sub)sub.textContent=certs.length?(certs.length+' certificate'+(certs.length===1?'':'s')+' earned'):'Finish a course to earn one';
  if(!certs.length){
    box.innerHTML='<div class="empty"><span class="e-ic">'+icon('i-star')+'</span><b>No certificates yet</b><p>Complete every lesson of a course and a signed, shareable certificate unlocks right here — and on the course page.</p></div>';
    return;
  }
  box.innerHTML=certs.map(function(ct){
    var c=COURSES.filter(function(x){return x.id===ct.courseId})[0];
    return '<div class="cert-row" data-viewcert="'+esc(ct.certId)+'"><span class="cr-ic">'+icon('i-star')+'</span><span style="flex:1;min-width:0"><b>'+esc(c?c.title:ct.courseId)+'</b><small>'+esc(ct.name)+' • '+fmtDate(ct.ts)+' • '+esc(ct.certId)+'</small></span>'+icon('i-chev-r')+'</div>';
  }).join('');
}
function renderVerify(id){
  var b=$('#verifyBody');if(!b)return;
  if(!id){b.innerHTML='<div class="empty"><span class="e-ic">'+icon('i-info')+'</span><b>No certificate ID</b><p>Verify links look like #/verify/ICQ-CERT-XXXX-XXXX.</p></div>';return}
  b.innerHTML='<div class="empty"><span class="spin" style="border-color:#dfe5f3;border-top-color:var(--blue)"></span><b>Checking '+esc(id)+'…</b></div>';
  srvFetch('/api/certificates/verify/'+encodeURIComponent(id))
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){
      var d=x.d||{};
      if(x.ok&&d.valid){
        b.innerHTML='<div class="cert-doc" style="margin-top:4px">'
          +'<div class="cert-wm">iconiq<i>.</i></div><div class="cert-studio">CREATIVE STUDIO</div>'
          +'<div class="cert-kind">Authentic certificate</div>'
          +'<div class="cert-name">'+esc(d.name)+'</div><div class="cert-rule"></div>'
          +'<div class="cert-for">completed</div><div class="cert-course">'+esc(d.course)+'</div>'
          +'<div class="cert-meta">'+d.lessons+' lessons • issued '+fmtDate(d.issuedAt)+'</div>'
          +'<div class="cert-id" style="color:#12a150">✓ Signature valid — ID '+esc(d.certId)+'</div>'
        +'</div>'
        +'<p class="sh-hint" style="text-align:center;margin-top:12px">Checked against the iconiq server’s HMAC-SHA256 signature. This page needs no sign-in, so anyone can audit a certificate.</p>';
      }else{
        b.innerHTML='<div class="empty"><span class="e-ic">'+icon('i-info')+'</span><b>Certificate not recognized</b><p>'+esc(d.error||'No certificate with this ID on this server.')+'</p></div>';
      }
    })
    .catch(function(){
      b.innerHTML='<div class="empty"><span class="e-ic">'+icon('i-info')+'</span><b>Server unreachable</b><p>Verification runs on the iconiq server — start it with “node server.js” and reload.</p></div>';
    });
}
"""
