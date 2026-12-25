const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=18)=>`<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const button=(action,content,cls='',title='')=>`<button data-go="${action}" class="${cls}" ${title?'aria-label="'+title+'" title="'+title+'"':''}>${content}</button>`;
const opt=(v,t,sel)=>`<option value="${v}" ${sel==v?'selected':''}>${esc(t)}</option>`;
const selectBox=(id,i,content)=>`<label class="select">${icon(i,16)}<select id="${id}" aria-label="${({loc:'地区',town:'乡镇街道',season:'收获季',filter:'状态筛选',kind:'处理方式',caseType:'预警类型',sort:'排序',batch:'批次'})[id]}">${content}</select>${icon('ChevronDown',14)}</label>`;
const more=(action,t='查看全部')=>button(action,t+icon('ChevronRight',14),'more');
const heading=(i,t,extra='',end='')=>`<div class="heading"><h2>${icon(i,19)}${t}${extra}</h2>${end}</div>`;
const badge=(s,t)=>`<span class="badge c${s}">${statusGlyph(t,['CircleCheck','CircleAlert','Siren'][s])}${t}</span>`;
const states=['已核实','部分核实','待补证','未上报'];
const verify=r=>badge([0,3,1,4][r.state],states[r.state]);
const grades=['正常','需关注','积压预警'];
const colors=['#68e7d9','#84bdff','#b8adff','#ffc183'];
const navs=[['LayoutDashboard','综合监控'],['UsersRound','农户台账'],['ClipboardCheck','上报核验'],['Siren','风险预警'],['ChartSpline','产量预测'],['History','预警跟踪']];
const brand=`<svg width="37" height="39" viewBox="0 0 40 42" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#a8fff4"/><stop offset="1" stop-color="#56e8df"/></linearGradient></defs><g fill="url(#lg)"><path d="M20 0Q10 9 20 17Q30 9 20 0M5 7Q4 19 18 22Q18 11 5 7M35 7Q36 19 22 22Q22 11 35 7M2 20Q1 33 17 39L36 20Q26 20 20 26Q12 20 2 20"/><path d="M21 39L38 22Q38 36 21 39"/></g><path d="M5 23Q13 25 19 31" stroke="#0b2630" stroke-width="2.5" fill="none"/></svg>`;
let exactVillage=false,enlarged=false,fields=[],currentFields=[],fieldOwners;
let season=0,custom=null,data,rows,ranking,selection=0,tab=0,current=[],page=1,query='',filter=-1,kind=-1,sort='date',mode=0,period=15,filtered=[],list=[],detailId='',sub=0,byBatch,byFarmer;
const perPage=12;
function loadSeason(){
 data=season===2?custom:demo(season);
 const history=season===2?savedBook(data):priorDemo(data);
 rows=calculate(data,history.cases);fields=planted(data,rows);fieldOwners=group(fields,r=>r.id);ranking=ranks(rows);for(const area of ranking){area.people=new Set(rows.concat(fields).filter(r=>r.code===area.code).map(r=>r.id)).size;area.high=rows.filter(r=>r.code===area.code&&r.high).length}byBatch=new Map(rows.map(r=>[r.batch,r]));byFarmer=group(rows,r=>r.id);rebuildJournal(history)
}
function header(){ $('#head').innerHTML=workspaceHeader() }
function spark(rs,k,col,label){
 if(k==='request'||k==='confirmed')rs=rs.flatMap(r=>r.reports);
 let vals=Array.from({length:14},(_,i)=>{
   let day=dateAt(data.asOf,i-13),g=rs.filter(r=>(k==='made'||k==='people'?r.harvested:r.time.slice(0,10))===day);
   return k==='people'?new Set(g.map(r=>r.id)).size:sum(g,k)
 });
 let hi=Math.max(...vals,1),lo=Math.min(...vals)*.9;
 let path='';
 vals.forEach((v,i)=>{
  const x=8*i,y=4+(hi-v)/(hi-lo)*27,prev=i?4+(hi-vals[i-1])/(hi-lo)*27:0;
  path+=i?' C '+(x-4)+' '+prev+','+(x-4)+' '+y+','+x+' '+y:'M 0 '+y;
 });
 return `<svg class="spark" viewBox="0 0 104 43" preserveAspectRatio="none" aria-label="${label}"><title>${label}</title><defs><linearGradient id="l${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${path} V 43 H0 Z" fill="url(#l${k})"/><path d="${path}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`
}
function kpis(){
 const s=summary(current);
 s.people=new Set(current.concat(currentFields).map(r=>r.id)).size;
 const metrics=[
  ['UsersRound','监测农户','people','#88fff5','已收面积',num(s.mu)+' 亩','nav:1','近 14 天每日收割户数'],
  ['StrawBundle','秸秆产生量','made','#95cfff','已收批次',num(s.records)+' 批','balance','近 14 天每日可收集量'],
  ['ClipboardList','农户上报量','request','#b8adff','待补证',ton(s.pending,1)+' 吨','nav:2','近 14 天每日上报量'],
  ['ShieldCheck','已核实处理量','confirmed','#8ee4b7','核实率',s.request?pct(s.confirmed/s.request):'—','go:2:4','近 14 天上报中已核实的数量'],
  ['TriangleAlert','待核查量','gap','#ffc183','占可用量',s.supply?pct(s.rate):'—','gaps','近 14 天上报批次的待核查量']];
 return '<div class="kpis">'+metrics.map(([i,label,k,col,t,v,act,desc],j)=>
 `<button class="kpi card" data-go="${act}" style="--accent:${col}"><span class="k-title"><span class="k-symbol">${icon(i,20)}</span>${label}${icon("ArrowUpRight",15)}</span><span class="k-num">${j?ton(s[k],1):num(s[k])}<small>${j?'吨':'户'}</small></span><span class="k-sub">${t} <b>${v}</b></span>${spark(current,k,col,desc)}</button>`).join('')+'</div>'
}
function mapPanel(){
 const controls=selection?button('region:0',icon('ArrowLeft',13)+'全市','back')+(townId?button('town:0','清除乡镇'+icon('X',12),'back'):''):'';
 return `<section class="card map ${enlarged?'enlarged':''} ${selection?'county-map':''}"><canvas id="atlas" aria-label="${district(selection)}${selection?'乡镇街道':'区县'}风险三维地图，可拖动旋转"></canvas>
 ${mapHeading(controls)}
 ${selection&&(!countyFocus||enlarged)?regionSummary():''}<div id="north"><b>N</b><svg viewBox="0 0 24 28" width="22" height="26"><path fill="#dcecf5" d="M12 0 L21 27 L12 20Z"/><path fill="#6a899a" d="M12 0 L3 27 L12 20Z"/></svg></div>
 <div class="maptools">${button('expandMap',icon(enlarged?'Shrink':'Expand',16),'',enlarged?'退出大图':'放大查看地图')}${button('map:in',icon('Plus',17),'','放大')}${button('map:out',icon('Minus',17),'','缩小')}${button('map:home',icon('LocateFixed',17),'','重置视角')}</div>
 ${enlarged&&!countyFocus?'<div class="zoom-tip">拖动旋转 · 按住 Shift 拖动平移 · Esc 退出大图</div>':''}
 ${countyFocus?'<div class="map-help">'+icon('MousePointer2',13)+(selection?'点击乡镇查看明细':'点击区县展开地图')+' · 拖动旋转 · 滚轮缩放</div>':''}
 <div class="legend">${[0,1,2,-1].map(n=>{let ct=geoRanks.filter(s=>s.risk===n).length;return n<0&&!ct?'':`<span><span class="map-glyph c${n}">${statusGlyph(riskNames[n]||'暂无数据','CircleDashed',15)}</span>${riskNames[n]||'暂无数据'}<b>${ct}</b></span>`}).join('')}</div>
 ${selection?button('geo',icon('Info',13)+'乡镇边界示意 · '+subareas[selection].filter(a=>a.rings).length+'/'+subareas[selection].length,'maphint geonote'):'<span class="maphint">'+icon('Rotate3D',14)+'拖动旋转 · 点击区县下钻</span>'}</section>`
}
function rankPanel(){
 return `<section class="card rank ${selection||countyFocus?'town-rank':''}">${heading('ChartNoAxesColumn',selection?'乡镇风险排行':'区县风险排行','',more('ranking','全部 '+geoRanks.length))}
 <div class="rline muted"><span>排名</span><span>${selection?'乡镇 / 街道':'区县'}</span><span>待核查占比</span><span>待核查量 (吨)</span></div>
 <div class="rank-body">${(selection||countyFocus?geoRanks:ranking.slice(0,7)).map((s,i)=>`<button class="rline ${s.code===townId?'chosen':''}" data-go="${selection?'town':'region'}:${s.code}" data-code="${s.code}"><span class="rnum c${s.risk}">${String(i+1).padStart(2,'0')}</span><span>${s.name}</span>
 <span class="bars c${s.risk}"><span><i style="width:${s.rate/(geoRanks[0].rate||1)*100}%"></i></span><b>${s.records?pct(s.rate):'—'}</b></span><span>${s.records?ton(s.gap,1):'—'}</span></button>`).join('')}</div></section>`
}
function ring(){
 const receipts=current.flatMap(r=>r.reports);
 let {confirmed:total,internal}=summary(current),cum=0,paths='',legend='';
 channels.forEach((_,j)=>{
   const val=sum(receipts.filter(r=>r.kind===j),'confirmed')-(j===3?internal:0),p=total?val/total:0;
   if(p>0)paths+=`<circle cx="70" cy="70" r="58" pathLength="100" stroke-dasharray="${Math.max(.001,p*100-0.65)} 100" stroke-dashoffset="${-cum*100}" stroke="${colors[j]}"/>`;
   legend+=button('channel:'+j,`${channelLabel(j)}<b>${pct(p)}</b>`,'donutrow',ton(val)+' 吨');
   cum+=p
 });
 return `<section class="card dest">${heading('ChartPie','秸秆处理去向','','<span class="muted">按核实量</span>')}
 <div class="donutbox"><div class="donut"><svg width="100%" viewBox="0 0 140 140" fill="none" stroke-width="17"><g transform="rotate(-90 70 70)"><circle cx="70" cy="70" r="58" stroke="#1b2c3e"/>${paths}</g></svg>
 <div>${total>1e7?num(total/1e7,2):ton(total,1)}<small>核实量 (${total>1e7?'万吨':'吨'})</small></div></div>
 <div class="donutlist">${legend}</div></div></section>`
}
function table(head,items,fn,cls=''){
 return `<div class="tablewrap"><table class="${cls}"><thead><tr>${head.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${items.map(r=>fn(r)).join('')}</tbody></table>${!items.length?empty():''}</div>`
}
function empty(){return `<div class="empty">${icon('FileSearch',35)}<b>暂无匹配记录</b>${button('reset','重置筛选','link')}</div>`}
const tr=(act,cells,cls='')=>`<tr class="${cls}" tabindex="0" data-go="${act}">${cells.map(v=>'<td>'+v+'</td>').join('')}</tr>`;
const bname=r=>`<b>${esc(r.name)}</b>`;
function latest(){
 return `<section class="card latest">${heading('ClipboardList','最新农户上报','',more('nav:2'))}
 ${table(['农户姓名',townId?'所在村庄':selection?'乡镇 / 街道':'所属区县','处理方式','上报量 (吨)','核实量 (吨)','核验状态','上报时间'],reportRows(current).filter(r=>r.time).slice(0,5),r=>tr('report:'+r.batch+':'+r.position,[bname(r),townId?esc(r.village):selection?esc(r.town):district(r.code),channelLabel(r.kind),ton(r.request),ton(r.confirmed),verify(r),'<span class="dim">'+r.time.slice(5)+'</span>']))}</section>`
}
function dashboard(){
 return kpis()+`<div class="grid overview ${selection?'county-grid':''}">${mapPanel()}${rankPanel()}${trackingStrip()}${dailyTrend()}${ring()}${latest()}${ageChart(current)}</div>`
}
const categories=[['余量超限',r=>r.high,2],['核验异常',r=>r.checkIssue,1],['账面超额',r=>r.over,3],['库存待核',r=>!!r.stockReason,1],['亩产偏离',r=>r.outlier,4]];
function listView(){
 const labels=listLabels();
 const options=opt(-1,tab===3?'全部预警类型':'全部状态',filter)+labels.map((l,i)=>opt(i,l,filter)).join('');
 const selectors=selectBox('filter','ListFilter',options)+(tab===2?selectBox('kind','Layers',opt(-1,'全部方式',kind)+channels.map((k,j)=>opt(j,k,kind)).join('')):'')
 +selectBox('sort','ArrowUpDown',[['date','最新上报'],['request','上报量从高到低'],['gap','待核查量从高到低'],['pending','待补证量从高到低']].map(([k,t])=>opt(k,t,sort)).join(''));
 const top=`<div class="chart-zone" ${chartsVisible?'':'hidden'}>
  ${tab===3?'<div class="kpis status-cards warning-cards" role="group" aria-label="按预警类型筛选"></div>':''}
  <div id="list-charts"></div></div>`;
 return (tab===3?trackingStrip():'')+top+`<section class="card list">${heading(navs[tab][0],['','农户档案','处理上报记录','预警批次'][tab],'<span id="count"></span>'+(tab===3?'<span class="count-note">同一批次可触发多类预警</span>':''),'<div class="graph-links">'+button('chartToggle',icon('ChartColumn',15)+(chartsVisible?'收起图表':'展开图表'),'more')+button('rules',icon('Info',15)+'监测口径','more')+'</div>')}
 <div class="filters"><label class="search">${icon('Search',17)}<input type="search" value="${esc(query)}" id="search" placeholder="搜索农户、编号、批次或村镇" aria-label="搜索"></label>${selectors}${tab===2?button('multi',icon('Layers',14)+'多渠道','btn multi-filter '+(reportScope?'on':'')):''}${button('reset',icon('RotateCcw',14)+'重置','more')}</div><div id="results"></div></section>`
}
function listCandidates(allChannels=false){
 let f=current;
 if(tab===1){
   f=Array.from(group(current.concat(currentFields),r=>r.id).values(),rs=>({...rs[0],harvests:rs.filter(r=>r.batch),...summary(rs.filter(r=>r.batch)),late:rs.some(r=>r.harvestPlan?.days),level:rs.some(r=>householdHit(r)||r.harvestPlan?.days)?2:Math.max(...rs.map(x=>x.level||0)),keys:rs.map(r=>r.batch||r.plot).join(' ')}));
 }
 if(tab===2){
  f=reportRows(reportScope?mixedRows():current);
  if(!allChannels&&kind>=0)f=f.filter(r=>r.kind===kind);
 }
 if(tab===3)f=f.filter(r=>r.level);
 if(exactVillage)f=f.filter(r=>r.village===query);
 else if(query.trim())f=f.filter(r=>[r.name,r.id,r.keys||r.batch,district(r.code),r.town,r.village,r.proof].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return f;
}
function getList(candidates){
 if(!tab)return current;
 if(tab===4)return projection();
 const scoped=candidates||listCandidates();
 let f=filter<0?scoped:scoped.filter(r=>statusMatch(r,filter));
 if(sort!=='date')f=[...f].sort((a,b)=>b[sort]-a[sort]);
 return f;
}
function updateList(){
 const candidates=listCandidates();
 filtered=getList(candidates);updateListCharts(candidates,filtered);
 const count=filtered.length, max=Math.max(Math.ceil(count/perPage),1);
 page=clamp(page,1,max);
 const meta=tab===1?'户':tab===2?'笔':'批';
 $('#count').textContent='共 '+num(count)+' '+meta;
 const head=tab===1?['农户姓名','农户编号','所在区县 / 村镇','已收面积 (亩)','收割批次','产生量 (吨)','上报量 (吨)','已核实 (吨)','待核查 (吨)','风险状态','']:
 tab===2?['上报时间','农户姓名',townId?'所在村庄':'所在区县','批次编号','处理方式','上报量 (吨)','核实量 (吨)','待补证 (吨)','核验状态','材料提示','']:
 ['风险状态','农户姓名',townId?'所在村庄':'所在区县','批次编号','风险线索','收割天数','库存 (吨)','待核查 (吨)','占比',''];
 const items=filtered.slice((page-1)*perPage,page*perPage);
 if(tab!==3){
  const idx=tab===1?7:6;
  head[idx]=`<span class="column-hint" title="进度条表示已核实量占上报量的比例">${head[idx]} ${icon('Info',12)}</span>`
 }
 const tbl=table(head,items,r=>{
  let cells=tab===1?[bname(r),esc(r.id),district(r.code)+' / '+esc(r.town+r.village),num(r.mu,1),r.records,ton(r.made),ton(r.request),verifiedBar(r),ton(r.gap),r.family?.high&&!r.family.single?badge(2,'累计超限'):r.late?badge(2,'收割逾期'):r.batch?badge(r.level,grades[r.level]):badge(3,'未收割')]:
   tab===2?[r.time||'—',bname(r),townId?esc(r.village):district(r.code),r.batch+(r.reportCount>1?' · '+(r.position+1):''),channelLabel(r.kind),ton(r.request),verifiedBar(r),ton(r.pending),verify(r),issueLabel(r.notes[0]||(r.shared?'共单分摊':''),r.shared?3:1)]:
   [badge(r.level,grades[r.level]),bname(r),townId?esc(r.village):district(r.code),r.batch,riskClue(r),r.age+' 天',ton(r.stock),ton(r.gap),shareBar(pct(r.rate),r.rate,r.level,'待核查量占可用量 '+pct(r.rate))];
  return tr(tab===2?'report:'+r.batch+':'+r.position:!r.batch?'field:'+r.fieldIndex:'detail:'+r.batch+':'+(tab===1?0:tab),cells.concat('<span class="link">'+['','查看档案','查看材料','风险溯源'][tab]+' ›</span>'))
 });
 let start=clamp(page-2,1,Math.max(1,max-4));
 $('#results').innerHTML=tbl+`<div class="pager"><span>第 ${count?(page-1)*perPage+1:0}–${Math.min(count,page*perPage)} 条，共 ${num(count)} 条</span><div>
 ${button('page:1',icon('ChevronsLeft',15),'','首页')}${button('page:'+(page-1),icon('ChevronLeft',15),'','上一页')}
 ${Array.from({length:Math.min(max,5)},(_,j)=>button('page:'+(start+j),start+j,start+j===page?'on':'')).join('')}
 ${button('page:'+(page+1),icon('ChevronRight',15),'','下一页')}${button('page:'+max,icon('ChevronsRight',15),'','末页')}</div></div>`
}
function render(){
 if(mapCtrl){mapCtrl.destroy();mapCtrl=null}
 if(tab!==0)enlarged=false;
 if(tab!==0)countyFocus=false;
 hideGlint();
 document.body.classList.toggle('with-rail',!!tab&&!railCollapsed);
 document.body.classList.toggle("county-focus",countyFocus);
 document.body.classList.toggle('big-map',enlarged);
 prepareRegion();
 header();
 $('#app').innerHTML=workspaceRail()+workspaceToolbar()+(countyFocus?countyWorkspace():tab===0?dashboard():tab===4?predictions():tab===5?trackingView():listView())+`<footer>${button('data',icon('Database',13)+(season===2?'本地快照':'演示数据')+' · '+data.asOf+'  ·  数据与口径','muted')}<span>邯郸市 · 政府只读监测</span></footer>`;
 focusRegionNav();
 if(tab===0){
  initMap();syncRegionMotion();
  const scroller=$('.town-rank .rank-body'),chosen=$('.town-rank .chosen');
  if(scroller&&chosen)scroller.scrollTop=chosen.offsetTop-(scroller.clientHeight-chosen.clientHeight)/2;document.querySelectorAll('[data-code]').forEach(el=>{el.onmouseenter=()=>mapCtrl?.hover(+el.dataset.code);el.onmouseleave=()=>mapCtrl?.hover(null)})
 }else if(tab===5)updateCases();else if(tab!==4)updateList();
 chartMotion.enter();
}
