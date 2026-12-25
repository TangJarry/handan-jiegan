// 政府只读端不改写上报数据。连续快照在同一来源、收获季与作物内复算。
let journal=newBook(),persisted=false,caseType='',caseStatus='active',reportScope='',casePage=1;
const bookMemo=new Map();
const bookKey=d=>'handan.events.v1.'+JSON.stringify([d.sourceId||'本地',d.season,d.crop]);
function savedBook(d){
 const key=bookKey(d);
 try{
  const raw=localStorage.getItem(key),parsed=raw&&JSON.parse(raw);
  if(parsed&&Array.isArray(parsed.cases)&&parsed.asOf&&(!bookMemo.has(key)||parsed.asOf>bookMemo.get(key).asOf))bookMemo.set(key,parsed)
 }catch{}
 return bookMemo.get(key)||newBook()
}
function rebuildJournal(base){
 journal=advanceCases(base,data.asOf,rows,fields);
 persisted=false;
 if(season===2){
  const key=bookKey(data);bookMemo.set(key,journal);
  try{localStorage.setItem(key,JSON.stringify(journal));persisted=true}catch{}
 }
}
function reportRows(items){
 return items.flatMap(r=>r.reports.map(p=>({...r,...p,reportCount:r.reports.length}))).sort((a,b)=>b.time.localeCompare(a.time)||a.batch.localeCompare(b.batch))
}
function reportName(r){
 return r.reports.length>1?[...new Set(r.reports.map(p=>channels[p.kind]))].join('、'):channels[r.kind]||'未上报'
}
function inScope(e){return !selection||e.code===selection&&(!townId||townKey(e)===townId)}
const liveCases=()=>journal.cases.filter(e=>!e.closed&&inScope(e));
const latePlots=()=>current.concat(currentFields).filter(r=>r.harvestPlan?.days>0);
const mixedRows=()=>current.filter(r=>new Set(r.reports.map(p=>p.kind)).size>1);
function trackingStrip(){
 const active=liveCases(),total=t=>active.filter(e=>e.type===t).length;
 const entries=[
  ['harvest','收割逾期',total('harvest'),'块',1],
  ['multi','多渠道处理',mixedRows().length,'批',3],
  ['inventory','库存待核',total('inventory'),'批',4],
  ['family','农户累计超限',total('family'),'户',2]
 ];
 return `<div class="case-strip card">${entries.map(([t,title,n,u,tone])=>button(t==='multi'?'reportScope:multi':'track:'+t,
  icon(caseTypes[t]?.[1]||'Layers',16)+title+'<b class="c'+tone+'">'+num(n)+'</b>'+u,'case-stat')).join('')}
  ${button('track:all','预警跟踪'+icon('ChevronRight',15),'more')}</div>`
}
function trackingView(){
 const active=liveCases(),N=t=>active.filter(e=>e.type===t).length;
 const cards=[['harvest','收割逾期',1,'块'],['inventory','库存待核',4,'批'],['family','农户累计超限',2,'户'],['batch','批次积压',3,'批']];
 const opts=Object.entries(caseTypes).map(([id,[name]])=>opt(id,name,caseType)).join('');
 const categories=[['active','未销号'],['raised','已升级'],['hold','待确认'],['closed','已销号'],['all','全部记录']];
 return `<div class="case-cards kpis">${cards.map(([k,n,t,u])=>`<button class="card choice c${t} ${caseType===k&&caseStatus==='active'?'picked':''}" data-go="caseType:${k}">
 <span>${icon(caseTypes[k][1],18)}${n}</span><b>${num(N(k))}<small>${u}</small></b></button>`).join('')}</div>
 <section class="card list tracking"><div class="heading"><h2>${icon('History')}预警记录<span id="caseCount"></span></h2>
 ${button('trackingRules',icon('Info',15)+'跟踪规则','more')}</div>
 <div class="filters"><div class="seg">${categories.map(([key,title])=>button('phase:'+key,title,key===caseStatus?'on':'')).join('')}</div>
 ${selectBox('caseType','ListFilter',opt('','全部类型',caseType)+opts)}
 <label class="search">${icon('Search',16)}<input type="search" id="caseSearch" value="${esc(query)}" placeholder="搜索农户、批次或地块" aria-label="搜索预警"></label>
 ${button('track:all',icon('RotateCcw',14)+'重置','more')}</div>
 <div class="case-caption">${icon('Clock3',14)}按快照时间复核 · 满 ${rules.escalate} 天未解除自动升级 · 不同类型可能涉及同一农户</div>
 <div id="caseResults"></div></section>
 <div class="case-footer">${season!==2?'演示记录由前后两期模拟快照生成。':persisted?'预警历史保存在当前浏览器。刷新后重新载入同源快照可接续记录。':'当前浏览器无法持久保存，本次记录仅在当前页面有效，请及时导出。'}</div>`
}
function caseItems(){
 const match=e=>caseStatus==='all'||(caseStatus==='closed'?!!e.closed:!e.closed&&(caseStatus==='active'||(caseStatus==='hold'?!!e.hold:!!e.raised)));
 const q=query.trim().toLowerCase();
 return journal.cases.map((e,i)=>({...e,index:i})).filter(e=>inScope(e)&&match(e)&&(!caseType||e.type===caseType)&&
  (!q||[e.name,e.id,e.ref,e.town,e.village,district(e.code),...(e.members||[])].join(' ').toLowerCase().includes(q)))
 .sort((a,b)=>Number(!!a.closed)-Number(!!b.closed)||Number(!!b.raised)-Number(!!a.raised)||b.last.localeCompare(a.last)||a.since.localeCompare(b.since))
}
function updateCases(){
 const items=caseItems(),max=Math.max(1,Math.ceil(items.length/perPage));
 casePage=clamp(casePage,1,max);
 $('#caseCount').textContent='共 '+num(items.length)+' 件';
 $('#caseResults').innerHTML=(items.length?table(['状态','预警类型','农户','区县 / 乡镇','对象编号','首次发现','持续时长','最新复核',''],items.slice((casePage-1)*perPage,casePage*perPage),e=>tr('case:'+e.index,[
  badge(e.closed?0:e.raised?2:e.hold?1:3,casePhase(e)),caseTypes[e.type][0],esc(e.name),esc(district(e.code)+' / '+e.town),esc(e.ref),e.since.slice(0,10),daysBetween(e.closed||e.last,e.since)+' 天',e.last.slice(0,10),'<span class="link">查看轨迹 ›</span>'])):'<div class="empty">暂无匹配的预警记录</div>')+
 `<div class="pager"><span>第 ${casePage} / ${max} 页</span><div>${button('casePage:1',icon('ChevronsLeft',15),'','首页')}${button('casePage:'+(casePage-1),icon('ChevronLeft',15),'','上一页')}${button('casePage:'+(casePage+1),icon('ChevronRight',15),'','下一页')}${button('casePage:'+max,icon('ChevronsRight',15),'','末页')}</div></div>`
}
function trackCases(key='all'){
 caseType=key==='all'?'':key;caseStatus='active';casePage=1;
 go(5)
}
function caseDetail(i){
 const e=journal.cases[i];
 const batches=byFarmer.get(e.id)||[];
 const linked=batches.filter(r=>e.type==='family'?e.members.includes(r.batch):e.type==='harvest'?subjectPlot(r)===e.ref:r.batch===e.ref);
 const field=fields.find(f=>e.type==='harvest'&&f.id===e.id&&subjectPlot(f)===e.ref);
 const actions=linked.map(r=>button('detail:'+r.batch+':'+(e.type==='inventory'?1:e.type==='proof'?2:3),esc(r.batch)+' · 当前批次详情 '+icon('ChevronRight',14),'link')).join('')+
  (field?button('field:'+field.fieldIndex,'查看当前地块 '+icon('ChevronRight',14),'link'):'');
 showSheet(caseTypes[e.type][0]+' · 预警轨迹',
  box(esc(e.name)+' · '+esc(e.id),kv([['当前状态',badge(e.closed?0:e.raised?2:3,casePhase(e))],['所在地区',esc(district(e.code)+' '+e.town+e.village)],['对象编号',esc(e.ref)],['首次发现',e.since],['最近复核',e.last],['升级时间',e.raised||'—'],['销号时间',e.closed||'—']])+
  (!e.closed?note(caseTypes[e.type][2]+'。'+(e.hold?'待核信息未齐，不自动销号。':'')):'')+
  (actions?'<div class="related">'+actions+'</div>':''),'Contact')+
  box('变化记录','<ol class="timeline">'+e.log.map(step=>'<li><small>'+esc(step.at)+' · '+esc(step.what)+'</small>'+esc(step.why)+'</li>').join('')+'</ol>','History'))
}
function trackingRules(){
 showSheet('跟踪与销号规则',note('按来源、收获季、作物和对象编号匹配新旧快照。预警是待核线索，政府端只读。')+
 box('收割逾期',text('优先使用建档预计日，否则按播种日加历史生育天数。预计日后留 3 天确认期。有凭证的延期使用核准截止日。仍有未收面积则继续跟踪。同户同地块实收面积须覆盖原登记面积，且未收面积归零才销号。'),'CalendarClock')+
 box('累计与批次',text('只统计收割超过 7 天的批次。待核查量超过 5 吨且占可用量超过 10% 时触发。农户合并本季到期批次的正差额，超额不得冲减。批次与农户独立追踪。'),'UsersRound')+
 box('自动销号',text('以快照时间为准，首次发现后满 7 天未解除自动升级。新快照证实条件消除才销号，缺失记录保留待核；再次触发另起记录。无新快照时不推断进展。')+
 text('预警历史与当前列表筛选无关，可导出当前范围的事件和轨迹。演示数据为模拟历史。'),'History'))
}

