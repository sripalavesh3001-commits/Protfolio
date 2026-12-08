/**
 * API integration tests (138 checks): auth, CSRF, CORS, CRUD for every module, publish rules, resume rules,
 * contact messages, uploads, rate limits.
 *
 * !! Run ONLY against a disposable test database: it creates/deletes content, changes the admin password and
 * !! submits messages. Start the API with STORAGE_DRIVER=memory (never allowed in production).
 *
 *   NODE_ENV=test STORAGE_DRIVER=memory PORT=4100 FRONTEND_URL=http://localhost:5173 DATABASE_URL=<test db> JWT_SECRET=<32+ chars> npm run dev
 *   (first: npm run migrate:deploy && npm run seed && ADMIN_EMAIL=admin@example.com ADMIN_INITIAL_PASSWORD='Str0ngPassw0rd!x' npm run admin:create)
 *   node tests/api.test.mjs
 */
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
const B=process.env.API_URL??'http://localhost:4100', ORIGIN=process.env.TEST_ORIGIN??'http://localhost:5173'
const ADMIN_EMAIL=process.env.TEST_ADMIN_EMAIL??'admin@example.com', ADMIN_PASSWORD=process.env.TEST_ADMIN_PASSWORD??'Str0ngPassw0rd!x'
let pass=0, fail=0; const failures=[]
const check=(n,c,x='')=>{ if(c){pass++} else {fail++; failures.push(n+(x?' → '+x:''))} }
let jar=''; let csrf=''
async function api(method,path,{body,form,headers={},cookie=true,origin=ORIGIN,csrfToken=csrf}={}){
  const h={...headers}; if(origin) h.Origin=origin
  if(cookie&&jar) h.Cookie=jar
  if(csrfToken&&method!=='GET') h['X-CSRF-Token']=csrfToken
  let b; if(form) b=form; else if(body!==undefined){ h['Content-Type']='application/json'; b=JSON.stringify(body) }
  const r=await fetch(B+path,{method,headers:h,body:b})
  const sc=r.headers.getSetCookie?.()??[]
  let j=null; try{ j=await r.json() }catch{}
  return {status:r.status,json:j,setCookie:sc,headers:r.headers}
}
const login=async(email=ADMIN_EMAIL,password=ADMIN_PASSWORD)=>{ const r=await api('POST','/api/auth/login',{body:{email,password},cookie:false}); if(r.status===200){ jar=r.setCookie.map(c=>c.split(';')[0]).join('; '); csrf=r.json.data.csrfToken } return r }
const pub=async p=>(await api('GET','/api/public'+p,{cookie:false,origin:null}))
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')
const pdf=Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF')
const upload=async(buf,name,category,type,folder='misc',opts={})=>{ const f=new FormData(); f.append('category',category); f.append('folder',folder); f.append('file',new Blob([buf],{type}),name); return api('POST','/api/admin/uploads',{form:f,...opts}) }

// ---------- public, seeded content ----------
let r=await pub('/skills'); check('public skills = 1 (Aspen HYSYS)', r.json.data.length===1&&r.json.data[0].name==='Aspen HYSYS'&&r.json.data[0].id==='aspen-hysys')
r=await pub('/projects'); check('public projects = 3 in order', r.json.data.map(p=>p.slug).join()==='urea-manufacturing,biothermo-strip,process-simulation', JSON.stringify(r.json.data.map(p=>p.slug)))
const seedProj=JSON.parse(readFileSync(new URL('../prisma/seed-data/projects.json',import.meta.url),'utf8'))
r=await pub('/projects/urea-manufacturing'); const u=r.json.data
check('project detail sections identical to Phase 8 content', isDeepStrictEqual(u.sections,seedProj[0].sections))
check('project thumbnail/visual/facts/notice preserved', u.thumbnail.visual==='urea'&&u.facts.length===3&&!!u.notice&&u.status==='sample')
r=await pub('/projects/nope'); check('unknown project → 404', r.status===404)
r=await pub('/experiences'); check('public experiences = Sakthi', r.json.data.length===1&&r.json.data[0].slug==='sakthi-sugars-training'&&r.json.data[0].status==='preliminary'&&r.json.data[0].startDate===undefined)
check('certifications & achievements empty', (await pub('/certifications')).json.data.length===0&&(await pub('/achievements')).json.data.length===0)
check('public resume = null', (await pub('/resume')).json.data===null)
r=await pub('/contact-info'); check('contact-info: location kept, no social links (urls empty)', r.json.data.contactInfo.location.includes('Kallidaikurichi')&&r.json.data.socialLinks.length===0)

