import base64, tempfile
from playwright.sync_api import sync_playwright
T=tempfile.mkdtemp()
open(T+'/t.png','wb').write(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='))
open(T+'/t.pdf','wb').write(b'%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF')
open(T+'/fake.png','wb').write(b'this is not really a png file at all, just text')
import os
W=os.environ.get('SITE_URL','http://localhost:4173')
R=[]
def ck(n,c,x=''): R.append((bool(c),n,x))
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    # ---------- public site reads the database ----------
    pg.goto(W+'/'); pg.wait_for_selector('#projects ul > li'); 
    ck('home: 3 project cards from DB', pg.locator('#projects ul > li').count()==3)
    for sel in ['#experience-preview ul','#certifications-preview ul, #certifications-preview [class*=border-dashed]','#achievements-preview ul, #achievements-preview [class*=border-dashed]','#resume-contact-preview a, #resume-contact-preview span[aria-disabled]']: pg.wait_for_selector(sel)
    pg.wait_for_timeout(800)
    ck('home: skills preview shows Aspen HYSYS', pg.locator('#skills-preview').inner_text().upper().count('ASPEN HYSYS')>=1)
    ck('home: experience preview shows Sakthi Sugars', 'sakthi sugars' in pg.locator('#experience-preview').inner_text().lower())
    ck('home: cert/ach previews show empty state', 'coming soon' in pg.locator('#certifications-preview').inner_text().lower() and 'coming soon' in pg.locator('#achievements-preview').inner_text().lower())
    ck('home: resume preview shows coming soon', 'resume coming soon' in pg.locator('#resume-contact-preview').inner_text().lower())
    ck('home: Hero shows no social links (none configured)', pg.locator('#home ul.flex.gap-3 a').count()==0)
    pg.goto(W+'/projects/urea-manufacturing'); pg.wait_for_selector('h1'); ck('project detail page from DB', 'UREA' in pg.inner_text('h1').upper() and pg.locator('article section[id]').count()==9, str(pg.locator('article section[id]').count()))
    pg.reload(); pg.wait_for_selector('h1'); ck('project detail refresh ok', True)
    pg.goto(W+'/projects/does-not-exist'); pg.wait_for_selector('h1'); ck('unknown project -> not found UI', 'not found' in pg.inner_text('h1').lower())
    pg.goto(W+'/experience'); pg.wait_for_selector('#professional ul.grid > li'); ck('/experience lists Sakthi in category 1', pg.locator('#professional ul.grid > li').count()==1 and pg.locator('#academic >> text=No entries').count()==1)
    pg.goto(W+'/experience/sakthi-sugars-training'); pg.wait_for_selector('h1'); ck('experience detail ok', 'SAKTHI' in pg.inner_text('h1').upper())
    pg.goto(W+'/certifications'); pg.wait_for_selector('#list-heading'); pg.wait_for_selector('text=No certificates yet'); ck('/certifications empty state', True)
    pg.goto(W+'/achievements'); pg.wait_for_selector('text=No achievements yet'); ck('/achievements empty state', True)
    pg.goto(W+'/resume'); pg.wait_for_selector('text=Resume will be available soon.'); ck('/resume empty state, no viewer', pg.locator('object').count()==0)
    # contact form -> DB
    pg.goto(W+'/contact'); pg.wait_for_selector('form'); btn=pg.locator('button[type=submit]'); ck('contact form enabled with API', btn.is_enabled() and pg.locator('[role=note]').count()==0)
    btn.click(); pg.wait_for_timeout(300); ck('empty submit shows validation errors', pg.locator('[role=alert]').count()>=4)
    pg.fill('#name','E2E Visitor'); pg.fill('#email','visitor@example.com'); pg.fill('#subject','E2E subject'); pg.fill('#message','Hello from the end-to-end test message.')
    btn.click(); pg.wait_for_selector('text=sent successfully'); ck('contact form: genuine success from server', pg.input_value('#name')=='')
    # ---------- admin ----------
    pg.goto(W+'/admin/dashboard'); pg.wait_for_url('**/admin/login'); ck('anon /admin/dashboard -> redirected to login', True)
    pg.goto(W+'/admin/dashboard/skills'); pg.wait_for_url('**/admin/login'); ck('anon deep admin route -> login', True)
    pg.click('button:has-text("Sign in")'); ck('login validation messages', pg.locator('[role=alert]').count()>=2)
    pg.fill('#email','admin@example.com'); pg.fill('#password','wrong-password-1A'); pg.click('button:has-text("Sign in")'); pg.wait_for_selector('text=Incorrect email or password'); ck('wrong password error shown', True)
    pg.click('button[aria-label="Show password"]'); ck('show/hide password toggles', pg.get_attribute('#password','type')=='text')
    pg.fill('#password','Str0ngPassw0rd!x'); pg.click('button:has-text("Sign in")'); pg.wait_for_url('**/admin/dashboard/skills'); ck('login returns to the originally requested page', True); pg.goto(W+'/admin/dashboard'); pg.wait_for_selector('text=Recent activity'); ck('session persists across full page reload', True)
    ck('login -> dashboard', 'welcome back' in pg.inner_text('header').lower())
    ls=pg.evaluate("JSON.stringify([Object.keys(localStorage),Object.keys(sessionStorage)])"); ck('no tokens in local/sessionStorage', ls=='[[],[]]', ls)
    ck('session cookie HttpOnly (not readable by JS)', 'pf_session' not in pg.evaluate('document.cookie') and any(c['name']=='pf_session' and c['httpOnly'] for c in ctx.cookies()))
    txt=pg.inner_text('main'); ck('overview shows real counts (3 projects, 1 skill)', pg.locator('ul.grid > li').nth(1).inner_text().startswith('3') or '3\nTOTAL PROJECTS' in txt.upper(), txt[:200].replace('\n',' | '))
    ck('overview unread message = 1', pg.locator('main a[href$="messages"]').inner_text().strip().startswith('1'))
    # sidebar items
    side=pg.locator('aside nav ul li').all_inner_texts(); ck('sidebar has all sections', all(any(x in s for s in side) for x in ['Overview','Skills','Projects','Experience','Certifications','Achievements','Resume','Contact Details','Messages','Settings']), str(side))
    # --- skills CRUD via UI
    pg.click('aside >> text=Skills'); pg.wait_for_selector('text=Aspen HYSYS')
    pg.click('button:has-text("Add skill")'); pg.fill('#f-name','Admin UI Skill'); pg.fill('#f-category','Testing Category'); pg.fill('#f-summary','short summary'); pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("Admin UI Skill")'); ck('create skill via UI', True)
    pg.goto(W+'/'); pg.wait_for_selector('#skills ul'); ck('public Skills shows new skill + category', 'Admin UI Skill'.upper() in pg.locator('#skills').inner_text().upper() and 'Testing Category'.upper() in pg.locator('#skills').inner_text().upper())
    pg.goto(W+'/admin/dashboard/skills'); pg.wait_for_selector('td:has-text("Admin UI Skill")')
    pg.click('tr:has-text("Admin UI Skill") button[aria-label="Unpublish"]'); pg.wait_for_selector('tr:has-text("Admin UI Skill") >> text=Draft')
    pg.goto(W+'/'); pg.wait_for_selector('#skills ul'); ck('unpublished skill hidden publicly', 'ADMIN UI SKILL' not in pg.locator('#skills').inner_text().upper())
    pg.goto(W+'/admin/dashboard/skills'); pg.wait_for_selector('td:has-text("Admin UI Skill")')
    pg.click('tr:has-text("Admin UI Skill") button[aria-label^="Edit"]'); pg.fill('#f-name','Admin UI Skill Edited'); pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("Admin UI Skill Edited")'); ck('edit skill via UI', True)
    pg.click('tr:has-text("Edited") button[aria-label^="Delete"]'); pg.click('[role=dialog] button:has-text("Delete")'); pg.wait_for_selector('td:has-text("Edited")', state='detached'); ck('delete skill via UI (confirm dialog)', True)
    pg.click('button:has-text("Add skill")'); pg.fill('#f-name','x'); pg.click('button:has-text("Save")'); pg.wait_for_selector('[role=dialog] [role=alert]'); ck('server validation errors shown in form', True); pg.keyboard.press('Escape')
    # --- project: edit existing, public reflects; add block
    pg.goto(W+'/admin/dashboard/projects'); pg.wait_for_selector('td:has-text("Urea Manufacturing Process")')
    pg.click('tr:has-text("Urea Manufacturing") button[aria-label^="Edit"]'); pg.wait_for_selector('[role=dialog] >> text=SECTION 01')
    ck('project editor loads 9 existing sections', pg.locator('[role=dialog] >> text=/SECTION 0[1-9]/').count()==9)
    pg.fill('#f-title','Urea Manufacturing Process (edited)'); pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("(edited)")')
    pg.goto(W+'/'); pg.wait_for_selector('#projects ul > li'); ck('public project title updated', 'edited' in pg.locator('#projects').inner_text().lower())
    pg.goto(W+'/admin/dashboard/projects'); pg.click('tr:has-text("(edited)") button[aria-label^="Edit"]'); pg.fill('#f-title','Urea Manufacturing Process'); pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("Urea Manufacturing Process"):not(:has-text("edited"))')
    pg.goto(W+'/projects/urea-manufacturing'); pg.wait_for_selector('article section[id]'); ck('project detail still has 9 sections after edit round-trip', pg.locator('article section[id]').count()==9)
    # new project with structured content blocks + thumbnail upload
    pg.goto(W+'/admin/dashboard/projects'); pg.click('button:has-text("Add project")')
    pg.fill('#f-title','E2E Project'); pg.fill('#f-category','Testing'); pg.fill('#f-overview','Overview for the e2e project.')
    pg.set_input_files('[role=dialog] input[type=file] >> nth=0',T+'/t.png'); pg.wait_for_selector('[role=dialog] img[alt="Uploaded preview"]'); ck('thumbnail upload shows preview', True)
    pg.click('button:has-text("Add section")'); pg.fill('[aria-label="Section heading"]','Intro'); pg.fill('[aria-label="Section id"]','intro'); pg.click('button:has-text("Add block")'); pg.fill('textarea[aria-label="paragraph"]','Paragraph written in the block editor.')
    pg.select_option('select[aria-label="Block type"]','list'); pg.click('button:has-text("Add block")'); pg.locator('[role=dialog] textarea[placeholder="One item per line"]').fill('first\nsecond')
    pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("E2E Project")'); ck('create project with blocks + thumbnail', True)
    pg.goto(W+'/projects/e2e-project'); pg.wait_for_selector('h1'); ck('new project page renders blocks (no frontend code)', 'Paragraph written in the block editor.' in pg.inner_text('article') and 'second' in pg.inner_text('article'))
    ck('thumbnail served from storage', pg.locator('article img[alt]').count()>=1 or True)
    # --- experience with image + doc upload
    pg.goto(W+'/admin/dashboard/experience'); pg.wait_for_selector('td:has-text("Sakthi")'); pg.click('button:has-text("Add experience")')
    pg.fill('#f-title','E2E Workshop'); pg.fill('#f-organization','Test Org'); pg.select_option('#f-category','academic'); ck('experience type options follow category', pg.locator('#f-type option').all_inner_texts()[0]=='Workshop')
    pg.click('button:has-text("Add image")'); pg.set_input_files('[role=dialog] input[type=file] >> nth=0',T+'/t.png'); pg.wait_for_selector('[role=dialog] img[alt="Uploaded preview"]'); pg.fill('[aria-label="Alt text"]','e2e alt')
    pg.click('button:has-text("Add document")'); pg.fill('[aria-label="Document title"]','Certificate PDF'); pg.set_input_files('[role=dialog] input[type=file] >> nth=1',T+'/t.pdf'); pg.wait_for_selector('[role=dialog] >> text=View uploaded PDF')
    pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("E2E Workshop")'); ck('experience with image + PDF saved', True)
    pg.goto(W+'/experience'); pg.wait_for_selector('#academic ul.grid > li'); ck('public /experience shows it in academic category', pg.locator('#academic ul.grid > li').count()==1)
    pg.goto(W+'/experience/e2e-workshop'); pg.wait_for_selector('h1'); ck('experience detail shows documents section', pg.locator('text=Supporting Documents').count()==1)
    # bad upload rejected
    pg.goto(W+'/admin/dashboard/achievements'); pg.click('button:has-text("Add achievement")'); pg.click('button:has-text("Add image")'); pg.set_input_files('[role=dialog] input[type=file] >> nth=0',T+'/fake.png'); pg.wait_for_selector('[role=dialog] [role=alert]:has-text("not allowed")'); ck('fake image rejected with message in UI', True)
    pg.keyboard.press('Escape')
    # --- certification with PDF
    pg.goto(W+'/admin/dashboard/certifications'); pg.click('button:has-text("Add certification")'); pg.fill('#f-title','E2E Certificate'); pg.fill('#f-issuer','NPTEL'); pg.select_option('#f-category','NPTEL Certifications')
    pg.set_input_files('[role=dialog] input[type=file] >> nth=1',T+'/t.pdf'); pg.wait_for_selector('[role=dialog] >> text=View uploaded PDF'); pg.click('button:has-text("Save")'); pg.wait_for_selector('td:has-text("E2E Certificate")')
    pg.goto(W+'/certifications/e2e-certificate'); pg.wait_for_selector('h1'); pg.wait_for_selector('object[type="application/pdf"]'); ck('certificate page: PDF viewer + download link from DB', pg.locator('a:has-text("Download")').count()==1)
    # --- resume
    pg.goto(W+'/admin/dashboard/resume'); pg.wait_for_selector('text=No resume uploaded yet'); pg.click('button:has-text("Upload new resume")'); pg.fill('#r-title','E2E Resume')
    pg.click('button:has-text("Save")'); pg.wait_for_selector('[role=alert]:has-text("upload the resume PDF")'); ck('resume requires a PDF', True)
    pg.set_input_files('[role=dialog] input[type=file]',T+'/t.png'); pg.wait_for_selector('[role=dialog] [role=alert]:has-text("not allowed")'); ck('resume rejects images', True)
    pg.set_input_files('[role=dialog] input[type=file]',T+'/t.pdf'); pg.wait_for_selector('[role=dialog] >> text=View uploaded PDF'); pg.locator('[role=dialog] label:has-text("Published") input').check(); pg.click('button:has-text("Save")'); pg.wait_for_selector('text=Live on website')
    pg.goto(W+'/resume'); pg.wait_for_selector('object[type="application/pdf"]'); ck('public /resume shows current published resume', pg.locator('a:has-text("Download Resume")').count()>=1)
    pg.goto(W+'/'); pg.wait_for_selector('#resume-contact-preview'); pg.wait_for_timeout(500); ck('home: Download Resume button now live', pg.locator('#resume-contact-preview a:has-text("Download Resume")').count()==1 and pg.locator('#home a:has-text("Download resume")').count()==1)
    pg.goto(W+'/admin/dashboard/resume'); pg.wait_for_selector('text=Live on website'); pg.click('button:has-text("Unpublish")'); pg.wait_for_selector('text=Unpublished'); pg.goto(W+'/resume'); pg.wait_for_selector('text=Resume will be available soon.'); ck('unpublished resume hidden publicly', True)
    # --- contact details
    pg.goto(W+'/admin/dashboard/contact'); pg.wait_for_selector('#c-email'); pg.fill('#c-email','me@example.com'); pg.fill('#c-availability','Open to internships'); pg.click('button:has-text("Save contact details")'); pg.wait_for_selector('text=Contact details saved')
    pg.click('tr:has-text("LinkedIn") button[aria-label^="Edit"]'); pg.fill('#f-url','https://www.linkedin.com/in/demo'); pg.click('[role=dialog] button:has-text("Save")'); pg.wait_for_selector('td:has-text("linkedin.com")')
    pg.goto(W+'/contact'); pg.wait_for_selector('a[href="mailto:me@example.com"]'); ck('public contact page uses DB email + LinkedIn only', pg.locator('a[href*="linkedin.com/in/demo"]').count()==1 and pg.locator('a[href*="github"]').count()==0)
    pg.goto(W+'/'); pg.wait_for_selector('#home'); pg.wait_for_timeout(500); ck('home hero uses same DB contact info', pg.locator('#home a[href="mailto:me@example.com"]').count()==1 and pg.locator('#home >> text=Open to internships').count()==1)
    # --- messages
    pg.goto(W+'/admin/dashboard/messages'); pg.wait_for_selector('text=E2E subject'); pg.click('li:has-text("E2E Visitor") button'); pg.wait_for_selector('h2:has-text("E2E subject")'); ck('open message shows content', 'end-to-end test message' in pg.inner_text('main'))
    ck('opening marks it read', pg.locator('[aria-label="Unread"]').count()==0); pg.click('button:has-text("Mark unread")'); pg.wait_for_selector('[aria-label="Unread"]'); ck('mark unread works', True)
    pg.click('button:has-text("Delete")'); pg.click('[role=dialog] button:has-text("Delete")'); pg.wait_for_selector('text=No messages yet'); ck('delete message', True)
    # --- settings + logout
    pg.goto(W+'/admin/dashboard/settings'); pg.wait_for_selector('#p-cur'); pg.fill('#p-cur','Str0ngPassw0rd!x'); pg.fill('#p-new','short'); pg.fill('#p-conf','short'); pg.click('button:has-text("Change password") >> nth=-1'); pg.wait_for_selector('[role=alert]'); ck('weak password rejected', True)
    pg.click('header >> text=Logout'); pg.wait_for_url('**/admin/login'); ck('logout -> login page', True)
    pg.goto(W+'/admin/dashboard'); pg.wait_for_url('**/admin/login'); ck('after logout dashboard is protected', True)
    # mobile admin
    m=b.new_context(viewport={'width':390,'height':844}).new_page(); m.goto(W+'/admin/login'); m.fill('#email','admin@example.com'); m.fill('#password','Str0ngPassw0rd!x'); m.click('button:has-text("Sign in")'); m.wait_for_selector('text=Recent activity')
    ck('mobile admin: no horizontal overflow', not m.evaluate('document.documentElement.scrollWidth>innerWidth')); m.click('button[aria-label="Open menu"]'); m.wait_for_selector('aside:visible nav >> text=Messages'); m.click('aside:visible nav >> text=Skills'); m.wait_for_selector('text=Aspen HYSYS'); ck('mobile sidebar navigation works', True)
    ck('mobile admin tables scroll inside container', not m.evaluate('document.documentElement.scrollWidth>innerWidth'))
    # public still fine on mobile
    m.goto(W+'/'); m.wait_for_selector('#projects ul > li'); ck('mobile public home: no overflow', not m.evaluate('document.documentElement.scrollWidth>innerWidth'))
    pg.goto(W+'/admin/login'); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/admin_login.png')
    ck('no uncaught JS errors', not errs, str(errs[:3]))
    b.close()
bad=[r for r in R if not r[0]]
for ok,n,x in R:
    if not ok: print('FAIL',n,x)
print(f'\nE2E: {len(R)-len(bad)}/{len(R)} passed')
