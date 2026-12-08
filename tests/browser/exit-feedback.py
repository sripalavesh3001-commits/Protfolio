"""
Phase 11 browser test: visitor tracking + exit-feedback popup + back-button behaviour, on an emulated Android phone and desktop.
Needs: frontend (vite, VITE_API_BASE_URL=API) on http://localhost:5173, API on :4100 (test mode, disposable DB), DATABASE_URL for checks.
    python3 tests/browser/exit-feedback.py
"""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

SITE = os.environ.get('SITE_URL', 'http://localhost:5173')
DBURL = os.environ.get('DATABASE_URL', 'postgresql://pf:pf@localhost:5544/pftest')
R = []
def chk(name, cond, extra=''):
    R.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + name + (f'  → {extra}' if (extra and not cond) else ''))

def q(sql):
    code = "import pg from '/home/claude/portfolio/server/node_modules/pg/lib/index.js';const c=new pg.Client({connectionString:process.env.U});await c.connect();const r=await c.query(process.env.S);console.log(JSON.stringify(r.rows));await c.end()"
    out = subprocess.run(['node', '--input-type=module', '-e', code], env={**os.environ, 'U': DBURL, 'S': sql}, capture_output=True, text=True)
    return json.loads(out.stdout or '[]')
def counts():
    return dict(visits=q('select count(*)::int n from "VisitEvent"')[0]['n'], visitors=q('select count(*)::int n from "Visitor"')[0]['n'], fb=q('select count(*)::int n from "ExitFeedback"')[0]['n'])

def popup(page): return page.locator('[role=dialog][aria-labelledby=exit-feedback-title]')
def open_site(ctx, with_prev=True, path='/', ready='#main'):
    page = ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
    if with_prev: page.goto('about:blank'); page.set_content('<h1>previous site</h1>'); page.goto('about:blank?prev=1')
    page.goto(SITE + path); page.wait_for_selector(ready); page.wait_for_timeout(600)
    return page, errs
def tap(page):  # a real user gesture on the page → arms the guard
    page.touchscreen.tap(20, 300) if page.evaluate('navigator.maxTouchPoints') else page.mouse.click(20, 300)
    page.wait_for_timeout(300)
def back(page, wait=700):
    try: page.go_back(timeout=3000)
    except Exception: pass
    page.wait_for_timeout(wait)
def left_site(page): return not page.url.startswith(SITE)

