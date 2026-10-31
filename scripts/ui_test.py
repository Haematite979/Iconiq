# iconiq v6.5 — headless UI test for course completion certificates
import json, pathlib
from playwright.sync_api import sync_playwright

OUT = pathlib.Path('/tmp/render'); OUT.mkdir(exist_ok=True)
B = 'http://localhost:8787'
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    pg = browser.new_page(viewport={'width': 420, 'height': 860})
    pg.route('**fonts.googleapis.com**', lambda route: route.abort())
    pg.route('**fonts.gstatic.com**', lambda route: route.abort())
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))

    pg.goto(B, wait_until='domcontentloaded')
    pg.wait_for_timeout(900)
    assert pg.locator('.ver').inner_text().strip().startswith('iconiq • v6.5'), 'version marker'

    # --- buy + complete via in-page fetch (same origin, cookie automatic) ---
    res = pg.evaluate("""async () => {
      const j = (u,o) => fetch(u, Object.assign({credentials:'same-origin',
        headers:{'Content-Type':'application/json'}}, o)).then(r => r.json().then(d => ({ok:r.ok, d})));
      const reg = await j('/api/auth/register', {method:'POST', body: JSON.stringify(
        {name:'Alex Creative', email:'ui@test.io', pass:'password123'})});
      if (!reg.ok && !/exists/.test(reg.d.error||'')) return {fail:'register', reg};
      const log = reg.ok ? reg : await j('/api/auth/login', {method:'POST', body: JSON.stringify(
        {email:'ui@test.io', pass:'password123'})});
      if (!log.ok) return {fail:'login', log};
      const co = await j('/api/checkout', {method:'POST', body: JSON.stringify({courseId:'web-found'})});
      if (!co.ok) return {fail:'checkout', co};
      const cf = await j('/api/checkout/confirm', {method:'POST', body: JSON.stringify(
        {sid: co.d.sid, card:{name:'Alex Creative', num:'4242 4242 4242 4242', exp:'09/28', cvc:'123'}})});
      if (!cf.ok) return {fail:'confirm', cf};
      const ve = await j('/api/checkout/verify', {method:'POST', body: JSON.stringify(
        {sid: co.d.sid, code:'424242'})});
      if (!ve.ok) return {fail:'otp', ve};
      for (let i = 0; i < 9; i++) {
        const pr = await j('/api/progress', {method:'POST', body: JSON.stringify(
          {courseId:'web-found', lessonId:i})});
        if (!pr.ok) return {fail:'progress ' + i, pr};
      }
      const ce = await j('/api/certificate/web-found', {method:'POST', body: JSON.stringify({name:'Alex Creative'})});
      return {ok:true, cert: ce.d.cert};
    }""")
    assert res.get('ok'), f'bootstrap failed: {json.dumps(res)[:300]}'
    cert_id = res['cert']['certId']
    print('cert issued in UI test:', cert_id)

    # --- full reload so the client boots in signed-in state, then open the course ---
    pg.reload(wait_until='domcontentloaded')
    pg.wait_for_timeout(1000)
    pg.evaluate("location.hash='#/course/web-found'")
    pg.wait_for_timeout(900)
    body = pg.locator('#courseDetail').inner_text()
    assert 'Certificate earned' in body or 'Claim your certificate' in body, 'cert CTA missing on course page'
    assert '100%' in body, 'progress should be 100%'
    assert 'Cert ' + cert_id in body, 'cert chip missing'
    pg.screenshot(path=str(OUT / 'ui1_course.png'), full_page=False)

    # --- certificates view ---
    pg.evaluate("location.hash='#/certificates'")
    pg.wait_for_timeout(400)
    lst = pg.locator('#certList').inner_text()
    assert cert_id in lst, 'certificate missing in list view'
    pg.screenshot(path=str(OUT / 'ui2_list.png'))

    # --- open the certificate sheet (show stage) ---
    pg.locator('[data-viewcert]').first.click()
    pg.wait_for_selector('.cert-doc', timeout=4000)
    pg.wait_for_timeout(600)
    assert 'Alex Creative' in pg.locator('.cert-doc').inner_text()
    pg.screenshot(path=str(OUT / 'ui3_cert.png'))

    # --- download the PNG export ---
    with pg.expect_download(timeout=8000) as dl:
        pg.locator('#certDl').click()
    f = dl.value
    png = OUT / 'cert_export.png'
    f.save_as(str(png))
    sz = png.stat().st_size
    assert sz > 30_000, f'exported PNG too small: {sz}B'
    print('PNG export:', f.suggested_filename, sz, 'bytes')

    # --- public verify page ---
    pg.evaluate("location.hash='#/verify/' + '" + cert_id + "'")
    pg.wait_for_timeout(500)
    vb = pg.locator('#verifyBody').inner_text()
    assert 'Signature valid' in vb, 'verify page did not validate'
    pg.screenshot(path=str(OUT / 'ui4_verify.png'))

    # --- profile row count ---
    pg.evaluate("location.hash='#/profile'")
    pg.wait_for_timeout(400)
    cnt = pg.locator('#certCount').inner_text()
    assert '1 earned' in cnt, f'profile count wrong: {cnt}'

    # --- signed-out guard: course page shows sign-in CTA ---
    pg.evaluate("fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'})")
    pg.wait_for_timeout(300)
    pg.reload(wait_until='domcontentloaded')
    pg.wait_for_timeout(900)
    pg.evaluate("location.hash='#/course/web-found'")
    pg.wait_for_timeout(600)
    body = pg.locator('#courseDetail').inner_text()
    assert 'Buy Now' in body, 'signed-out course should be locked again'
    assert 'Certificate earned' not in body and 'Claim' not in body, 'cert CTA must be hidden when signed out'

    browser.close()

real_errors = [e for e in errors
               if 'net::ERR' not in e and 'favicon' not in e
               and '401 (Unauthorized)' not in e]  # expected: pre-sign-in / signed-out purchases probe
print('console/page errors:', real_errors if real_errors else 'NONE')
assert not real_errors, 'JS errors on page'
print('UI TEST PASS')
