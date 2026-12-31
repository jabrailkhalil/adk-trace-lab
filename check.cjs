// Browser smoke tests. No web server or external services.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const ref=JSON.parse(fs.readFileSync('reference.json'))
const url=pathToFileURL(path.resolve('dist/index.html')).href
const rows={retry:[1,0,0],no_error:[1,0,0],approval:[0,0,0],loop:[2,0,0],truncated:[1,0,1],history:[0,0,0]}
const activate=(p,q)=>p.locator(q).first().click({timeout:3500})
async function test(){
 fs.mkdirSync('check',{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,args:['--disable-gpu']})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:900},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 p.setDefaultTimeout(4000)
 const css=q=>p.locator(q),click=q=>activate(p,q),action=a=>click('[data-action="'+a+'"]')
 const close=()=>p.keyboard.press('Escape')
 const fit=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('html,body,.wrap,.timeline,.prediction,form,.actions,.summarygrid,.tablewrap,.choices>label,.case,.markrow,.payload,dialog[open]')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.clientWidth,e.scrollWidth])),[])
 const shot=async n=>{await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));await p.screenshot({path:'check/'+n+'.png',fullPage:true})}
 const answer=async values=>{
  await p.evaluate(values=>{
    values.forEach((v,j)=>document.querySelector('input[name=q'+j+'][value="'+v+'"]').click())
  },values)
  await click('#grade')
 }
 const saved=async a=>{
   const d=p.waitForEvent('download')
   await action(a)
   return JSON.parse(fs.readFileSync(await (await d).path()))
 }
 for(const [width,lang] of [[1366,'ru'],[390,'en']]){
  await p.setViewportSize({width,height:width===1366?900:840})
  await p.goto(url+'?lang='+lang)
  // Reopening a file starts at Retry, even if Truncation was visible on exit.
  await css('input[name=q0]').first().check()
  await click('[data-case="2"]')
  for(const group of ['q0','q1']) await css('input[name='+group+']').nth(1).check()
  assert.equal(await css('#answered').innerText(),'2 / 3')
  await p.goto('about:blank')
  await p.goBack()
  assert.equal(await css('[aria-current=page]').getAttribute('data-case'),'0')
  assert.equal(await css('#answered').innerText(),'0 / 3')
  assert.equal(await css('#form input:checked').count(),0)
  await p.evaluate(()=>document.fonts.ready)
  await fit()
  assert.equal(await css('html').getAttribute('lang'),lang)
  await shot('start-'+lang)
  await click('#guide');await fit();await close()
  const byline='Jabrail (Dzhabrail) Khalilov'
  assert.equal(await css('meta[name=author]').getAttribute('content'),byline)
  assert.equal(await css('footer a[href="https://github.com/jabrailkhalil"]').textContent(),byline)
  await click('#about')
  await fit()
  assert.equal(await css('#popup a[href="https://github.com/jabrailkhalil"]').textContent(),byline)
  const cite=css('#popup a[href="https://github.com/jabrailkhalil/adk-trace-lab/blob/v0.1.2/CITATION.cff"]')
  assert.equal(await cite.textContent(),lang==='ru'?'Как сослаться на практикум':'Cite this workshop')
  assert.deepEqual(await saved('dataset'),ref)
  await close()
  await click('#grade')
  assert.equal(await css('.formnote.error').count(),1)
  await css('.ev').nth(2).locator('summary').click()
  assert.equal(JSON.parse(await css('.ev[open] pre').textContent()).error_message,'timeout')
  await css('.ev').nth(2).locator('summary').click()
  for (const [name,choices] of Object.entries(rows)){
   if(['retry','approval','truncated'].includes(name)){
    await css('.case').nth(['retry','approval','truncated'].indexOf(name)).click()
   }else await action('toggle')
   const c=ref.cases[name]
   assert.equal(await css('.ev').count(),c.events.length)
   await fit()
   await action('raw');assert.deepEqual(JSON.parse(await css('#content pre').textContent()),c.events);await close()
   await answer(choices)
   assert.equal(await css('.markrow.correct').count(),3,name)
   await fit()
   const expected=[...c.v_eval_turn,c.v_eval_session[0]].map(v=>String(v.eval_ready))
   assert.deepEqual(await css('.tablewrap tbody tr:last-child td code').allTextContents(),expected)
   if(name==='approval'||name==='truncated')await shot(name+'-'+lang)
   await action('raw');assert.deepEqual(await saved('save'),{v_eval_turn:c.v_eval_turn,v_eval_session:c.v_eval_session});await close()
   await action('trace')
   assert.equal(await css('.part').count(),c.events.length)
   const kept=c.v_eval_session[0].trace.turns.flatMap(v=>v.events)
   assert.equal(await css('.part:not(.omitted)').count(),kept.length)
   const mapped=await css('.part:not(.omitted) .partjson>div:nth-child(2) pre').allTextContents()
   assert.deepEqual(mapped.map(x=>JSON.parse(x)),kept)
   await click('#retained')
   assert.equal(await css('.part:visible').count(),kept.length)
   await css('.part:visible').nth(2).locator('summary').click()
   if(name==='retry')await shot('trace-'+lang)
   await fit();await close()
   await action('rule')
   if(name==='retry'){
    await click('#include');assert.equal(JSON.parse(await css('#verdict pre').textContent()).accepted,false)
    await click('#include');assert.equal(JSON.parse(await css('#verdict pre').textContent()).accepted,true)
   }
   if(name==='truncated')assert.ok(!('session_ready' in JSON.parse(await css('#content pre').textContent())[1]))
   await fit();await close()
   await action('view');assert.equal(await css('.ev').count(),c.events.length)
   await action('view')
   if(['no_error','loop','history'].includes(name)){
    await action('compare');assert.ok(await css('tr.changed').count()>0)
    await fit();await close()
   }
  }
  await click(width===390?'.mobProgress':'.progress')
  assert.match(await css('h1').innerText(),/18 \/ 18/)
  await fit()
  const attempts=(await saved('export')).attempts
  assert.ok(attempts.length===6&&attempts.every(v=>v.score===3))
  await action('reset');await action('confirm')
  await answer([0,1,1]);assert.equal(await css('.markrow.miss').count(),3)
  await action('next');assert.equal(await css('.ev').count(),10)
  await css('fieldset').first().locator('label').first().click()
  await click(lang==='ru'?'#en':'#ru')
  assert.equal(await css(':checked').count(),1)
  await fit()
  console.log(lang,width,'all six cases, both outputs, allowlist, compare, reset, export, incorrect predictions, focus and navigation passed')
 }
 for(const width of [320,375,480,610,720,800,820,960,980,1024,1152,1280,1536]){
  await p.setViewportSize({width,height:768})
  for(const lang of ['en','ru']){
   await p.goto(url+'?lang='+lang)
   await p.evaluate(()=>document.fonts.ready)
   await fit()
   await click('[data-case="1"]')
   await fit()
   await answer([1,2,1])
   await fit()
  }
 }
 assert.deepEqual(errors,[])
 console.log('Responsive layout checks passed. No network requests or page errors.')
 const web=await browser.newPage({viewport:{width:1024,height:800},reducedMotion:'reduce'})
 web.setDefaultTimeout(4000)
 web.on('pageerror',e=>errors.push(e.message))
 const base='https://workshop.test/adk-trace-lab/'
 await web.route('**/*',route=>{
  if(route.request().url().split('?')[0]===base){
   return route.fulfill({path:'dist/index.html',contentType:'text/html; charset=utf-8'})
  }
  errors.push(route.request().url())
  return route.abort()
 })
 await web.goto(base)
 assert.equal(await web.locator('html').getAttribute('lang'),'en')
 await activate(web,'[data-case="1"]')
 await activate(web,'fieldset label')
 await activate(web,'#ru')
 assert.equal(web.url(),base+'?lang=ru&case=approval')
 assert.equal(await web.locator('input:checked').count(),1)
 await web.reload()
 assert.equal(await web.locator('input:checked').count(),0)
 assert.equal(await web.locator('html').getAttribute('lang'),'ru')
 assert.equal(await web.locator('[aria-current=page]').getAttribute('data-case'),'1')
 await activate(web,'#en')
 await activate(web,'[data-case="2"]')
 assert.equal(web.url(),base+'?case=truncated')
 await web.reload()
 assert.equal(await web.locator('[aria-current=page]').getAttribute('data-case'),'2')
 await activate(web,'#about')
 assert.deepEqual(await web.locator('.downloads a').evaluateAll(nodes=>nodes.map(node=>node.href)),
  [base+'Trace-Lab.ipynb',base+'Trace-Lab.zip'])
 for(const key of ['no_error','loop','history','unknown']){
  await web.goto(base+'?case='+key)
  assert.equal(await web.locator('[aria-current=page]').getAttribute('data-case'),'0')
  assert.equal(await web.locator('#grade').count(),1)
 }
 assert.deepEqual(errors,[])
 console.log('Routed subdirectory, language and case links, blank predictions and locked controls passed.')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1})
