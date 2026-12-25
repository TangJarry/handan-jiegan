// Map keys are local display IDs. A snapshot is matched by county code + exact township name.
let townId=0,geoRanks=[],subIndex=new Map(),countyRows=[],countyFields=[];
function localTotals(items,plots){
 const s=summary(items);
 s.people=new Set(items.concat(plots).map(r=>r.id)).size;
 s.high=items.filter(r=>r.high).length;
 return s
}
const townKey=r=>subIndex.get(r.town.trim())??-1;
function prepareRegion(){
 geoRanks=ranking;
 if(!selection){
  townId=0;current=rows;currentFields=fields;return
 }
 countyRows=rows.filter(r=>r.code===selection);
 countyFields=fields.filter(r=>r.code===selection);
 const directory=subareas[selection].slice();
 subIndex=new Map();
 for(const d of directory){
  subIndex.set(d.name,d.code);
  if(d.alias)subIndex.set(d.alias,d.code)
 }
 const byTown=group(countyRows,townKey),plantByTown=group(countyFields,townKey);
 if(byTown.has(-1)||plantByTown.has(-1))directory.push({code:-1,name:'未匹配乡镇'});
 if(!directory.some(d=>d.code===townId))townId=0;
 geoRanks=directory.map(a=>({...localTotals(byTown.get(a.code)||[],plantByTown.get(a.code)||[]),name:a.name,code:a.code,mapped:!!a.rings}))
 .sort((a,b)=>Number(!a.records)-Number(!b.records)||b.rate-a.rate||b.gap-a.gap);
 current=townId?(byTown.get(townId)||[]):countyRows;
 currentFields=townId?(plantByTown.get(townId)||[]):countyFields;
}
function townName(){return geoRanks.find(a=>a.code===townId)?.name||''}
function areaLabel(){return district(selection)+(townId?' · '+townName():'')}
function townPicker(){
 if(!selection)return '';
 const options=opt(0,'全部乡镇街道',townId)+subareas[selection].map(a=>opt(a.code,a.name,townId)).join('')+(geoRanks.some(s=>s.code===-1)?opt(-1,'未匹配乡镇',townId):'');
 return selectBox('town','MapPinned',options)
}
function chooseTown(code){
 closeSheet();
 if(code===townId&&code&&tab===0){townDetails();return}
 if(exactVillage)reset();townId=code;page=1;
 if(!code)view={yaw:0,tilt:view.tilt?33:0,zoom:1};
 render()
}
function regionSummary(){
 const s=localTotals(current,currentFields),name=townName()||district(selection);
 let msg=townId===-1?'台账名称未匹配，仅显示汇总':townId&&!geoRanks.find(a=>a.code===townId)?.mapped?'无独立边界，显示台账汇总':'';
 return `<aside class="localinfo">
 <div class="local-top"><strong>${name}</strong>${badge(s.risk,riskNames[s.risk]||'暂无数据')}</div>
 <div class="local-stat"><span>待核查占比</span><b class="c${s.risk}">${s.supply?pct(s.rate):'—'}</b></div>
 <div class="local-metrics">${[['监测农户',num(s.people)+' 户'],['农户上报',ton(s.request,1)+' 吨'],['已核实',ton(s.confirmed,1)+' 吨'],['待核查',ton(s.gap,1)+' 吨'],['积压预警',num(s.high)+' 批']].map(([t,v])=>`<div><span>${t}</span><b>${v}</b></div>`).join('')}</div>
 ${msg?'<small>'+msg+'</small>':''}
 ${button(townId?'local':'ranking',(townId?'查看村级明细':'查看全部乡镇')+icon('ChevronRight',14),'localbtn')}
 </aside>`
}
function townDetails(){
 const groups=group(current,r=>r.village),unharvested=group(currentFields,r=>r.village);
 const villages=Array.from(new Set([...groups.keys(),...unharvested.keys()]),name=>({name,...localTotals(groups.get(name)||[],unharvested.get(name)||[])})).sort((a,b)=>b.rate-a.rate);
 const s=localTotals(current,currentFields);
 showSheet(areaLabel()+' · 监测明细',
 minis([['监测农户',num(s.people)+' 户'],['上报 (吨)',ton(s.request)],['待核查 (吨)',ton(s.gap),'c1'],['积压预警',s.high+' 批','c2']])+
 `<div class="actions">${button('nav:1',icon('UsersRound',16)+'农户台账','btn primary')}${button('nav:2',icon('ClipboardCheck',16)+'上报核验','btn')}${button('nav:3',icon('Siren',16)+'风险预警','btn')}${button('balance',icon('Scale',16)+'物料平衡','btn')}</div>`+
 text('按村汇总 · 点击村名查看本村农户。村级风险沿用区县比例分级，未收地块不计入待核查量。')+
 (villages.length?table(['村庄','农户','上报 (吨)','核实 (吨)','待核查 (吨)','占比','积压预警'],villages,r=>tr('village:'+villages.indexOf(r),['<span class="link">'+esc(r.name)+'</span>',r.people,ton(r.request),ton(r.confirmed),ton(r.gap),'<span class="c'+r.risk+'">'+(r.supply?pct(r.rate):'—')+'</span>',r.high+' 批']),'wideTable'):note('本期暂无农户记录。'))+
 box('上报与库存',quantities(['产生量',s.made],['期末库存',s.stock],['待补证',s.pending],['账面超额',s.over]),'Warehouse'),true);
 document.querySelectorAll('#sheet [data-go^="village:"]').forEach((tr,i)=>tr.dataset.village=villages[i].name)
}
function townshipSheet(){
 const unmapped=geoRanks.filter(x=>!x.mapped);
 showSheet(district(selection)+' · 乡镇街道风险排行',
 text('点击任意行联动地图与农户数据。风险按待核查量占可用量的比例计算。')+
 (unmapped.length?note(unmapped.map(s=>s.name).join('、')+'缺少匹配边界，仅提供台账统计。'):'')+
 table(['排名','乡镇 / 街道','风险','农户','上报 (吨)','核实 (吨)','待查 (吨)','占比'],geoRanks,s=>tr('town:'+s.code,[geoRanks.indexOf(s)+1,s.name+(!s.mapped?' *':''),badge(s.risk,riskNames[s.risk]||'暂无数据'),s.people,ton(s.request,1),ton(s.confirmed,1),ton(s.gap,1),s.supply?pct(s.rate):'—']),'wideTable'),true)
}
function geoSheet(){
 const missing=geoRanks.filter(s=>!s.mapped).map(s=>s.name);
 showSheet('乡镇地图说明',
 note('本图用历史乡镇轮廓展示监测结果，边界经过简化，部分乡镇经历过更名、合并或拆分。请勿用于勘界、确权或执法认定。')+
 box(district(selection)+' · 覆盖情况',kv([['名录乡镇街道',subareas[selection].length+' 个'],['已匹配轮廓',subareas[selection].filter(x=>x.rings).length+' 个']])+
 (missing.length?text('仅列表展示 · '+missing.join('、')):'')+
 (selection===130426?text('原涉城镇边界已调整，缺少可靠的拆分数据，该片区在图上留空。'):'')+
 text('按县级代码与乡镇名称匹配台账，无法对应的记录单列为“未匹配乡镇”，仍计入全县汇总。灰色表示没有实收记录。'),'Map')+
 box('数据来源',text('<a href="https://github.com/rooma1989/china_geo_data" target="_blank" rel="noopener noreferrer">中国乡镇 GeoJSON · rooma1989</a> 提供历史轮廓。乡镇名称和区县归属参照 <a href="https://www.xzqh.org/show/china/2026/13/130400.html" target="_blank" rel="noopener noreferrer">行政区划网 · 邯郸市</a> 整理。')+text('演示数据按乡镇分配虚拟农户，村名、数量与风险均为模拟。区县与乡镇沿用相同风险分级。')+button('rules','查看分级与核算说明','link'),'Database'))
}

