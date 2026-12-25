const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:955},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e);console.error(e.message,e.stack?.slice(0,130))});
 p.setDefaultTimeout(5000);
 const q=s=>p.locator(s),click=s=>q(s+':visible').first().click(),go=a=>click('[data-go="'+a+'"]');
 const read=s=>q(s).first().innerText(),shot=async file=>{await p.mouse.move(1,1);await p.screenshot({path:file+'.png',animations:'disabled'})};
 const upload=async name=>{await click('.demo');await p.setInputFiles('#loader','examples/'+name+'.json');await q('#sheet').waitFor({state:'hidden'})};
 await p.goto(url);
 await go('track:family');await q('#caseResults').waitFor();await shot('tracking-preview');
 await click('#caseResults tbody tr');assert.match(await read('#sheet'),/首次预警/);await go('close');
 await go('track:all');await go('phase:closed');await click('#caseResults tbody tr');assert.match(await read('#sheet'),/自动销号/);await go('close');
 await go('nav:4');await go('track:harvest');await click('#caseResults tbody tr');assert.match(await read('#sheet'),/预计收割/);await go('close');
 await go('home');await go('reportScope:multi');await click('#results tbody tr');
 assert.match(await read('#sheet'),/本批处理明细/);await click('#sheet .dense tbody tr:nth-child(2)');await shot('test/multichannel');await go('close');
 const emptyFarm={...require('../examples/01-open.json'),sourceId:'FIELD-ONLY',batches:[]};
 await click('.demo');await p.setInputFiles('#loader',{name:'field-only.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(emptyFarm))});
 await q('#sheet').waitFor({state:'hidden'});await click('.bell-tool');assert.equal(await q('#caseResults tbody tr').count(),1);
 await go('nav:1');assert.match(await read('#results'),/收割逾期/);
 assert.equal((await q('.pie-options b').allInnerTexts()).reduce((n,v)=>n+Number(v),0),1);
 await click('#results tbody tr');assert.match(await read('#sheet'),/逾期 4 天/);await go('close');
 await upload('01-open');await click('.bell-tool');assert.equal(await q('#caseResults tbody tr').count(),3);
 await p.fill('#caseSearch','TEST-01');await go('caseType:family');assert.equal(await q('#caseResults tbody tr').count(),1);
 await go('nav:1');assert.match(await read('#results'),/累计超限/);
 await click('#results tbody tr');assert.match(await read('#sheet'),/8\.000 吨/);await click('#sheet [data-go^="case:"]');assert.match(await read('#sheet'),/首次预警/);await go('close');
 await go('nav:2');assert.equal(await q('#results tbody tr').count(),3);
 const dl=p.waitForEvent('download');await go('export');assert.equal(fs.readFileSync(await (await dl).path(),'utf8').trim().split('\n').length,4);
 await upload('02-escalate');await go('nav:5');await go('phase:raised');assert.equal(await q('#caseResults tbody tr').count(),3);
 await p.reload();await upload('03-close');await go('nav:5');assert.equal(await q('#caseResults tbody tr').count(),0);
 await go('phase:closed');assert.equal(await q('#caseResults tbody tr').count(),3);
 const csv=p.waitForEvent('download');await go('export');assert.match(fs.readFileSync(await (await csv).path(),'utf8'),/自动销号/);
 await click('#caseResults tbody tr');const trail=await read('#sheet');assert.match(trail,/预警升级/);assert.match(trail,/自动销号/);await shot('closure-preview');await go('close');
 await click('.demo');await p.setInputFiles('#loader','examples/01-open.json');await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('较新记录'));await go('close');
 await p.reload();await go('nav:5');await shot('test/tracking');
 for(const width of [390,768,1024,1280]){
  await p.setViewportSize({width,height:844});await go('nav:5');await p.waitForTimeout(120);
  if(width===390)await shot('test/phone-tracking');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await go('nav:2');await click('.multi-filter');assert.ok(await q('#results tbody tr').count())
 }
 if(errors.length)throw errors[0];
 console.log('Passed: drill-down, report search, snapshot updates, persistence, automatic resolution, history CSV, layouts')
 }finally{await browser.close()}
})()
