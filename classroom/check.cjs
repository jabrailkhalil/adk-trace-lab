const { chromium }=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const path=require('node:path'),assert=require('node:assert/strict');
const html=require('node:url').pathToFileURL(path.join(__dirname,'../dist/classroom/index.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,chromiumSandbox:true,args:['--disable-background-networking']});
 const errors=[],net=[];
 const answers=[1,0,2,1,2];
 const counts=[0,13,19,18,0];
 const expectedTraces=[0,11,14,12,0];
 const stats={widths:[],checks:0,negatives:0,unprompted:0,history:0};
 const freeText='<strong>Transaction</strong> is missing. '+ 'a'.repeat(320);
 try{
  for(const w of [320,390,768,1280]){
   const ctx=await browser.newContext({viewport:{width:w,height:870},offline:true});
   await ctx.route('**/*',r=>{if(r.request().url()===html)return r.continue();net.push(r.request().url());return r.abort()});
   const pg=await ctx.newPage();pg.on('pageerror',e=>errors.push(String(e)));pg.setDefaultTimeout(3000);
   await pg.goto(html);
   const q=s=>pg.locator(s);
   const byline='Jabrail (Dzhabrail) Khalilov';
   assert.equal(await q('meta[name=author]').getAttribute('content'),byline);
   assert.equal(await q('header a[href="https://github.com/jabrailkhalil"]').textContent(),byline);
   async function fits(){
    const result=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
    assert.deepEqual(result,[w,w]);
   }
   await fits();
   assert.equal(await q('#tabs button').count(),5);
   await q('#check').click();assert.match(await q('#error').innerText(),/Choose one/);
   assert.equal(await q('#reveal').count(),0);
   for(let i=0;i<answers.length;i++){
    await q('#tabs button').nth(i).click();
    assert.equal(await q('.row').count(),counts[i]);
    assert.equal(await q('.row em').count(),0);
    await fits();
    if(i===4){
      assert.equal(await q('input').count(),0);
      assert.doesNotMatch(await q('#stage').innerText(),/Inspect the whole conversation/);
      await q('#first').fill('   ');await q('#commit').click();
      assert.match(await q('#error').innerText(),/first answer/);
      assert.equal(await q('input').count(),0);
      await q('#first').fill(freeText);
      await q('#tabs button').nth(1).click();await q('#tabs button').nth(4).click();
      assert.equal(await q('#first').inputValue(),freeText);
      await q('#commit').click();
      assert.equal(await q('#initial').textContent(),freeText);
      assert.equal(await q('#initial strong').count(),0);
      assert.equal(await q('#why').inputValue(),freeText);
      assert.equal(await q('input').count(),3);
      await fits();stats.unprompted++;
    }
    await q('input').nth((answers[i]+1)%3).check();
    await q('#why').fill('   ');await q('#check').click();
    assert.equal(await q('#reveal').count(),0);
    await q('#why').fill('<svg onload="throw 1"></svg> test');
    await q('#check').click();assert.match(await q('#reveal h3').innerText(),/again/);
    assert.equal(await q('#why').isEditable(),false);
    stats.negatives++;
    await q('#again').click();
    assert.equal(await q('input:checked').count(),0);
    assert.equal(await q('#reveal').count(),0);
    await q('input').nth(answers[i]).check();
    if(i===4)assert.equal(await q('#initial').textContent(),freeText);
    await q('#why').fill('A different reason for '+i); await q('#check').click();
    assert.match(await q('#reveal h3').innerText(),/matches/);
    assert.equal(await q('.row em').count(),counts[i]);
    assert.equal(await q('.row em').filter({hasText:'In trace'}).count(),expectedTraces[i]);
    if(i===1){assert.match(await q('article').nth(0).innerText(),/timeout/);assert.match(await q('article').nth(1).innerText(),/Errors 0/)}
    if(i===2){assert.match(await q('article').nth(0).innerText(),/Turn readiness no → no/);assert.match(await q('article').nth(1).innerText(),/Loop yes/)}
    if(i===3){assert.match(await q('article').nth(0).innerText(),/Turn readiness no → yes/);assert.match(await q('article').nth(1).innerText(),/Turn readiness yes → yes/)}
    await fits();stats.checks++;
    if(i!==4)await q('#next').click();
   }
   assert.match(await q('.k').innerText(),/5 OF 5/);
   await q('#tabs button').nth(2).click();
   assert.equal(await q('#why').inputValue(),'A different reason for 2');
   assert.equal(await q('svg').count(),0);
   await q('#tabs button').nth(4).click();
   assert.equal(await q('#initial').textContent(),freeText);
   await pg.reload();
   await q('#tabs button').nth(4).click();
   assert.equal(await q('#first').inputValue(),'');
   assert.equal(await q('input').count(),0);
   // A fresh document must not restore the refund answer on the train question.
   await pg.keyboard.press('Tab');
   await pg.keyboard.type('Check the payment receipt.');
   await pg.keyboard.press('Tab');
   await pg.keyboard.press('Enter');
   await pg.keyboard.press('ArrowDown');
   assert.equal(await q('input:checked').inputValue(),'1');
   await pg.goto('about:blank');
   await pg.goBack();
   assert.equal(await q('#heading').innerText(),'A good answer?');
   assert.equal(await q('#why').inputValue(),'');
   assert.equal(await q('input:checked').count(),0);
   await q('#check').click();
   assert.match(await q('#error').innerText(),/Choose one/);
   stats.history++;
   stats.widths.push(w);
   await ctx.close();
  }
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({...stats,errors,requests:net}));
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
