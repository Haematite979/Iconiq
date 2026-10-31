# debug: inspect course page render state
from playwright.sync_api import sync_playwright

B = 'http://localhost:8787'
errs = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    pg = browser.new_page(viewport={'width': 420, 'height': 860})
    pg.route('**fonts.g*.com**', lambda route: route.abort())
    pg.on('console', lambda m: errs.append(('console', m.type, m.text)) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append(('pageerror', str(e))))

    pg.goto(B, wait_until='domcontentloaded')
    pg.wait_for_timeout(900)
    st = pg.evaluate("""async () => {
      const j = (u,o) => fetch(u, Object.assign({credentials:'same-origin',
        headers:{'Content-Type':'application/json'}}, o)).then(r => r.json().then(d => ({ok:r.ok, d})));
      let reg = await j('/api/auth/register', {method:'POST', body: JSON.stringify(
        {name:'Alex Creative', email:'ui@test.io', pass:'password123'})});
      if (!reg.ok) reg = await j('/api/auth/login', {method:'POST', body: JSON.stringify(
        {email:'ui@test.io', pass:'password123'})});
      const co = await j('/api/checkout', {method:'POST', body: JSON.stringify({courseId:'web-found'})});
      if (co.ok) {
        await j('/api/checkout/confirm', {method:'POST', body: JSON.stringify(
          {sid: co.d.sid, card:{name:'A C', num:'4242 4242 4242 4242', exp:'09/28', cvc:'123'}})});
        await j('/api/checkout/verify', {method:'POST', body: JSON.stringify({sid: co.d.sid, code:'424242'})});
      }
      for (let i = 0; i < 9; i++) await j('/api/progress', {method:'POST', body: JSON.stringify({courseId:'web-found', lessonId:i})});
      const ce = await j('/api/certificate/web-found', {method:'POST', body: JSON.stringify({name:'Alex Creative'})});
      return {user: reg.d.user, cert: ce.d && ce.d.cert};
    }""")
    print('bootstrap:', st['user'], (st['cert'] or {}).get('certId'))

    pg.goto(B + '/#/course/web-found', wait_until='domcontentloaded')
    pg.wait_for_timeout(1200)
    info = pg.evaluate("""() => ({
      srvOk: typeof SRV !== 'undefined' && SRV.ok,
      user: (typeof SRV !== 'undefined' && SRV.user) || null,
      ownedKeys: Object.keys((typeof SRV !== 'undefined' && SRV.owned) || {}),
      certCache: typeof CERT !== 'undefined' ? Object.keys(CERT.cache).map(k => k + '=' + (CERT.cache[k] ? CERT.cache[k].certId : 'null')) : 'no CERT',
      prog: JSON.parse(localStorage.getItem('iq_prog') || '{}'),
      detailLen: document.querySelector('#courseDetail').innerHTML.length,
      detailHead: document.querySelector('#courseDetail').innerText.slice(0, 220),
      activeView: (document.querySelector('.view.active') || {}).id
    })""")
    for k, v in info.items():
        print(k, '=', v)
    print('ERRORS:', errs[:8])
    browser.close()