// ---------- auth & access control ----------
check('admin dashboard without cookie → 401', (await api('GET','/api/admin/dashboard',{cookie:false})).status===401)
check('admin create without cookie → 401', (await api('POST','/api/admin/skills',{body:{},cookie:false})).status===401)
check('admin uploads without cookie → 401', (await upload(png,'a.png','image','image/png',undefined,{cookie:false})).status===401)
check('public API leaks no admin route', (await api('GET','/api/public/messages',{cookie:false})).status===404)
r=await login('admin@example.com','wrong-password'); check('wrong password → 401 generic', r.status===401&&/Incorrect email or password/.test(r.json.error.message))
r=await login('nobody@example.com','whatever-pass1A'); check('unknown email → same 401', r.status===401&&/Incorrect email or password/.test(r.json.error.message))
r=await login(); check('login ok', r.status===200&&r.json.data.admin.email==='admin@example.com'&&!!csrf)
const ck=r.setCookie[0]; check('cookie is HttpOnly + SameSite + Path', /HttpOnly/i.test(ck)&&/SameSite=Lax/i.test(ck)&&/Path=\//.test(ck), ck)
check('token not exposed in body', !JSON.stringify(r.json).includes('eyJ'))
check('/me works with cookie', (await api('GET','/api/auth/me')).json.data.admin.email==='admin@example.com')
check('no password hash in responses', !JSON.stringify((await api('GET','/api/auth/me')).json).includes('passwordHash'))
check('POST without CSRF token → 403', (await api('POST','/api/admin/skills',{body:{name:'x'},csrfToken:''})).status===403)
check('POST with wrong CSRF token → 403', (await api('POST','/api/admin/skills',{body:{name:'x'},csrfToken:'bad'})).status===403)
check('POST from foreign Origin → 403', (await api('POST','/api/admin/skills',{body:{name:'x'},origin:'https://evil.example'})).status===403)
r=await api('GET','/api/public/skills',{cookie:false,origin:'https://evil.example'}); check('CORS: foreign origin not allowed', !r.headers.get('access-control-allow-origin'))
r=await api('GET','/api/public/skills',{cookie:false,origin:ORIGIN}); check('CORS: frontend origin allowed with credentials', r.headers.get('access-control-allow-origin')===ORIGIN&&r.headers.get('access-control-allow-credentials')==='true')
check('security headers present (helmet)', !!r.headers.get('x-content-type-options')&&!r.headers.get('x-powered-by'))
r=await fetch(B+'/api/public/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad json'}); const bj=await r.json(); check('malformed JSON → 400 without stack trace', r.status===400&&!JSON.stringify(bj).includes('at '))

