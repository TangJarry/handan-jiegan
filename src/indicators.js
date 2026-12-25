// Line drawings for local processing channels and baled straw.
Object.assign(icons,{
 GrowBag:'<path d="M8 6 6 2h12l-2 4M7 6h10m-9 0C6 9 3 12 3 17q0 5 6 5h6q6 0 6-5c0-5-3-8-5-11"/><path d="M9 18c-2-6 4-6 7-8 0 5-1 8-6 7m-2 2 5-5" />',
 Delivery:'<path d="M2 17V5a1 1 0 0 1 1-1h11v13m0-9h4l4 5v4h-2M8 17h8M2 17h2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M5 10h6m-2-2 2 2-2 2"/>',
 StrawBundle:'<path d="M2 7 16 3l6 4v11l-14 4-6-4zM2 7l6 4 14-4M8 11v11M6 6l6 4v10m0-16 6 4v11M2 11l6 4m-6 0 6 4"/>'
});
// Use the same symbols and colours for each metric in maps, tables and detail views.
const statusIcons={
 '已核实':'BadgeCheck','部分核实':'FileCheck2','待补证':'FileSearch','未上报':'Clock3','未收割':'Sprout',
 '正常':'CircleCheck','需关注':'CircleAlert','积压预警':'Siren','暂无数据':'CircleDashed',
 '低风险':'ShieldCheck','中风险':'TriangleAlert','高风险':'OctagonAlert',
 '重复凭证':'Copy','凭证重复':'Copy','核验异常':'FileSearch','待补凭证':'FileSearch','数量不符':'Scale',
 '影像相似':'Image','缺少凭证':'FileSearch','还田面积不符':'Map','地块重合':'Layers',
 '余量超限':'TriangleAlert','账面超额':'Scale','库存到期':'Warehouse','库存待核':'Warehouse','累计超限':'Siren','亩产偏离':'Network'
};
const statusGlyph=(label,fallback='CircleDot',size=14)=>icon(statusIcons[label]||fallback,size);
const metricGlyphs={
 rate:['ChartPie',3],gap:['TriangleAlert',1],request:['ClipboardList',4],
 high:['Siren',2],people:['UsersRound',0],confirmed:['ShieldCheck',0]
};
function metricGlyph(key,size=15){
 const [name,hue]=metricGlyphs[key];
 return `<span class="metric-icon c${hue}">${icon(name,size)}</span>`
}
const channelGlyphs=['Sprout','Wheat','GrowBag','Delivery'];
function channelLabel(i){
 if(!channels[i])return '—';
 return `<span class="channel-label" style="--tone:${colors[i]}">${icon(channelGlyphs[i],16)}${channels[i]}</span>`
}
function issueLabel(t,level,extra=0){
 if(!t)return '—';
 return `<span class="issue-label c${level}">${statusGlyph(t,'CircleAlert',15)}${esc(t)}${extra?' <small>+'+extra+'</small>':''}</span>`
}
function shareBar(value,ratio,tone,label){
 const filled=clamp(ratio*100,0,100);
 return `<span class="share-bar c${tone}" title="${label}"><span>${value}</span><i aria-hidden="true" style="--share:${filled}%"></i></span>`
}
// These IDs also drive the status dropdown. The extra filters remain available there.
const statusCards=[
 null,
 [[0,0],[1,1],[2,2],[4,3]],
 [[0,0],[1,3],[2,1],[5,4]],
 categories.map(([,,tone],id)=>[id,tone])
];
function listLabels(){
 return tab===1?[...grades,'有待核查量','未收割']:tab===2?[...states.slice(0,3),'重复凭证','有核实量',states[3]]:categories.map(c=>c[0])
}
function statusMatch(r,id){
 if(id<0)return true;
 if(tab===1)return id===3?r.gap>0:id===4?!r.batch&&!r.late:!!(r.batch||r.late)&&r.level===id;
 if(tab===2)return id===5?r.state===3:id===4?r.confirmed>0:id===3?r.notes.includes('重复凭证'):r.state===id;
 return categories[id][1](r)
}
// Keep the denominator fixed across status toggles. Scope, keyword and channel change it.
function updateStatusCards(candidates){
 const labels=listLabels(),base=candidates.length,unit=tab===1?'户':tab===2?'笔':'批';
 const groupName=tab===1?'农户':tab===2?'明细':'预警批次';
 const root=$('.status-cards');
 root.innerHTML=statusCards[tab].map(([id,tone])=>{
  const n=candidates.filter(r=>statusMatch(r,id)).length,ratio=base?n/base:0;
  const picked=filter===id,desc=base?pct(ratio):'—';
  const hint=labels[id]+' '+num(n)+' '+unit+'，共 '+num(base)+' '+unit+(tab===3?'。同一批次可有多类预警':'')+'。点击'+(picked?'取消筛选':'查看明细');
  return `<button class="card choice c${tone} ${picked?'picked':''}" aria-pressed="${picked}" data-go="filter:${id}" title="${hint}">
   <span class="status-title">${labels[id]}</span>
   <b>${num(n)}<small>${unit}</small></b>
   <span class="status-share">占${groupName} <em>${desc}</em></span>
   <span class="gauge" aria-hidden="true"><svg class="arc" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3">
   <circle cx="24" cy="24" r="21" opacity=".15"/><circle cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${ratio*100} 100" transform="rotate(-90 24 24)"/></svg>${statusGlyph(labels[id],'CircleDot',23)}</span>
  </button>`
 }).join('')
}
const forecastGlyphs=['CloudSun','Sun','CloudRain'];
const miniSymbols={
 '窗口内待收':['Map',3],'预计粮食':['Wheat',1],'预计秸秆':['StrawBundle',0],'秸秆区间':['ChartColumn',4],'预计产生高峰':['CalendarClock',1],
 '本批上报':['ClipboardList',4],'已核实':['ShieldCheck',0],'待核查':['TriangleAlert',1],'账面超额':['Scale',3]
};
function miniSymbol(t){
 const spec=miniSymbols[t.split(' ')[0]];
 return spec?`<span class="mini-symbol c${spec[1]}">${icon(spec[0],18)}</span>`:''
}

function weatherReadings(w){
 const variables=[
  ['Thermometer','均温','℃',w.temp,w.nextTemp,1],
  ['Droplets','累计降水','mm',w.rain,w.nextRain,3],
  ['Sun','日均辐射','MJ/m²',w.light,w.nextLight,4]
 ];
 return `<div class="met-readings"><div><span>气象指标</span><span>近 7 天实况</span><span>未来 7 天基准预报</span></div>${variables.map(([symbol,label,unit,last,next,tone])=>
  `<div><span class="c${tone}">${icon(symbol,15)}${label} (${unit})</span><b>${last}</b><b>${next}</b></div>`).join('')}</div>`
}
function verifiedBar(r){
 return r.request?shareBar(ton(r.confirmed),r.confirmed/r.request,0,'核实率 '+pct(r.confirmed/r.request)):ton(r.confirmed)
}
function riskClue(r){
 // A batch may have more than one issue. Lead with the issue that matched the filter.
 let label=r.tag;
 if(filter===1)label=r.issues.find(t=>['地块重合','还田面积不符','重复凭证','未上报','待补凭证',...causes].includes(t))||'核验异常';
 else if(filter>=0)label=categories[filter][0];
 return issueLabel(label,filter<0?r.level:categories[filter][2],Math.max(0,r.issues.length-1))
}

