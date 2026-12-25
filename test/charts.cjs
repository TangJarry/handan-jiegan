const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:955}}),errors=[];
 page.setDefaultTimeout(4000);
 page.on('pageerror',error=>{errors.push(error);console.log(error.message)});
 const q=s=>page.locator(s),click=s=>q(s+':visible').first().click(),go=k=>click('button[data-go="'+k+'"]');
 const read=s=>q(s).first().innerText();
 const number=async s=>Number((await read(s)).replaceAll(',','').match(/[0-9.]+/)[0]);
 const count=()=>number('#count');
 const snap=async (s,name)=>{
  await page.mouse.move(1,1);await page.waitForTimeout(200);
  await q(s).first().screenshot({path:'test/'+name+'.png',animations:'disabled'});
 };
 const preview=async name=>{await page.mouse.move(3,3);await page.waitForTimeout(160);await page.screenshot({animations:'disabled',path:name+'-preview.png'})};
 await page.goto(url);
 await page.waitForSelector('.daily');
 await snap('.daily','flow-chart');
 await go('days:30');assert.equal(await q('.daily .line-cell').count(),30);
 // The demo's full harvest season is inside this 30-day window.
 const seriesTotals=await q('.daily .line-cell').evaluateAll(cols=>[0,1,2].map(i=>cols.reduce((total,cell)=>total+parseFloat(cell.querySelectorAll('.plot-tip b')[i].textContent.replaceAll(',','')),0)));
 for(const [i,value] of seriesTotals.entries()){
  const kpi=await number('.kpi:nth-child('+(i+2)+') .k-num');
  assert.ok(Math.abs(kpi-value)<.21,'Daily series differs from KPI '+kpi+' vs '+value)
 }
 await q('.daily .line-cell').nth(5).hover();
 assert.match(await read('.daily .line-cell:nth-child(6) .plot-tip'),/已核实/);
 await go('days:7');assert.equal(await q('.daily .line-cell').count(),7);
 await go('nav:1');await preview('farmers');
 const verifyPie=async()=>{
  const total=await number('.pie b');
  assert.equal((await q('.pie-options b').allInnerTexts()).reduce((n,v)=>n+Number(v.replaceAll(',','')),0),total);
  assert.equal(total,await count());
  const first=await number('.pie-option b');await click('.pie-option');
  assert.equal(await count(),first);await click('.pie-option.selected');assert.equal(await count(),total)
 };
 await verifyPie();
 await click('#results tbody tr');assert.equal(await q('#sheet .composition').count(),2);
 await go('sub:1');await snap('#sheet','balance-visual');
 assert.equal(await q('#sheet .composition').count(),2);
 await go('sub:3');assert.ok(await q('#sheet .compare .share-bar').count()>=6);await go('close');
 await click('.bar-group');assert.notEqual(await q('#loc').inputValue(),'0');
 await click('.bar-group');assert.notEqual(await q('#town').inputValue(),'0');
 const village=await q('.bar-group').first().getAttribute('data-village');
 await click('.bar-group');assert.equal(await q('#search').inputValue(),village);
 await q('#search').fill('zzzz0000xxxxx');
 assert.equal(await count(),0);assert.equal(await number('.pie b'),0);
 assert.doesNotMatch(await read('#list-charts'),/NaN|Infinity/);
 await go('home');await go('nav:2');await preview('reports');await verifyPie();
 await click('.channel-stack');assert.equal(await q('#kind').inputValue(),'0');
 assert.equal(await number('.pie b'),await count());await click('.channel-stack.selected');
 await go('filter:5');assert.match(await read('.channel-graph'),/尚无处理方式/);
 await go('nav:3');await preview('warnings');
 const n=await number('.choice b');await click('.choice');assert.equal(n,await count());
 assert.equal(await q('.stacked .bar-group').count(),8);
 await go('chartToggle');assert.equal(await q('#list-charts').isVisible(),false);await go('chartToggle');
 await go('nav:4');await snap('.scenarios','scenarios');
 for(const k of [0,1,2]){
  await click('.scenario-totals [data-go="mode:'+k+'"]');
  assert.equal(await number('.pred .minis>div:nth-child(3) b'),await number('.scenario-totals [aria-pressed=true] b'))
 }
 await page.screenshot({animations:'disabled',path:'forecast-preview.png',fullPage:true});
 await go('period:30');assert.equal(await q('.scenarios .line-cell').count(),30);
 await click('.predictGrid>.card:last-child tbody tr');await snap('#sheet','met');await go('close');
 for (const width of [390,768,1280]){
  await page.setViewportSize({width,height:844});
  for (let i=0;i<=4;i++){
   await go('nav:'+i);
   if(width===390)await snap(['.daily','#list-charts','#list-charts','.chart-zone','.scenarios'][i],'phone-chart'+i);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.equal(await page.evaluate(()=>Array.from(document.querySelectorAll('.graph')).some(e=>/NaN|Infinity|undefined/.test(e.innerText))),false)
  }
 }
 if(errors.length)throw errors[0];
 console.log('Passed: daily series, chart drill-down, filter totals, empty state, all forecast scenarios, mobile layouts');
 }finally{await browser.close()}
})()