// ---------- CRUD per module ----------
async function crudTest(label,path,publicPath,createBody,updateBody,slugCheck=true){
  let r=await api('POST',path,{body:createBody}); check(label+' create 201', r.status===201, JSON.stringify(r.json?.error))
  const rec=r.json?.data; if(!rec) return null
  const slug=rec.slug
  check(label+' appears publicly when published', (await pub(publicPath)).json.data.some(x=>(x.slug??x.id)===slug||x.id===rec.id))
  r=await api('GET',`${path}/${rec.id}`); check(label+' admin get', r.status===200)
  r=await api('PUT',`${path}/${rec.id}`,{body:updateBody}); check(label+' update 200', r.status===200, JSON.stringify(r.json?.error))
  r=await api('PATCH',`${path}/${rec.id}/publish`,{body:{published:false}}); check(label+' unpublish', r.status===200&&r.json.data.published===false)
  check(label+' hidden publicly when unpublished', !(await pub(publicPath)).json.data.some(x=>x.id===rec.id||x.id===slug))
  if(slugCheck){ check(label+' unpublished detail → 404', (await pub(`${publicPath}/${slug}`)).status===404) }
  r=await api('PATCH',`${path}/${rec.id}/publish`,{body:{published:true}}); check(label+' republish', r.json.data.published===true)
  if(slugCheck) check(label+' detail by slug works', (await pub(`${publicPath}/${slug}`)).status===200)
  r=await api('POST',path,{body:{...createBody,slug}}); check(label+' duplicate slug → 409', r.status===409, r.status)
  return rec
}
let rec
rec=await crudTest('skill','/api/admin/skills','/skills',{name:'MATLAB',category:'Programming & Analysis',level:'Basic Knowledge',summary:'s',description:'d',icon:'code',displayOrder:2,published:true},{name:'MATLAB Updated',category:'Programming & Analysis',level:'Intermediate Knowledge',icon:'code',displayOrder:2,published:true},false)
check('skill invalid level → 400', (await api('POST','/api/admin/skills',{body:{name:'x',category:'c',level:'Expert'}})).status===400)
check('skill slug auto-generated', rec?.slug==='matlab')
const projBody={title:'Test Project',category:'Chemical Engineering',status:'sample',visual:'urea',overview:'Overview text',facts:[{label:'A',value:'B'}],sections:[{id:'intro',heading:'Intro',blocks:[{type:'paragraph',text:'Hello'},{type:'list',items:['a','b']},{type:'steps',items:[{title:'S1',text:'t'}]},{type:'equations',items:[{label:'L',formula:'A+B'}]},{type:'table',headers:['H'],rows:[['c']]},{type:'note',text:'n'}]}],displayOrder:9,published:true}
rec=await crudTest('project','/api/admin/projects','/projects',projBody,{...projBody,title:'Test Project 2'})
r=await pub(`/projects/${rec.slug}`); check('project blocks round-trip', r.json.data.sections[0].blocks.length===6&&r.json.data.sections[0].blocks[3].items[0].formula==='A+B')
check('project bad block type → 400', (await api('POST','/api/admin/projects',{body:{...projBody,title:'Bad',sections:[{id:'s',heading:'H',blocks:[{type:'script',text:'x'}]}]}})).status===400)
check('project bad slug → 400', (await api('POST','/api/admin/projects',{body:{...projBody,slug:'Bad Slug!'}})).status===400)
const expBody={title:'Test Workshop',organization:'Org',category:'academic',type:'Workshop',role:'Participant',startDate:'2025-03',endDate:'2025-04',overview:'o',activities:['a1'],skillsDeveloped:['s'],displayOrder:5,published:true}
rec=await crudTest('experience','/api/admin/experiences','/experiences',expBody,{...expBody,title:'Test Workshop 2'})
check('experience category/type mismatch → 400', (await api('POST','/api/admin/experiences',{body:{...expBody,title:'Mismatch',type:'Internship'}})).status===400)
check('experience end before start → 400', (await api('POST','/api/admin/experiences',{body:{...expBody,title:'Dates',startDate:'2025-05',endDate:'2025-01'}})).status===400)
const certBody={title:'Test Cert',issuer:'NPTEL',category:'NPTEL Certifications',issueDate:'2025-04',duration:'8 weeks',topics:['t1'],skills:['s1'],fileUrl:'https://example.com/c.pdf',displayOrder:3,published:true}
rec=await crudTest('certification','/api/admin/certifications','/certifications',certBody,{...certBody,title:'Test Cert 2'})
r=await pub(`/certifications/${rec.slug}`); check('certification serialised nested file', r.json.data.file.kind==='pdf'&&r.json.data.file.url==='https://example.com/c.pdf'&&r.json.data.image===undefined)
check('certification bad url → 400', (await api('POST','/api/admin/certifications',{body:{...certBody,title:'Bad',fileUrl:'javascript:alert(1)'}})).status===400)
const achBody={title:'Test Award',category:'Competition Prizes',award:'First Prize',event:'Event',organizer:'Org',date:'2025-02-14',overview:'o',team:{name:'Team X',members:['A','B']},images:[],displayOrder:4,published:true}
rec=await crudTest('achievement','/api/admin/achievements','/achievements',achBody,{...achBody,title:'Test Award 2'})
r=await pub(`/achievements/${rec.slug}`); check('achievement team preserved', r.json.data.team.members.length===2&&r.json.data.award==='First Prize')

// ---------- resume rules ----------
const rb=(t,cur,pubd)=>({title:t,fileUrl:`https://example.com/${t}.pdf`,lastUpdated:'2026-01-15',isCurrent:cur,published:pubd})
let A=(await api('POST','/api/admin/resumes',{body:rb('A',true,true)})).json.data
check('public resume = A', (await pub('/resume')).json.data?.title==='A')
let Bv=(await api('POST','/api/admin/resumes',{body:rb('B',true,true)})).json.data
let list=(await api('GET','/api/admin/resumes')).json.data
check('only one current resume', list.filter(x=>x.isCurrent).length===1&&list.find(x=>x.id===Bv.id).isCurrent)
check('public resume = B; A not exposed', (await pub('/resume')).json.data?.title==='B'&&!JSON.stringify((await pub('/resume')).json).includes('/A.pdf'))
await api('PATCH',`/api/admin/resumes/${A.id}/current`); check('set A current → public A', (await pub('/resume')).json.data?.title==='A')
await api('PATCH',`/api/admin/resumes/${A.id}/publish`,{body:{published:false}}); check('unpublish current → public null (B stays private)', (await pub('/resume')).json.data===null)
await api('PATCH',`/api/admin/resumes/${A.id}/publish`,{body:{published:true}})
check('delete live resume → 409', (await api('DELETE',`/api/admin/resumes/${A.id}`)).status===409)
check('delete old private version ok', (await api('DELETE',`/api/admin/resumes/${Bv.id}`)).status===200)
check('resume non-http url → 400', (await api('POST','/api/admin/resumes',{body:{...rb('X',false,false),fileUrl:'file:///etc/passwd'}})).status===400)
await api('PATCH',`/api/admin/resumes/${A.id}/publish`,{body:{published:false}}); await api('DELETE',`/api/admin/resumes/${A.id}`)

