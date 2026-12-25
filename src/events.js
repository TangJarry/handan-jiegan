let focusBefore=null,toastTimer;
let watcher=null,previous=null,priorTime='';
function stopWatch(){
 if(watcher)clearInterval(watcher.timer);
 watcher=null;
}
function acceptSnapshot(value,keep){
 if(savedBook(value).asOf>value.asOf)throw Error('该来源收获季已有较新记录，不能导入更早的快照');
 const same=season===2&&bookKey(data)===bookKey(value);
 previous=same?byBatch:null;priorTime=same?data.asOf:'';
 custom=value;season=2;
 if(!keep||!same){selection=0;townId=0;reset()}
 loadSeason();
 if(!keep||!same)go(0);else render();
 notice('已读取本地快照，共 '+num(rows.length)+' 个批次')
}
async function readFile(file){
 if(file.size>35e6)throw Error('快照文件不能超过 35 MB');
 try{return validate(JSON.parse(await file.text()))}
 catch(err){throw err instanceof SyntaxError?Error('JSON 格式错误，请对照样例检查文件'):err}
}
async function startWatch(){
 try{
  const [handle]=await window.showOpenFilePicker({multiple:false,types:[{description:'监测数据快照',accept:{'application/json':['.json']}}]});
  const file=await handle.getFile(),value=await readFile(file);
  stopWatch();
  const session={handle,stamp:file.lastModified,size:file.size,timer:setInterval(checkWatch,15000),busy:false};
  watcher=session;
  acceptSnapshot(value,false);
 }catch(err){if(err.name!=='AbortError')notice('无法跟踪文件 · '+err.message)}
}
async function checkWatch(){
 const session=watcher;
 if(!session||session.busy||season!==2||!$('#sheet').hidden||document.hidden||document.activeElement?.id==='search')return;
 session.busy=true;
 try{
   const f=await session.handle.getFile();
   if(f.lastModified===session.stamp&&f.size===session.size)return;
   const value=await readFile(f);
   if(watcher!==session||season!==2||!$('#sheet').hidden)return;
   if(value.asOf<data.asOf)throw Error('更新时间早于当前快照');
   session.stamp=f.lastModified;session.size=f.size;
   acceptSnapshot(value,true)
 }catch(err){
   if(watcher===session){stopWatch();render();notice('自动更新暂停，保留原数据 · '+err.message)}
 }finally{session.busy=false}
}
function notice(t){
 clearTimeout(toastTimer);$('#toast').textContent=t;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,3200)
}
function hideTip(){$('#tip').hidden=true}
function showMapTip(s,e){
 const el=$('#tip');
 el.innerHTML=`<div class="flex"><strong>${s.name}</strong>${badge(s.risk,riskNames[s.risk]||'暂无数据')}</div>`+kv([['监测农户',num(s.people)+' 户'],['农户上报',ton(s.request)+' 吨'],['已核实量',ton(s.confirmed)+' 吨'],['待核查量',ton(s.gap)+' 吨'],['待核查占比',s.supply?pct(s.rate):'—'],['积压预警',num(s.high)+' 批']]);
 el.hidden=false;el.style.left=(e.clientX+240>innerWidth?e.clientX-238:e.clientX+16)+'px';el.style.top=clamp(e.clientY-70,5,Math.max(5,innerHeight-el.offsetHeight-8))+'px'
}
function showSheet(title,body,wide=false){
 hideTip();hideGlint();let el=$('#sheet');
 if(el.hidden)focusBefore=document.activeElement;
 el.innerHTML=`<div class="sheethead flex"><h2>${title}</h2>${button('close',icon('X',19),'square','关闭')}</div><div class="content">${body}</div>`;
 el.className=wide?'wide':'';el.hidden=$('#mask').hidden=false;
 document.body.classList.add('lock');$('#app').inert=$('#head').inert=true;
 el.querySelector('button').focus({preventScroll:true});chartMotion.openDialog(el)
}
function closeSheet(){
 chartMotion.closeDialog();
 document.body.classList.remove('lock');$('#app').inert=$('#head').inert=false;
 $('#sheet').hidden=$('#mask').hidden=true;
 if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});focusBefore=null
}
function reset(){reportScope='';casePage=1;exactVillage=false;page=1;query='';filter=-1;kind=-1;sort=tab===3?'gap':'date'}
function go(t,f=-1,k=-1){
 closeSheet();returnToScreen=false;countyFocus=t===0&&tab!==0&&!!selection;tab=t;reset();filter=f;kind=k;render();window.scrollTo(0,0)
}
function selectRegion(code,origin){
 closeSheet();if(exactVillage)reset();
 if(selection!==code)view={tilt:33,yaw:0,zoom:1};
 if(!selection)returnToScreen=countyFocus;
 if(!countyFocus)mapMetric='rate';
 selection=code;townId=0;page=1;casePage=1;enlarged=false;
 countyFocus=tab===0&&(!!selection||returnToScreen);
 if(countyFocus&&selection)mapEntry=origin||{x:innerWidth*.48,y:innerHeight*.5};
 render();
 if(tab===0)window.scrollTo(0,0);
}
function download(content,filename,type){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=filename;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
function csv(){
 if(tab===5)return exportCases();
 const f=getList(),forecasting=tab===4,owners=tab===1;
 if(!f.length)return notice('当前范围暂无可导出的数据');
 if(tab===2)return writeCSV([['来源','时间','收获季','作物','农户','农户编号','区县','乡镇','村','批次','笔次','处理方式','上报时间','凭证','上报量(kg)','核实量(kg)','待补证(kg)','状态','核验提示'],...f.map(r=>[season===2?'本地快照':'演示数据',data.asOf,data.season,data.crop,r.name,r.id,district(r.code),r.town,r.village,r.batch,r.position+1,channels[r.kind]||'未上报',r.time,r.proof,r.request,r.confirmed,r.pending,states[r.state],r.notes.join('、')])]);
 const headers=['数据源','截至时间','收获季','作物','农户姓名','农户编号','区县','乡镇','村',...(forecasting?['批次或地块','情景','预测天数','未收亩数','预计收割日','预计粮食(kg)','预计秸秆(kg)']:['已收面积(亩)','产生量(kg)','上报量(kg)','已核实(kg)','待补证(kg)','库存(kg)','待核查(kg)','超额(kg)','风险状态',...(owners?['批次数']:['收割批次','收割日期','上报时间','处理方式','凭证号','核验状态','异常线索','期初库存(kg)','核实转入(kg)','核实损耗(kg)'])])];
 let records=f.map(r=>[season===2?'本地快照':'演示数据',data.asOf,data.season,data.crop,r.name,r.id,district(r.code),r.town,r.village,...(forecasting?[r.batch||r.plot,scenarios[mode],period,r.uncut,dateAt(data.asOf,r.pred.due),r.pred.grain,r.pred.weight]:[r.mu,r.made,r.request,r.confirmed,r.pending,r.stock,r.gap,r.over,owners&&r.family?.high&&!r.family.single?'累计超限':owners&&r.late?'收割逾期':r.batch?grades[r.level]:'未收割',...(owners?[r.records]:[r.batch,r.harvested,r.time,reportName(r),r.reports.map(p=>p.proof).join('、'),states[r.state],r.issues.join('、'),r.opening,r.incoming,r.lost])])]);
 writeCSV([headers,...records])
}
function writeCSV(lines){
 const clean=v=>'"'+(typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"';
 download('\uFEFF'+lines.map(r=>r.map(clean).join(',')).join('\r\n'),areaLabel().replaceAll(' · ','-')+'-'+navs[tab][1]+'-'+data.asOf.slice(0,10)+'.csv','text/csv;charset=utf-8');
 notice('已导出 '+num(lines.length-1)+' 条记录')
}
document.addEventListener('click',async e=>{
 if(e.target.id==='mask')return closeSheet();
 let el=e.target.closest('[data-go]');if(!el)return;
 const [action,v,w]=el.dataset.go.split(':');
 switch(action){
 case 'home':selection=0;townId=0;enlarged=false;view={tilt:33,yaw:0,zoom:1};go(0);break;
 case 'screen':toggleScreen();break;
 case 'rail':railCollapsed=!railCollapsed;render();break;
 case 'find':showLookup();break;
 case 'nav':if(+v===5)trackCases();else go(+v);break;
 case 'report':detail(v,2,+w);break;
 case 'reportScope':go(2);reportScope='multi';render();break;
 case 'multi':reportScope=reportScope?'':'multi';page=1;render();break;
 case 'track':trackCases(v);break;
 case 'caseType':caseType=v===caseType&&caseStatus==='active'?'':v;caseStatus='active';casePage=1;render();break;
 case 'phase':caseStatus=v;casePage=1;render();break;
 case 'casePage':casePage=+v;updateCases();break;
 case 'case':caseDetail(+v);break;
 case 'trackingRules':trackingRules();break;
 case 'go':go(+v,+w);break;
 case 'channel':go(2,-1,+v);break;
 case 'days':trendWindow=+v;$('.daily').outerHTML=dailyTrend();break;
 case 'chartToggle':chartsVisible=!chartsVisible;render();if(chartsVisible)chartMotion.expand($('.chart-zone'));break;
 case 'chartKind':kind=kind===+v?-1:+v;$('#kind').value=kind;page=1;updateList();break;
 case 'chartVillage':
  exactVillage=!(exactVillage&&query===el.dataset.village);query=exactVillage?el.dataset.village:'';
  $('#search').value=query;page=1;updateList();break;
 case 'gaps':go(1,3);sort='gap';render();break;
 case 'map':mapCtrl?.action(v);break;
 case 'metric':selectMetric(v);break;
 case 'expandMap':enlarged=!enlarged;render();break;
 case 'region':selectRegion(+v,{x:e.clientX,y:e.clientY});break;
 case 'town':chooseTown(+v);break;
 case 'village':go(1);exactVillage=true;query=el.dataset.village;$('#search').value=query;updateList();break;
 case 'local':townDetails();break;
 case 'geo':geoSheet();break;
 case 'filter':filter=filter===+v?-1:+v;page=1;render();break;
 case 'reset':reset();if(!current.length){if(townId)townId=0;else selection=0};render();break;
 case 'page':page=+v;updateList();break;
 case 'close':closeSheet();break;
 case 'export':csv();break;
 case 'data':dataSheet();break;
 case 'rules':rulesSheet();break;
 case 'balance':balanceSheet();break;
 case 'ranking':if(selection)townshipSheet();else rankingSheet();break;
 case 'field':fieldSheet(fields[+v]);break;
 case 'future':fieldSheet(byBatch.get(v));break;
 case 'detail':detail(v,+w);break;
 case 'sub':detail(detailId,+v);break;
 case 'mode':mode=+v;render();break;
 case 'period':period=+v;render();break;
 case 'model':modelSheet();break;
 case 'template':download(JSON.stringify(data,null,2),'邯郸秸秆-'+data.asOf.slice(0,10)+'.json','application/json');break;
 case 'import':$('#loader').click();break;
 case 'watch':await startWatch();break;
 case 'stopWatch':stopWatch();render();dataSheet();break;
 case 'demo':stopWatch();previous=null;season=0;selection=0;custom=null;loadSeason();go(0);break;
 case 'full':
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{notice('当前窗口不支持全屏，可用浏览器的全屏功能')}break;
 }
});
document.addEventListener('change',async e=>{
 const el=e.target,v=el.value;
 switch(el.id){
 case 'loc':selectRegion(+v);break;
 case 'caseType':caseType=v;casePage=1;render();break;
 case 'town':chooseTown(+v);break;
 case 'season':stopWatch();previous=null;season=+v;loadSeason();reset();render();break;
 case 'filter':filter=+v;page=1;render();break;
 case 'kind':kind=+v;page=1;updateList();break;
 case 'sort':sort=v;page=1;updateList();break;
 case 'batch':detail(v,sub);break;
 case 'loader':
  if(el.files[0]){
   try{
    const value=await readFile(el.files[0]);
    stopWatch();acceptSnapshot(value,false)
   }catch(err){notice(err instanceof SyntaxError?'JSON 格式错误，请对照样例检查文件':err.message)}
   el.value=''
  }break;
 }
});
document.addEventListener('input',e=>{if(e.target.id==='caseSearch'){query=e.target.value;casePage=1;updateCases()}if(e.target.id==='lookup')updateLookup();if(e.target.id==='search'){exactVillage=false;query=e.target.value;page=1;updateList()}});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('#sheet').hidden){e.preventDefault();showLookup();return}
 if(e.key==='Enter'&&e.target.id==='lookup'){$('#lookup-results .lookup-row')?.click();return}
 if(e.key==='Escape'){
  if(!$('#sheet').hidden)closeSheet();
  else if(enlarged){enlarged=false;render()}
  else if(countyFocus){if(townId)chooseTown(0);else if(selection)selectRegion(0);else toggleScreen()}
 }
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr[data-go]')){e.preventDefault();e.target.click()}
 if(e.key==='Tab'&&!$('#sheet').hidden){
  let controls=$('#sheet').querySelectorAll('button,select,input,tr[tabindex],a'),a=controls[0],b=controls[controls.length-1];
  if(e.target===a&&e.shiftKey){e.preventDefault();b.focus()}else if(e.target===b&&!e.shiftKey){e.preventDefault();a.focus()}
 }
});
document.addEventListener('fullscreenchange',header);
window.addEventListener('scroll',hideTip);
loadSeason();
const startCounty=Number(document.body.dataset.county);
if(document.body.dataset.screen==='city')countyFocus=true;
if(startCounty&&subareas[startCounty]){selection=startCounty;countyFocus=true}
render();
