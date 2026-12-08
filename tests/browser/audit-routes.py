import json, re, urllib.request, collections, sys
from playwright.sync_api import sync_playwright
import os
W=os.environ.get('SITE_URL','http://localhost:4173'); API='http://localhost:4100'
AXE=open(__import__('os').environ.get('AXE_PATH','node_modules/axe-core/axe.min.js')).read()
R=[]
def ck(n,c,x=''): R.append((bool(c),n,x))
def api(p): return json.load(urllib.request.urlopen(API+p))['data']
S={k:[i['slug'] for i in api('/api/public/'+k)] for k in ['projects','experiences','certifications','achievements']}
detail=[f'/projects/{s}' for s in S['projects']]+[f'/experience/{s}' for s in S['experiences']]+[f'/certifications/{s}' for s in S['certifications']]+[f'/achievements/{s}' for s in S['achievements']]
routes=['/','/experience','/certifications','/achievements','/resume','/contact']+detail
print('routes:',len(routes),'(detail pages:',len(detail),')')
IGNORE=re.compile(r'fonts\.(googleapis|gstatic)\.com')
def settle(pg, scroll=True):
    pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(500)
    if scroll:
        h=pg.evaluate('document.documentElement.scrollHeight')
        for y in range(0,h,500): pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(60)
        pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300)
