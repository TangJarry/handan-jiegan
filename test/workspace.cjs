const {chromium}=require('playwright'),assert=require('node:assert/strict');
const pageURL=file=>require('node:url').pathToFileURL(require('node:path').resolve(file+'.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
  p.on('pageerror',e=>{errors.push(e);console.error(e.message)});
  p.setDefaultTimeout(4200);
  const click=s=>p.locator(s+':visible').first().click();
  const go=k=>click('[data-go="'+k+'"]'),scope=()=>p.locator('#loc').inputValue();
  const shot=async file=>{
   await p.mouse.move(1,1);await p.waitForTimeout(430);await p.screenshot({animations:'disabled',path:file+'.png'});
  };
  const responsive=async ()=>{
   const layout=await p.evaluate(()=>{
    const controls=Array.from(document.querySelectorAll('.toolbar .select,.toolbar button')).filter(el=>el.offsetWidth);
    const hit=controls.filter(el=>{
     const r=el.getBoundingClientRect();
     return r.right>innerWidth+1||!el.contains(document.elementFromPoint(r.right-4,r.top+12));
    });
    return {overflow:document.documentElement.scrollWidth-innerWidth,overlap:hit.map(e=>e.textContent.slice(0,8))};
   });
   assert.deepEqual(layout,{overflow:0,overlap:[]});
  };
  await p.goto(pageURL('monitor'));
  await p.waitForSelector('.county-workspace #atlas');
  await shot('monitor-preview');
  assert.match(await p.locator('#atlas').getAttribute('aria-label'),/邯郸市区县地图/);
  assert.equal(await p.locator('.rank-body .rline').count(),18);
  await go('metric:gap');
  assert.match(await p.locator('#atlas').getAttribute('aria-label'),/待核查量.*吨/);
  await click('.town-rank [data-code="130425"]');
  assert.equal(await scope(),'130425');
  assert.match(await p.locator('#atlas').getAttribute('aria-label'),/大名县乡镇地图，待核查量/);
  await go('region:0');assert.equal(await scope(),'0');
  assert.match(await p.locator('#atlas').getAttribute('aria-label'),/邯郸市区县地图，待核查量/);
  await p.keyboard.press('Escape');await p.waitForSelector('.kpis');
  await p.goto(pageURL('index'));
  await click('.screen-switch');await p.waitForSelector('.county-workspace');
  await click('.screen-switch');await p.waitForSelector('.kpis');
  await p.keyboard.press('Control+k');await p.fill('#lookup','zzzzz9999999');
  assert.match(await p.locator('#lookup-results').innerText(),/没有匹配/);
  await p.fill('#lookup','马');await shot('test/lookup');
  const id=await p.locator('.lookup-row small').first().innerText();
  await p.fill('#lookup',id);await p.keyboard.press('Enter');
  assert.match(await p.locator('.sheethead').innerText(),/农户详情/);
  assert.ok((await p.locator('#sheet').innerText()).includes(id));
  await p.keyboard.press('Escape');await click('.bell-tool');
  await p.waitForSelector('#caseResults tbody tr');
  await go('nav:3');await go('filter:0');
  await p.waitForSelector('.choice.picked[data-go="filter:0"]');
  assert.equal(await p.locator('.rail-list button').count(),19);
  await go('nav:1');await click('.rail-list [data-go="region:130425"]');
  assert.equal(await scope(),'130425');assert.match(await p.locator('.rail-active').innerText(),/大名县/);
  await click('.rail-fold');assert.equal(await p.locator('.area-rail').count(),0);
  await click('.show-rail');assert.equal(await scope(),'130425');
  await click('.screen-switch');assert.equal(await p.locator('.focus-title strong').innerText(),'大名县');
  await click('.brand');assert.equal(await scope(),'0');
  for(const width of [390,360,768,1024,1280]){
   await p.setViewportSize({width,height:844});await p.evaluate(()=>window.scrollTo(0,0));
   await responsive();await go('screen');await responsive();
   if(width===390)await shot('test/phone-screen');
   await p.selectOption('#loc','130425');await responsive();
   for(let i=1;i<=4;i++){
    await go('nav:'+i);await responsive();
   }
   await go('home');
  }
  if(errors.length)throw errors[0];
  console.log('Passed: regional rail, lookups, shortcut, notifications, full city view and responsive controls.');
 } finally {await browser.close()}
})()
