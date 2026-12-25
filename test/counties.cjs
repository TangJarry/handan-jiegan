const {chromium}=require('playwright'), assert=require('node:assert/strict'),url=require('node:url').pathToFileURL(require('path').resolve('index.html')).href;
const towns=require('../data/towns.json');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1440,height:950}}),errors=[];
 p.on('pageerror',e=>{errors.push(e);console.log(e.message,e.stack.slice(0,240))});
 p.setDefaultTimeout(4000);
 await p.goto(url);
 const save=async filename=>{await p.waitForTimeout(520);await p.screenshot({animations:'disabled',path:'test/'+filename+'.png'})};
 const click=s=>p.locator(s+':visible').first().click(),go=a=>click('[data-go="'+a+'"]'),val=s=>p.locator(s).first().innerText(),loc=code=>p.selectOption('#loc',String(code));
 await p.waitForTimeout(350);await p.mouse.click(747,570);await p.mouse.move(15,121);
 await p.waitForSelector('.county-map');
 assert.equal(await p.locator('#loc').inputValue(),'130425');
 await save('county');
 await p.screenshot({animations:'disabled',path:'county-preview.png',fullPage:true});
 console.log((await val('.town-rank .rank-body')).replaceAll('\n',' ').slice(0,280));
 assert.equal(await p.locator('.county-workspace').count(),1);
 if(process.argv.includes('--preview')){await loc(130403);await save('urban');await loc(130425);await p.setViewportSize({width:390,height:844});await save('phone-county');return}
 for(const [key,word] of [['request','吨'],['gap','吨'],['people','户'],['high','批'],['rate','%']]){
  await go('metric:'+key);
  const readout=await p.locator('#atlas').getAttribute('aria-label');
  assert.equal(readout.split('。')[1].split('，').length,20);assert.ok(readout.includes('大街镇 ')&&readout.includes(word));
  if(key==='request')await save('reported')
 }
 await p.mouse.move(492,465);await p.waitForTimeout(120);assert.match(await val('#tip'),/大街镇/);
 await p.mouse.click(492,465);await p.mouse.move(13,120);
 assert.equal(await val('.focus-title strong'),'大街镇');
 assert.equal(await p.locator('#town').inputValue(),String(towns[130425].find(t=>t.name==='大街镇').code));
 await save('town');
 const name=await val('.focus-title strong');
 await go('expandMap');await p.waitForSelector('.enlarged');await go('map:in');
 await p.mouse.move(620,550);await p.keyboard.down('Shift');await p.mouse.down();await p.mouse.move(715,600);await p.mouse.up();await p.keyboard.up('Shift');
 await go('map:home');await go('map:flat');await go('map:solid');await go('map:home');await p.keyboard.press('Escape');
 assert.equal(await p.locator('.enlarged').count(),0);
 await go('nav:2');assert.equal(await p.locator('#town option:checked').innerText(),name);assert.match(await val('#results'),/所在村庄/);
 await go('nav:4');assert.ok((await val('.predictGrid')).includes(name));
 await go('nav:0');
 await go('local');await save('villages');const n=+(await val('#sheet tbody tr td:nth-child(2)'));await click('#sheet tbody tr');assert.equal(await p.locator('#results tbody tr').count(),n);
 await go('nav:0');await go('town:0');
 await go('ranking');assert.equal(await p.locator('#sheet tbody tr').count(),20);await click('#sheet tbody tr');await go('town:0');
 for(const [code,parts] of Object.entries(towns)){
  await loc(code);await p.waitForTimeout(140);
  assert.equal(await p.locator('#town option').count(),parts.length+1);
  assert.equal(await p.locator('.rank-body .rline').count(),parts.length);
  assert.equal(await p.locator('.geonote').innerText(),'乡镇边界示意 · '+parts.filter(d=>d.rings).length+'/'+parts.length);
  const readout=await p.locator('#atlas').getAttribute('aria-label');
  for(const part of parts.filter(t=>t.rings))assert.ok(readout.includes(part.name+' '));
  const extra=parts.find(x=>!x.rings);
  if(extra){await p.selectOption('#town',String(extra.code));assert.ok((await val('.focus-info')).includes('暂无对应边界'))}
 }
 await loc(130403);await save('urban');
 await loc(130426);await save('shexian');
 await loc(130481);await save('wuan');
 await loc(130425);await p.setViewportSize({width:390,height:844});await save('phone-county');
 await click('.town-rank .rank-body button');await save('phone-town');
 await click('.quick-town');assert.match(await val('.sheethead'),/监测明细/);await go('close');
 
 await go('region:0');assert.equal(await p.locator('.county-workspace').count(),0);
 await p.goto(new URL('county.html',url).href);await p.waitForSelector('.county-workspace');
 assert.equal(await p.locator('#loc').inputValue(),'130425');
 await go('screen');assert.equal(await p.locator('.kpis').count(),1);await go('screen');
 assert.equal(await p.locator('.county-workspace').count(),1);
 if(errors.length)throw errors[0];console.log('Passed: 18 counties, 240 labels, 5 metrics, report filters and direct county entry')
 }finally{await browser.close()}
})()