q('truncate "ExitFeedback","VisitEvent","Visitor" cascade')
with sync_playwright() as p:
    b = p.chromium.launch()
    devs = {'android': {**p.devices['Pixel 7']}, 'desktop': {'viewport': {'width': 1366, 'height': 800}, 'user_agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'}}
    for label, dev in devs.items():
        print(f'\n===== {label.upper()} =====')
        if label == 'desktop': q('truncate "ExitFeedback","VisitEvent","Visitor" cascade')
        ctx = b.new_context(**dev)
        # ---------- visit tracking ----------
        page, errs = open_site(ctx)
        c = counts(); chk(f'[{label}] first load records 1 visit / 1 unique visitor', c['visits'] == 1 and c['visitors'] == 1, str(c))
        vid = page.evaluate("localStorage.getItem('pf_vid')"); chk(f'[{label}] anonymous UUID stored in localStorage', vid and len(vid) == 36)
        page.reload(); page.wait_for_selector('#main'); page.wait_for_timeout(500)
        page.reload(); page.wait_for_selector('#main'); page.wait_for_timeout(500)
        c = counts(); chk(f'[{label}] refreshing twice does not add visits', c['visits'] == 1 and c['visitors'] == 1, str(c))
        page.evaluate("sessionStorage.clear()"); page.reload(); page.wait_for_selector('#main'); page.wait_for_timeout(500)
        c = counts(); chk(f'[{label}] new session within 30 min: same visitor, no new visit', c['visits'] == 1 and c['visitors'] == 1, str(c))
        chk(f'[{label}] id persisted across reloads', page.evaluate("localStorage.getItem('pf_vid')") == vid)

        # ---------- guard arming ----------
        len0 = page.evaluate('history.length'); st0 = page.evaluate('history.state && history.state.__exit')
        chk(f'[{label}] not armed before any user gesture', st0 is None)
        tap(page)
        chk(f'[{label}] armed after first tap (guard entry on top)', page.evaluate('history.state && history.state.__exit') == 'guard' and page.evaluate('history.length') == len0 + 1)

        # ---------- A: back → popup → back again leaves ----------
        back(page)
        pop = popup(page)
        chk(f'[{label}] Back shows popup instead of leaving', pop.is_visible() and not left_site(page))
        chk(f'[{label}] popup question text', 'Did you like my portfolio?' in pop.inner_text())
        btns = pop.locator('button'); names = [t.strip().upper() for t in btns.all_inner_texts()]
        chk(f'[{label}] exactly two options: YES and NO', names == ['YES', 'NO'], str(names))
        chk(f'[{label}] URL unchanged, no extra history entries added by popup', page.url.rstrip('/') == (SITE + '/').rstrip('/') and page.evaluate('history.length') == len0 + 1)
        chk(f'[{label}] popup appears once (not duplicated)', popup(page).count() == 1)
        # popup must be inside the viewport & usable on mobile
        bb = pop.locator('button').first.bounding_box(); vp = page.viewport_size
        chk(f'[{label}] buttons fit the viewport and are tap-sized', bb and bb['x'] >= 0 and bb['x'] + bb['width'] <= vp['width'] and bb['height'] >= 44, str(bb))
        back(page)
        chk(f'[{label}] Back again (no answer) leaves the site', left_site(page), page.url)
        chk(f'[{label}] nothing recorded when leaving without answering', counts()['fb'] == 0)
        page.close()

        # ---------- B: YES ----------
        page, _ = open_site(ctx); tap(page); back(page)
        chk(f'[{label}] popup shown (YES flow)', popup(page).is_visible())
        popup(page).get_by_role('button', name='Yes').click(); page.wait_for_timeout(1200)
        chk(f'[{label}] YES leaves the site immediately', left_site(page), page.url)
        rows = q('select response,message from "ExitFeedback"'); chk(f'[{label}] YES saved in DB, no message', rows == [{'response': 'YES', 'message': None}], str(rows))
        page.close()

        # ---------- recently answered → no popup again (within 24h) ----------
        page, _ = open_site(ctx); tap(page); back(page)
        chk(f'[{label}] already answered today → back just leaves (no repeat popup)', left_site(page) and counts()['fb'] == 1, page.url)
        page.close()
        ctx.clear_cookies(); 
        # reset the 24h marker to test the NO flow
        pg2, _ = open_site(ctx, with_prev=False); pg2.evaluate("localStorage.removeItem('pf_feedback_at')"); pg2.close()
        q('delete from "ExitFeedback"')

        # ---------- C: NO → textbox → empty rejected → send → leaves ----------
        page, _ = open_site(ctx); tap(page); back(page)
        popup(page).get_by_role('button', name='No').click(); page.wait_for_timeout(500)
        txt = page.locator('#exit-feedback-text')
        chk(f'[{label}] NO opens feedback form (site not closed)', txt.is_visible() and not left_site(page))
        chk(f'[{label}] form question text', "Please tell me why you didn’t like my portfolio. Your feedback will help me improve it." in popup(page).inner_text())
        chk(f'[{label}] textbox focused / usable', page.evaluate("document.activeElement && document.activeElement.id") == 'exit-feedback-text')
        popup(page).get_by_role('button', name='Send').click(); page.wait_for_timeout(400)
        chk(f'[{label}] empty SEND shows an error and stays', popup(page).is_visible() and 'few words' in popup(page).inner_text() and counts()['fb'] == 0)
        txt.fill('<b>Needs more</b> project photos and a faster load'); popup(page).get_by_role('button', name='Send').click(); page.wait_for_timeout(1500)
        chk(f'[{label}] SEND leaves the site after success', left_site(page), page.url)
        rows = q('select response,message from "ExitFeedback"'); chk(f'[{label}] NO + sanitised text saved', len(rows) == 1 and rows[0]['response'] == 'NO' and rows[0]['message'] == 'Needs more project photos and a faster load', str(rows))
        page.close()

        # ---------- D: server error → stays, shows error, retry works ----------
        pg2, _ = open_site(ctx, with_prev=False); pg2.evaluate("localStorage.removeItem('pf_feedback_at')"); pg2.close()
        page, _ = open_site(ctx); tap(page)
        page.route('**/api/public/feedback', lambda r: r.abort()); back(page)
        popup(page).get_by_role('button', name='No').click(); page.locator('#exit-feedback-text').fill('network failure test'); popup(page).get_by_role('button', name='Send').click(); page.wait_for_timeout(800)
        chk(f'[{label}] failed send: stays on site with error message', not left_site(page) and 'Cannot reach the server' in popup(page).inner_text())
        page.unroute('**/api/public/feedback'); popup(page).get_by_role('button', name='Send').click(); page.wait_for_timeout(1500)
        chk(f'[{label}] retry succeeds and leaves', left_site(page))
        page.close(); q('delete from "ExitFeedback"')

        # ---------- E: Back while the textbox is open also leaves ----------
        pg2, _ = open_site(ctx, with_prev=False); pg2.evaluate("localStorage.removeItem('pf_feedback_at')"); pg2.close()
        page, _ = open_site(ctx); tap(page); back(page); popup(page).get_by_role('button', name='No').click(); page.wait_for_timeout(300)
        back(page); chk(f'[{label}] Back during the form leaves (nothing saved)', left_site(page) and counts()['fb'] == 0)
        page.close()

        # ---------- F: in-site navigation is untouched ----------
        pg2, _ = open_site(ctx, with_prev=False); pg2.evaluate("localStorage.removeItem('pf_feedback_at')"); pg2.close()
        page, _ = open_site(ctx); tap(page)
        link = page.locator('a[href="/experience"], a[href="/certifications"]').first
        href = link.get_attribute('href'); link.evaluate('e => e.click()'); page.wait_for_timeout(800)
        chk(f'[{label}] in-site link navigates to {href}', page.url.endswith(href))
        back(page); chk(f'[{label}] Back inside the site returns to home with NO popup', page.url.rstrip('/') == SITE and not popup(page).is_visible(), page.url)
        back(page); chk(f'[{label}] next Back from home shows popup', popup(page).is_visible())
        page.keyboard.press('Escape'); page.wait_for_timeout(900)
        chk(f'[{label}] Esc dismisses popup and stays', not popup(page).is_visible() and not left_site(page))
        back(page); chk(f'[{label}] a new Back press asks again', popup(page).is_visible())
        page.close()

        # ---------- G: no previous page (fresh tab) → no dead end / no loop ----------
        opener = ctx.new_page(); opener.goto(SITE + '/experience'); opener.wait_for_selector('#main')
        with ctx.expect_page() as info: opener.evaluate(f"window.open('{SITE}/')")
        page = info.value; page.wait_for_selector('#main'); page.wait_for_timeout(600)
        chk(f'[{label}] fresh tab really has no previous entry', page.evaluate('history.length') == 1, str(page.evaluate('history.length')))
        tap(page); n0 = page.evaluate('history.length')
        back(page); chk(f'[{label}] fresh tab: popup shows', popup(page).is_visible())
        back(page, 1500); chk(f'[{label}] fresh tab: nowhere to go → stays on site, popup closed', not left_site(page) and not popup(page).is_visible())
        chk(f'[{label}] history did not grow (no loop)', page.evaluate('history.length') == n0)
        back(page); chk(f'[{label}] guard re-armed: next Back asks again', popup(page).is_visible())
        for _ in range(4): back(page, 1200)
        chk(f'[{label}] repeated Back presses never grow history', page.evaluate('history.length') <= n0)
        page.close(); opener.close()

        # ---------- H: admin area never shows the popup ----------
        page, _ = open_site(ctx, path='/admin/login', ready='body'); tap(page); back(page)
        chk(f'[{label}] admin login page: guard not installed, no popup', not popup(page).is_visible())
        page.close()
        ctx.close()
    b.close()
print(f'\nALL {sum(R)}/{len(R)}')
sys.exit(0 if all(R) else 1)
