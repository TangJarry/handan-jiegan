const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=file=>require('node:url').pathToFileURL(require('node:path').resolve(file+'.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:955},reducedMotion:'no-preference'});
  p.setDefaultTimeout(3500);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e);console.error(e.message)});
  const q=s=>p.locator(s).first(),go=k=>q('button[data-go="'+k+'"]:visible').click();
  const playing=async sel=>p.waitForFunction(s=>document.querySelector(s)?.getAnimations().some(a=>a.id==='chart-entrance'),sel);
  const settle=()=>p.waitForFunction(()=>!document.getAnimations().some(a=>a.id==='chart-entrance'));
  const idle=async()=>{
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   assert.equal(await p.evaluate(()=>document.getAnimations().some(a=>a.id==='chart-entrance')),false)
  };
  async function freeze(ms){
   await p.evaluate(t=>{for(const animation of document.getAnimations()){
    if(animation.id!=='chart-entrance')continue;
    animation.pause();animation.currentTime=t
   }},ms)
  }
  const read=(s,k)=>q(s).evaluate((el,key)=>getComputedStyle(el)[key],k);
  const capture=async name=>{if(process.argv.includes('--shots'))await p.screenshot({path:'test/entry-'+name+'.png'})};
  await p.goto(url('index'));
  await playing('.spark');await freeze(325);
  assert.match(await read('.daily .lineplot svg','clipPath'),/inset/);
  assert.match(await read('.bars i','transform'),/matrix/);
  const arc='.donut circle[stroke-dasharray]';
  const progress=parseFloat(await read(arc,'strokeDasharray'));
  assert.ok(progress>0&&progress<parseFloat(await q(arc).getAttribute('stroke-dasharray')));
  const initial=await q('.kpi .k-num').innerText();
  await capture('overview');
  await p.evaluate(()=>document.getAnimations().filter(a=>a.id==='chart-entrance').forEach(a=>a.play()));
  await settle();assert.equal(await read('.bars i','transform'),'none');
  assert.equal(await q('.kpi .k-num').innerText(),initial);
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
  await playing('.age-list i');await settle();
  await p.evaluate(()=>window.scrollTo(0,0));await idle();
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await idle();
  await go('nav:1');await playing('.bar-pair');await freeze(320);
  const scales=await p.locator('.bar-pair').evaluateAll(els=>els.map(el=>new DOMMatrix(getComputedStyle(el).transform).d));
  assert.ok(scales[0]<1&&scales[0]>scales[2]&&scales[2]>scales.at(-1));
  assert.ok(await q('.bar-pair').evaluate(el=>Math.abs(parseFloat(getComputedStyle(el).transformOrigin.split(' ')[1])-el.offsetHeight)<1));
  await capture('farmers');
  await q('.pie-option').click();assert.equal(await q('#filter').inputValue(),'0');await idle();
  await p.fill('#search','马');await idle();
  await go('nav:2');await playing('.channel-stack .track');
  await q('.channel-stack').click();await idle();
  await go('nav:3');await playing('.gauge circle[stroke-dasharray]');await freeze(390);await capture('risk');
  await go('nav:4');await playing('.pillar');await freeze(290);await capture('forecast');
  await p.emulateMedia({reducedMotion:'reduce'});await idle();assert.equal(await read('.pillar','transform'),'none');
  await go('nav:1');await idle();await p.goto(url('monitor'));await idle();
  await p.emulateMedia({reducedMotion:'no-preference'});await p.goto(url('county'));
  await playing('.trend-mini .lineplot svg');await settle();
  await p.setViewportSize({width:390,height:844});await p.goto(url('index'));await playing('.bars i');
  assert.equal(await read('.daily .lineplot svg','clipPath'),'none');
  await q('.daily').scrollIntoViewIfNeeded();await playing('.daily .lineplot svg');
  if(errors.length)throw errors[0];
  console.log('Passed: entrance frames, stagger, final values, scroll reveal, filters, reduced motion and mobile')
 }finally{await browser.close()}
})()