// The county view fills the workspace; the smaller panel remains available in the dashboard.
let countyFocus=false,returnToScreen=false,mapMetric='rate',mapEntry=null;
const countyMetrics=[
 ['rate','待核查占比',r=>r.supply?pct(r.rate):'—'],
 ['gap','待核查量',r=>ton(r.gap,1)+' 吨'],
 ['request','上报量',r=>ton(r.request,1)+' 吨'],
 ['high','积压预警',r=>num(r.high)+' 批'],
 ['people','监测农户',r=>num(r.people)+' 户']
];
function measureLabel(r){
 if(!r.records&&mapMetric!=='people')return '—';
 return countyMetrics.find(m=>m[0]===mapMetric)[2](r)
}
function metricSelector(){
 return '<div class="metric-tabs" role="group" aria-label="地图标注指标">'+countyMetrics.map(([key,title])=>
  `<button data-go="metric:${key}" aria-pressed="${mapMetric===key}">${metricGlyph(key,14)}${title}</button>`).join('')+'</div>'
}
function focusInfo(){
 const s=localTotals(current,currentFields),name=townName()||district(selection);
 const noShape=townId&&!geoRanks.find(a=>a.code===townId)?.mapped;
 const stats=[
  ['监测农户','户',num(s.people),'nav:1'],['上报量','吨',ton(s.request,1),'nav:2'],
  ['已核实','吨',ton(s.confirmed,1),'go:2:4'],['待核查量','吨',ton(s.gap,1),'gaps'],
  ['待核查占比','',s.supply?pct(s.rate):'—','balance'],['积压预警','批',num(s.high),'go:3:0']
 ];
 return `<section class="card focus-info">
  <div class="focus-title"><h2>${icon('MapPin',18)}<strong>${name}</strong>${badge(s.risk,riskNames[s.risk]||'暂无数据')}</h2>
   ${townId?button('town:0',icon('ArrowLeft',13)+'全域','more','查看整个'+district(selection)):'<span class="muted">'+(selection?subareas[selection].length+' 个乡镇街道':'18 个区县')+'</span>'}</div>
  ${noShape?'<div class="no-geo">暂无对应边界，仅展示台账汇总</div>':''}
  <div class="focus-stats">${stats.map(([k,u,v,act],i)=>button(act,`<span>${metricGlyph(['people','request','confirmed','gap','rate','high'][i])}${k}${u?' ('+u+')':''}</span><b>${v}</b>`)).join('')}</div>
  <div class="focus-actions">${button(townId?'local':'nav:1',icon(townId?'TableProperties':'UsersRound',15)+(townId?'查看村级明细':'农户台账'),'localbtn')}${button('nav:3',icon('Siren',15)+'风险预警','btn')}${button('track:all',icon('History',15)+'跟踪','btn')}</div>
 </section>`
}
function countyWorkspace(){
 return `<div class="county-workspace">${mapPanel()}<aside class="focus-sidebar">${focusInfo()}${dailyTrend(true)}${rankPanel()}</aside></div>`
}
function mapHeading(controls){
 const viewSwitch='<div class="seg"><button id="solid" data-go="map:solid" class="on">3D</button><button id="flat" data-go="map:flat">2D</button></div>';
 if(!countyFocus)return heading('Map',selection?district(selection)+' · 乡镇风险':'区域风险分布',button('rules',icon('Info',15),'muted','风险分级说明')+controls,viewSwitch);
 const compact=townId&&!enlarged?button('local',townName()+' · 村级明细'+icon('ChevronRight',13),'quick-town'):'';
 const expanded=enlarged&&selection?button('region:0',icon('ArrowLeft',14)+'返回全市','back'):'';
 return `<div class="map-top"><h2>${icon('Map',20)}${district(selection)} · ${selection?'乡镇分布':'区县分布'}${button('rules',icon('Info',15),'muted','风险分级说明')}${expanded}</h2>${compact}${metricSelector()}${viewSwitch}</div>`
}
function selectMetric(key){
 if(!countyMetrics.some(m=>m[0]===key))return;
 mapMetric=key;
 document.querySelectorAll('.metric-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.go==='metric:'+key)));
 mapCtrl?.action('labels');
}
function syncRegionMotion(){
 const node=$('.county-workspace');
 const start=mapEntry;
 mapEntry=null;
 if(!node||!start||matchMedia('(prefers-reduced-motion: reduce)').matches||!node.animate)return;
 const box=node.getBoundingClientRect();
 const x=clamp(start.x-box.left,0,box.width),y=clamp(start.y-box.top,0,box.height);
 // A single zoom from the selected county. No animation on subsequent township changes.
 node.animate([{opacity:.25,transform:'scale(.67)',transformOrigin:x+'px '+y+'px'},{opacity:1,transform:'scale(1)',transformOrigin:x+'px '+y+'px'}],{duration:350,easing:'cubic-bezier(.18,.8,.25,1)'})
}