def axe(pg):
    pg.evaluate(AXE); return pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,samples:v.nodes.slice(0,3).map(n=>({t:n.target.join(' '),h:n.html.slice(0,110)}))})))")
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page()
    errs=[]; csp=[]; failed=[]; reqs=collections.Counter()
    pg.on('console',lambda m: (errs.append(m.text) if m.type=='error' and not IGNORE.search(m.text) and 'ERR_NAME_NOT_RESOLVED' not in m.text else None, csp.append(m.text) if 'Content Security Policy' in m.text else None))
    pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
    pg.on('requestfailed',lambda r: failed.append(r.url) if not IGNORE.search(r.url) else None)
    pg.on('request',lambda r: reqs.update([r.url]) if '/api/' in r.url else None)
    # ---- A. every route: loads, one h1, title, description, images, no errors
    titles={}
    for r in routes:
        reqs.clear(); pg.goto(W+r); settle(pg)
        h1=pg.locator('h1').count(); t=pg.title(); d=pg.evaluate("document.querySelector('meta[name=description]')?.content||''")
        bad=pg.evaluate("[...document.querySelectorAll('main img')].filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.src)")
        ck(f'route {r}: renders (1 h1, title, description, all images loaded)', h1==1 and len(t)>5 and 10<=len(d)<=160 and not bad, f'h1={h1} title={t!r} desc_len={len(d)} badimgs={bad}')
        titles[r]=t
        if r=='/': home_reqs=dict(reqs)
    ck('no console/page errors on any route', not errs, str(errs[:3])); ck('no failed requests (other than blocked web fonts)', not failed, str(failed[:3])); ck('no Content-Security-Policy violations', not csp, str(csp[:2]))
    ck('page titles are unique across the static+detail routes', len(set(titles.values()))>=len(titles)-1, str(collections.Counter(titles.values()).most_common(2)))
    # ---- C. duplicate API calls on Home
    ck('Home: each API endpoint requested exactly once', home_reqs and max(home_reqs.values())==1, str(home_reqs))
    reqs.clear(); pg.goto(W+detail[0]); settle(pg,False); ck('detail page: no duplicate API calls', max(reqs.values())==1, str(dict(reqs)))
    # ---- B. link crawler
    seen=set(); internal=set(); ext=[]; anchors=0; badanchor=[]
    for r in routes:
        pg.goto(W+r); settle(pg,False)
        for h in pg.evaluate("[...document.querySelectorAll('a[href]')].map(a=>({h:a.getAttribute('href'),t:a.target,rel:a.rel}))"):
            href=h['h']
            if href.startswith(('mailto:','tel:')): continue
            if href.startswith('#'):
                anchors+=1
                if href!='#' and not pg.evaluate(f"!!document.getElementById({json.dumps(href[1:])})"): badanchor.append((r,href))
            elif href.startswith('/') or href.startswith(W):
                internal.add(re.sub(r'#.*','',href.replace(W,'')) or '/')
            elif href.startswith('http'):
                ext.append((r,href,h['t'],h['rel']))
    broken=[]
    for path in sorted(internal):
        if path.startswith('/api') or path.endswith(('.pdf','.png','.jpg')) : continue
        pg.goto(W+path); settle(pg,False); txt=pg.inner_text('main').lower()
        if pg.locator('h1').count()<1 or 'not found' in txt: broken.append(path)
    ck(f'link crawl: {len(internal)} internal links resolve', not broken, str(broken)); ck(f'in-page anchors exist ({anchors} checked)', not badanchor, str(badanchor[:3]))
    ck(f'external links open safely ({len(ext)} checked)', all(('noopener' in rel) for _,_,t,rel in ext if t=='_blank'), str([e for e in ext if e[2]=='_blank' and 'noopener' not in e[3]][:2]))
    # ---- I. file previews / downloads
    files=pg.evaluate("1")
    def head(u): 
        try:
            rq=urllib.request.urlopen(u); return rq.status, rq.headers.get('content-type','')
        except Exception as e: return 0,str(e)
    pg.goto(W+'/resume'); settle(pg,False); obj=pg.get_attribute('object[type="application/pdf"]','data').split('#')[0]; dl=pg.get_attribute('a:has-text("Download Resume")','href')
    ck('resume: PDF viewer source + download link serve a real PDF', head(obj)==(200,'application/pdf') and head(dl)==(200,'application/pdf'), str((head(obj),head(dl))))
    pg.goto(W+'/'); settle(pg,False); hl=pg.get_attribute('#home a:has-text("Download resume")','href'); ck('home hero resume button serves the PDF', head(hl)[0]==200)
    pg.goto(W+'/certifications/demo-nptel-course'); settle(pg,False); cobj=pg.get_attribute('object[type="application/pdf"]','data'); cdl=pg.get_attribute('a:has-text("Download")','href')
    ck('certificate PDF preview + download work', head(cobj)==(200,'application/pdf') and head(cdl)[0]==200 and pg.locator('a[download]').count()==1)
    pg.goto(W+'/certifications/demo-image-certificate'); settle(pg,False); pg.click('button[aria-label^="View larger"]'); pg.wait_for_selector('[role=dialog] img'); ck('certificate image: opens larger in overlay', True); pg.keyboard.press('Escape'); pg.wait_for_timeout(500); ck('overlay closes with Esc', pg.locator('[role=dialog]').count()==0)
    # ---- D. loading / error states
    pg.goto(W+'/'); settle(pg,False)
    pg.route('**/api/public/experiences',lambda r: (pg.wait_for_timeout(1200), r.continue_())); pg.evaluate("window.__x=1"); pg.goto(W+'/experience'); pg.wait_for_selector('[role=status]:has-text("Loading")',timeout=1500); ck('loading state visible while data is slow', True); pg.wait_for_selector('#professional ul.grid > li'); ck('content replaces the loading state', True); pg.unroute('**/api/public/experiences')
    pg.route('**/api/public/experiences',lambda r: r.abort()); pg.goto(W+'/experience'); pg.wait_for_selector('[role=alert]:has-text("Cannot reach the server")',timeout=6000); ck('network failure → friendly error with retry', pg.locator('button:has-text("Try again")').count()>=1)
    pg.unroute('**/api/public/experiences'); pg.click('button:has-text("Try again") >> nth=0'); pg.wait_for_selector('#professional ul.grid > li',timeout=6000); ck('retry recovers without reloading the page', True)
    pg.route('**/api/public/projects/**',lambda r: r.fulfill(status=500,content_type='application/json',body='{"ok":false,"error":{"code":"INTERNAL","message":"Something went wrong on the server."}}')); pg.goto(W+detail[0]); pg.wait_for_selector('[role=alert]',timeout=6000); ck('server 500 → error state (no stack trace)', 'Something went wrong' in pg.inner_text('main') and 'at ' not in pg.inner_text('main')); pg.unroute('**/api/public/projects/**')
    pg.goto(W+'/projects/does-not-exist'); pg.wait_for_selector('h1'); ck('unknown project → "not found" page with a way back', 'not found' in pg.inner_text('h1').lower() and pg.locator('a:has-text("Back to Projects")').count()==1)
    # ---- E. keyboard
    pg.goto(W+'/'); settle(pg,False); pg.keyboard.press('Tab'); first=pg.evaluate("document.activeElement.textContent.trim()"); vis=pg.evaluate("(()=>{const r=document.activeElement.getBoundingClientRect();return r.width>0&&r.top>=0&&r.top<200})()")
    ck('first Tab reaches a visible "Skip to main content" link', 'Skip to main content' in first and vis, first)
    pg.keyboard.press('Enter'); ck('skip link moves focus to <main>', pg.evaluate("document.activeElement.id")=='main')
    pg.goto(W+'/'); settle(pg,False); ok=True; seen=[]
    for i in range(8):
        pg.keyboard.press('Tab'); o=pg.evaluate("(()=>{const s=getComputedStyle(document.activeElement);return [document.activeElement.tagName, s.outlineStyle, parseFloat(s.outlineWidth)]})()"); seen.append(o)
    ck('keyboard focus indicator visible on tabbed elements', all(o[1]!='none' and o[2]>0 for o in seen[1:]), str(seen))
    # ---- H. SEO / headers
    rb=urllib.request.urlopen(W+'/robots.txt').read().decode(); sm=urllib.request.urlopen(W+'/sitemap.xml').read().decode()
    ck('robots.txt: allows site, blocks /admin, links sitemap', 'Disallow: /admin' in rb and 'Sitemap: https://portfolio.example.test/sitemap.xml' in rb, rb)
    need=['/','/experience','/certifications','/achievements','/resume','/contact']+detail
    ck(f'sitemap.xml lists all {len(need)} public URLs (incl. database items, excl. /admin)', all(f'<loc>https://portfolio.example.test{u}</loc>' in sm for u in need) and '/admin' not in sm, f'missing={[u for u in need if u not in sm][:3]}')
    html=urllib.request.urlopen(W+'/').read().decode()
    ck('index.html: canonical, og:url, og/twitter tags, favicon, JSON-LD', all(x in html for x in ['rel="canonical" href="https://portfolio.example.test/"','og:url','og:title','og:description','twitter:card','rel="icon"','application/ld+json']))
    ld=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html,re.S).group(1)); ck('JSON-LD parses and uses only real details', ld['name']=='Sripalavesh M' and ld['affiliation']['name']=='Kongu Engineering College' and 'url' not in ld)
    ck('favicon served', head(W+'/favicon.svg')[0]==200)
    h=urllib.request.urlopen(W+'/contact').headers; ck('security headers on pages (CSP, nosniff, frame deny, referrer, permissions)', all(h.get(k) for k in ['Content-Security-Policy','X-Content-Type-Options','X-Frame-Options','Referrer-Policy','Permissions-Policy','Strict-Transport-Security']))
    ck('/admin is noindex via header', urllib.request.urlopen(W+'/admin/login').headers.get('X-Robots-Tag')=='noindex, nofollow')
    b.close()
bad=[r for r in R if not r[0]]
print()
for ok,n,x in R:
    if not ok: print('FAIL',n,'\n     ',str(x)[:400])
print(f'AUDIT: {len(R)-len(bad)}/{len(R)} passed')
