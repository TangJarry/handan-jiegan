const {chromium}=require('playwright'), url=require('node:url').pathToFileURL(require('path').resolve('index.html')).href;
(async()=>{
const assert=require('node:assert/strict');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
try{
 const p=await browser.newPage({viewport:{width:1440,height:955}}),errors=[];
 p.on("pageerror",e=>{errors.push(e);console.log(e.message,e.stack.slice(0,240))});
 await p.goto(url);
 const save=async filename=>{await p.waitForTimeout(500);await p.screenshot({animations:'disabled',path:"test/"+filename+".png"})};
 await save('screen');
 await p.screenshot({animations:'disabled',path:'preview.png',fullPage:true});
 if(errors.length)throw errors[0];
 p.setDefaultTimeout(3500);
 const click=s=>p.locator(s).first().click(),val=s=>p.locator(s).first().innerText(),go=a=>click('[data-go="'+a+'"]'),close=()=>go('close');
 const size=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(150)};
 const move=async(x,y)=>p.mouse.move(x,y);
 await move(747,570);await p.waitForTimeout(150);
 assert.match(await val('#tip'),/大名县/);
 await p.mouse.click(747,570);
 assert.equal(await p.locator('#loc').inputValue(),'130425');
 await save('area'); await go('region:0');
 await go('map:flat');await go('map:in');await go('map:out');await go('map:solid');
 await move(440,460);await p.mouse.down();await move(520,500);await p.mouse.up();await go('map:home');
 await go('ranking');assert.equal(await p.locator('#sheet tbody tr').count(),18);await close();
 await go('rules');await click('#sheet [data-go="balance"]');await close();
 await click('.latest tbody tr');await save('proof'); await go('sub:1'); await go('sub:3');await save('trace');await close();
 await go('nav:1');
 await p.fill('#search','HD100003');assert.equal(await p.locator('#results tbody tr').count(),1);
 await click('#results tbody tr');await go('sub:0');await close();
 await p.fill('#search','abc333');assert.equal(await p.locator('#results tbody tr').count(),0);
 await click('.empty button');await go('page:2');await save('list');
 await go('nav:2');await p.selectOption('#filter','3');
 await click('#results tbody tr');await click('.related button');await go('sub:2'); await close();
 await p.selectOption('#filter','1');await p.selectOption('#kind','1');await p.selectOption('#sort','pending');
 await go('nav:3'); await go('filter:0');await save('risk');
 await click('#results tbody tr');await close();await go('nav:4');
 const baseline=await val('.pred .minis');await click('.predictGrid .card:last-child tbody tr');assert.match(await val('#sheet'),/收割窗口/);await close();await go('mode:1');assert.notEqual(baseline,await val('.pred .minis'));
 await go('period:30');await save('pred'); await go('model');await close();
 const dl=p.waitForEvent('download');await go('export');const file=await dl;
 console.log('CSV',file.suggestedFilename());
 await go('nav:0');await p.selectOption('#season','1');await size(1280,800);await save('autumn');
 await go('data');const json=p.waitForEvent('download');await go('template');
 const source=JSON.parse(require('node:fs').readFileSync(await (await json).path(),'utf8'));
 source.batches=source.batches.slice(0,3).map(r=>({...r,transferFrom:undefined}));
 await p.setInputFiles('#loader',{name:'u.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});
 await p.waitForSelector('#sheet',{state:'hidden'});assert.match(await val('.demo'),/本地/);
 // Local file handle stub lets us test polling and compare two revisions without opening OS dialogs.
 await p.evaluate(source=>{
    window.sample=source;
    window.showOpenFilePicker=async()=>[{getFile:async()=>new File([JSON.stringify(window.sample)],'data.json',{type:'application/json',lastModified:window.sample.batches[0].stock+1000})}];
    const interval=window.setInterval;
    window.setInterval=(callback,ms)=>{if(ms===15000)window.tick=callback;return interval(callback,ms)}
 },source);
 await go('data');await go('watch');await p.waitForSelector('#sheet',{state:'hidden'});
 assert.match(await val('.demo'),/自动更新/);
 await p.evaluate(async()=>{window.sample.asOf=window.sample.asOf.slice(0,-2)+'55'; window.sample.batches[0].stock+=200;await window.tick()});
 assert.match(await val('.stamp'),/16:55/);
 await go('nav:2');await p.fill('#search',source.batches[0].batch);
 await click('#results tbody tr');assert.match(await val('#sheet'),/快照变化/);await close();
 await go('data');await go('demo');
 await go('nav:2');await p.selectOption('#filter','5');await click('#results tbody tr');assert.match(await val('#sheet'),/尚未上报/);await close();
 await go('nav:0');await p.waitForSelector('#toast',{state:'hidden',timeout:4500});
 await size(390,844);await save('mobile');
 await go('nav:2');await click('#results tbody tr');await save('mobile-detail');await close();
 await go('nav:4');await save('mobile-pred');
 await go('nav:0'); await size(1920,1080);await save('full');
 if(errors.length)throw errors[0];console.log('All tests passed');
}finally{await browser.close()}
})()