// ---------- contact details ----------
r=await api('PUT','/api/admin/contact-info',{body:{email:'me@example.com',phone:'+91 98765 43210',location:'Tirunelveli',availability:'Open to internships'}}); check('contact-info saved', r.status===200)
r=await pub('/contact-info'); check('public contact-info reflects DB', r.json.data.contactInfo.email==='me@example.com'&&r.json.data.contactInfo.availability==='Open to internships')
check('contact-info bad email → 400', (await api('PUT','/api/admin/contact-info',{body:{email:'nope'}})).status===400)
const links=(await api('GET','/api/admin/social-links')).json.data; check('2 seeded social links (hidden: no url)', links.length===2)
r=await api('PUT',`/api/admin/social-links/${links[0].id}`,{body:{platform:'linkedin',label:'LinkedIn',url:'https://www.linkedin.com/in/demo',displayOrder:1,published:true}}); check('social link url saved', r.status===200)
check('social link js: url → 400', (await api('PUT',`/api/admin/social-links/${links[1].id}`,{body:{platform:'github',label:'GitHub',url:'javascript:alert(1)'}})).status===400)
r=await pub('/contact-info'); check('only configured social links public', r.json.data.socialLinks.length===1&&r.json.data.socialLinks[0].platform==='linkedin')

// ---------- uploads ----------
r=await upload(png,'My Photo!.png','image','image/png','projects'); check('image upload 201', r.status===201&&r.json.data.resourceType==='image'&&r.json.data.mimeType==='image/png', JSON.stringify(r.json?.error))
const img=r.json.data; check('safe filename (no spaces/specials)', /^my-photo-[0-9a-f]{8}$/.test(img.publicId.split('/').pop()), img.publicId)
check('uploaded file retrievable', (await fetch(img.url)).status===200)
r=await upload(Buffer.from('<?php echo 1; ?> not an image at all, plain text...'),'evil.png','image','image/png'); check('fake png (text content) rejected', r.status===400)
r=await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),'x.svg','image','image/svg+xml'); check('svg rejected', r.status===400)
r=await upload(pdf,'cert.pdf','image','application/pdf'); check('pdf as image category rejected', r.status===400)
r=await upload(pdf,'Resume 2026.pdf','resume','application/pdf','resume'); check('pdf resume upload ok (raw)', r.status===201&&r.json.data.resourceType==='raw'&&r.json.data.publicId.endsWith('.pdf'), JSON.stringify(r.json?.error))
const pdfAsset=r.json.data
r=await upload(Buffer.concat([png,Buffer.alloc(6*1024*1024)]),'big.png','image','image/png'); check('oversize image (6MB) rejected', r.status===400, r.status)
r=await upload(png,'a.png','resume','image/png'); check('image as resume rejected', r.status===400)
r=await upload(png,'a.png','nonsense','image/png'); check('unknown category rejected', r.status===400)
// attach to an experience, then remove from it → orphan cleanup
const withImg=await api('POST','/api/admin/experiences',{body:{...expBody,title:'With Image',images:[{src:img.url,alt:'x'}],documents:[]}}); const wi=withImg.json.data
check('delete referenced upload → 409', (await api('DELETE',`/api/admin/uploads/${img.id}`)).status===409)
await api('PUT',`/api/admin/experiences/${wi.id}`,{body:{...expBody,title:'With Image',images:[],documents:[]}})
check('orphaned asset removed from storage after update', (await fetch(img.url)).status===404)
const db=(await api('DELETE',`/api/admin/uploads/${img.id}`)); check('asset record gone → 404 on delete', db.status===404)
await api('DELETE',`/api/admin/experiences/${wi.id}`)
check('unreferenced upload can be deleted', (await api('DELETE',`/api/admin/uploads/${pdfAsset.id}`)).status===200&&(await fetch(pdfAsset.url)).status===404)