function caseLink(type,r,ref){
 const key=caseKey(type,r.id,ref),i=journal.cases.findIndex(e=>e.key===key&&!e.closed);
 return i<0?'':button('case:'+i,icon('History',15)+'查看'+caseTypes[type][0]+'轨迹'+(type==='harvest'?' · '+esc(ref):''),'link')
}
function harvestBox(r){
 const p=r.harvestPlan;
 if(!p)return '';
 return box('收割进度',kv([['建档预计日',p.target||'待补充'],['确认截止日',p.deadline||'暂不能判定'],['状态',p.days?badge(2,'逾期 '+p.days+' 天'):badge(3,p.deadline?'待确认':'资料不全')]])+
 (r.extension?text('延期依据 · '+esc(r.extension.reason)+' / '+esc(r.extension.proof)):'')+note('未收面积不计入实收产量。滚动预测不会自动顺延确认期限。')+caseLink('harvest',r,subjectPlot(r)),'CalendarClock')
}
function stockBox(r){
 const inv=r.inventory;
 if(!r.stockDeclared&&!r.lossDeclared)return '';
 return box('库存与损耗核验',quantities(['申报库存',r.stockDeclared],['核实库存',r.stock],['库存待核',r.stockPending])+
 (inv?kv([['盘点凭证',esc(inv.proof)],['盘点日期',inv.checkedAt],['库容上限',ton(inv.capacity,3)+' 吨'],['盘点量',ton(inv.confirmed,3)+' 吨']]):'')+
 (r.stockDeclared?kv([['复核截止日',r.due],['结果',badge(r.stockReason?1:0,r.stockReason||'核实有效')]]):'')+
 (r.lossDeclared?quantities(['申报损耗',r.lossDeclared],['核实损耗',r.lost]):'')+
 (r.stockReason||r.lossDeclared!==r.lost?note('未通过核验的数量未从余额扣除，不重复累加到待核查量。'):'')+caseLink('inventory',r,r.batch),'Warehouse')
}
function familyBox(r){
 const f=r.family;
 if(!f?.batches.length)return '';
 return box('全户累计预警核算',kv([['超过 7 天的实收批次',f.batches.length+' 批'],['可用量',ton(f.supply,3)+' 吨'],['累计待核查',ton(f.gap,3)+' 吨'],['占可用量',f.supply?pct(f.rate,2):'—'],['结果',f.high?badge(2,f.single?'累计超限':'仅累计超限'):badge(0,'未超限')]])+
 (f.high?note('按户合并到期批次的正差额，账面超额不能冲抵其他批次的余量。'):'')+
 caseLink('family',r,r.id)+(f.batches.length>1?relatedLinks(f.batches,'纳入计算的批次'):''),'UsersRound')
}
function multiProof(r,position){
 const p=r.reports[position]||r.reports[0];
 const selector=r.reports.length<=1?'':box('本批处理明细 · '+r.reports.length+' 笔',
 table(['方式','上报 (吨)','核实 (吨)','待补 (吨)','凭证'],r.reports,v=>tr('report:'+r.batch+':'+v.position,[channelLabel(v.kind),ton(v.request,3),ton(v.confirmed,3),ton(v.pending,3),esc(v.proof)],v===p?'selected-report':''),'dense')+
 text('选择明细查看对应的上报材料，顶部为整批合计。'),'Layers');
 return selector+proof({...r,...p})+changeNote(r)
}
function exportCases(){
 const entries=caseItems();
 if(!entries.length)return notice('当前筛选暂无预警记录');
 const head=['收获季','作物','区县','乡镇','村','农户','农户编号','类型','对象编号','状态','首次预警','升级时间','销号时间','复核时间','跟踪记录'];
 const lines=entries.map(e=>[data.season,data.crop,district(e.code),e.town,e.village,e.name,e.id,caseTypes[e.type][0],e.ref,casePhase(e),e.since,e.raised||'',e.closed||'',e.last,e.log.map(l=>l.at+' '+l.what+' '+l.why).join(' / ')]);
 writeCSV([head,...lines])
}
