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
    # ---- G. responsive overflow
    for width,height in [(390,844),(820,1100),(1440,900)]:
        c2=b.new_context(viewport={'width':width,'height':height}); q=c2.new_page(); over=[]
        for r in routes:
            q.goto(W+r); settle(q,False)
            if q.evaluate('document.documentElement.scrollWidth>innerWidth'): over.append(r)
        ck(f'responsive {width}px: no horizontal overflow on {len(routes)} routes', not over, str(over)); c2.close()
    # ---- F. axe on public pages
    AX={}
    for r in ['/']+detail+['/experience','/certifications','/achievements','/resume','/contact']:
        pg.goto(W+r); settle(pg,True); AX[r]=axe(pg)
    pg.goto(W+'/admin/login'); settle(pg,False); AX['/admin/login']=axe(pg)
    pg.fill('#email','admin@example.com'); pg.fill('#password','Str0ngPassw0rd!x'); pg.click('button:has-text("Sign in")'); pg.wait_for_url('**/admin/dashboard'); pg.wait_for_selector('text=Recent activity')
    for r in ['/admin/dashboard','/admin/dashboard/skills','/admin/dashboard/projects','/admin/dashboard/experience','/admin/dashboard/certifications','/admin/dashboard/resume','/admin/dashboard/contact','/admin/dashboard/messages','/admin/dashboard/settings']:
        pg.goto(W+r); pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(700); AX[r]=axe(pg)
    pg.goto(W+'/admin/dashboard/projects'); pg.wait_for_selector('td'); pg.click('button[aria-label^="Edit"] >> nth=0'); pg.wait_for_selector('[role=dialog]'); pg.wait_for_timeout(500); AX['/admin (project editor modal)']=axe(pg)
    agg=collections.defaultdict(lambda:[0,set(),None])
    for page,vs in AX.items():
        for v in vs: a=agg[v['id']]; a[0]+=v['n']; a[1].add(page); a[2]=a[2] or v
    print('\n=== AXE (wcag2a/aa + best-practice) across',len(AX),'pages ===')
    for k,(n,pages,v) in sorted(agg.items(), key=lambda x:-x[1][0]): print(f"{k} [{v['impact']}] nodes={n} pages={len(pages)} :: {v['help']}\n   e.g. {v['samples'][0]['t']}  {v['samples'][0]['h']}")
    ck('axe: zero violations on all audited pages', not agg, str(list(agg)))
    b.close()
bad=[r for r in R if not r[0]]
print()
for ok,n,x in R:
    if not ok: print('FAIL',n,'\n     ',str(x)[:400])
print(f'AUDIT: {len(R)-len(bad)}/{len(R)} passed')