// ---------- contact messages ----------
const msg={name:'Visitor One',email:'visitor@example.com',subject:'Hello there',message:'This is a <b>test</b> message from a visitor.'}
r=await api('POST','/api/public/contact',{body:msg,cookie:false,origin:null}); check('valid message → 201', r.status===201&&r.json.data.received===true, JSON.stringify(r.json))
check('invalid email → 400', (await api('POST','/api/public/contact',{body:{...msg,email:'bad'},cookie:false,origin:null})).status===400)
check('short message → 400', (await api('POST','/api/public/contact',{body:{...msg,message:'short'},cookie:false,origin:null})).status===400)
check('missing name → 400', (await api('POST','/api/public/contact',{body:{...msg,name:''},cookie:false,origin:null})).status===400)
r=await api('POST','/api/public/contact',{body:{...msg,subject:'BOT SPAM',website:'http://spam.example'},cookie:false,origin:null}); check('honeypot filled → neutral 200', r.status===200)
let msgs=(await api('GET','/api/admin/messages')).json.data
check('exactly 1 message stored (honeypot not stored)', msgs.length===1&&!msgs.some(m=>m.subject==='BOT SPAM'))
check('message sanitised (tags stripped)', msgs[0].message==='This is a test message from a visitor.', msgs[0].message)
check('new message unread', msgs[0].read===false&&(await api('GET','/api/admin/dashboard')).json.data.messages.unread===1)
r=await api('PATCH',`/api/admin/messages/${msgs[0].id}/read`,{body:{read:true}}); check('mark read', r.json.data.read===true&&(await api('GET','/api/admin/dashboard')).json.data.messages.unread===0)
r=await api('PATCH',`/api/admin/messages/${msgs[0].id}/read`,{body:{read:false}}); check('mark unread', r.json.data.read===false)
check('open single message', (await api('GET',`/api/admin/messages/${msgs[0].id}`)).json.data.email==='visitor@example.com')
check('public cannot read messages', (await api('GET','/api/admin/messages',{cookie:false})).status===401)
check('delete message', (await api('DELETE',`/api/admin/messages/${msgs[0].id}`)).status===200&&(await api('GET','/api/admin/messages')).json.data.length===0)

// ---------- dashboard ----------
r=await api('GET','/api/admin/dashboard'); const d=r.json.data
const dbSkills=(await api('GET','/api/admin/skills')).json.data
check('dashboard counts are real', d.counts.skills.total===dbSkills.length&&d.counts.projects.total>=4&&d.counts.experiences.total>=2&&d.resume.status==='none', JSON.stringify(d.counts))
check('dashboard has recent activity', d.activity.length>0&&typeof d.activity[0].summary==='string')

// ---------- settings, logout, rate limits ----------
check('change password: wrong current → 403', (await api('POST','/api/admin/settings/password',{body:{currentPassword:'nope',newPassword:'NewStr0ngPassw0rd'}})).status===403)
check('change password: weak new → 400', (await api('POST','/api/admin/settings/password',{body:{currentPassword:ADMIN_PASSWORD,newPassword:'weak'}})).status===400)
check('change password ok', (await api('POST','/api/admin/settings/password',{body:{currentPassword:ADMIN_PASSWORD,newPassword:'NewStr0ngPassw0rd'}})).status===200)
r=await api('POST','/api/auth/logout'); check('logout clears cookie', r.status===200&&/pf_session=;/.test(r.setCookie.join(';')))
jar=''; check('after logout /me → 401', (await api('GET','/api/auth/me')).status===401)
check('old password rejected', (await login(ADMIN_EMAIL,ADMIN_PASSWORD)).status===401)
check('new password works', (await login('admin@example.com','NewStr0ngPassw0rd')).status===200)
let limited=0; for(let i=0;i<10;i++){ const x=await login('admin@example.com','bad-pass-'+i); if(x.status===429) limited++ }
check('login rate limiting kicks in (429)', limited>0, 'limited='+limited)
let c429=0; for(let i=0;i<7;i++){ const x=await api('POST','/api/public/contact',{body:msg,cookie:false,origin:null}); if(x.status===429) c429++ }
check('contact rate limiting kicks in (429)', c429>0, 'c429='+c429)

console.log(`\nPASS ${pass}  FAIL ${fail}`); if(fail) console.log('FAILURES:\n - '+failures.join('\n - '))
