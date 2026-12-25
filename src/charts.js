// Offline charts. We keep counts and kilograms unrounded until display.
const palette=['#67e5d0','#86bbff','#ffbd7c','#af9dff','#ff8885'];
const dot=(color,name)=>`<span class="chart-key"><i style="--ink:${color}"></i>${name}</span>`;
const chartKeys=series=>`<div class="chart-keys">${series.map(([name,color])=>dot(color,name)).join('')}</div>`;
const chartBlank=t=>`<div class="chart-blank">${t}</div>`;
const graphPanel=(title,body,cls='',aside='',sym='ChartColumn')=>`<section class="card graph ${cls}">${heading(sym,title,'',aside)}${body}</section>`;
let trendWindow=14,chartsVisible=true;
function axisFor(peak){
 const rough=Math.max(peak,.04)/4,step=10**Math.floor(Math.log10(rough));
 const unit=[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*step>=rough)||10;
 return step*unit*4
}
function axisText(n){
 return num(n,n>=10?1:2).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')
}
function axisGrid(peak){
 return `<div class="axis-grid" aria-hidden="true">${[4,3,2,1,0].map(i=>`<div><span>${axisText(i*peak/4)}</span></div>`).join('')}</div>`
}
function tipBox(label,series,values,unit='吨'){
 return `<span class="plot-tip"><strong>${esc(label)}</strong>${series.map(([name,c],i)=>`<span>${dot(c,name)}<b>${num(values[i],unit==='吨'?2:0)} ${unit}</b></span>`).join('')}</span>`
}
function lines(dates,series,compact=false){
 const n=dates.length,ceiling=axisFor(Math.max(...series.flatMap(([, ,v])=>v)));
 const x=i=>(i+.5)*100/n,y=v=>100-v/ceiling*100;
 const paths=series.map(([name,c,values],j)=>{
  const points=values.map((v,i)=>[x(i)*8,y(v)*2].join(',')).join(' ');
  const active=tab!==4||j===mode;
  return `<polygon points="${x(0)*8},200 ${points} ${x(n-1)*8},200" fill="${c}" opacity="${active?.065:.015}"/><polyline points="${points}" fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round" opacity="${active?1:.7}" vector-effect="non-scaling-stroke" stroke-width="${active?2.25:1.55}"/>`
 }).join('');
 const columns=dates.map((day,i)=>{
  const vals=series.map(s=>s[2][i]);
  const label=day+'，'+series.map(([name],k)=>name+' '+num(vals[k],2)+' 吨').join('，');
  const side=x(i)<33?'tip-left':x(i)>67?'tip-right':'';
  const tick=i===0||i===n-1||i%Math.ceil(n/7)===0&&i<n-2;
  return `<div class="line-cell ${side}" role="img" aria-label="${label}" tabindex="0">
   ${series.map(([,c],k)=>`<i style="--ink:${c};top:${y(vals[k])}%"></i>`).join('')}
   ${tick?`<small class="${i&&i!==n-1&&i%(Math.ceil(n/7)*2)!==0?'minor-day':''}">${day}</small>`:''}
   ${tipBox(day,series,vals)}</div>`
 }).join('');
 return `<div class="plot lineplot ${compact?'compact':''}">${axisGrid(ceiling)}
 <svg aria-hidden="true" viewBox="0 0 800 200" preserveAspectRatio="none">${paths}</svg><div class="line-cells">${columns}</div></div>`
}
function dailyTrend(compact=false){
 const n=compact?7:trendWindow;
 const dates=Array.from({length:n},(_,i)=>dateAt(data.asOf,i+1-n)),byDay=new Map(dates.map(d=>[d,[0,0,0]]));
 // Deduct transfers inside the selected area on the donor's reporting date.
 const scope=new Set(current.map(r=>r.batch));
 for(const r of current){
  const h=byDay.get(r.harvested);
  if(h)h[0]+=r.made;
  let internal=sum(r.outbound||[],id=>scope.has(id)?byBatch.get(id).incoming:0);
  for(const p of r.reports){
   const offset=p.kind===3?Math.min(p.confirmed,internal):0;
   internal-=offset;
   const q=byDay.get(p.time.slice(0,10));
   if(q){q[1]+=p.request-offset;q[2]+=p.confirmed-offset}
  }
 }
 const series=[['产生量',palette[1]],['上报量',palette[3]],['已核实',palette[0]]].map(([label,c],i)=>[label,c,dates.map(d=>byDay.get(d)[i]/1000)]);
 const title=compact?'近 7 天 · 吨':'秸秆产生与上报趋势';
 const controls=compact?chartKeys(series):`<div class="seg">${[7,14,30].map(k=>button('days:'+k,k+' 天',n===k?'on':'')).join('')}</div>`;
 const note=compact?'':`<div class="plot-head">${chartKeys(series)}<span class="muted">产生量按收割日，上报与核实量按上报日 · 吨</span></div>`;
 const plot=current.length?lines(dates.map(d=>d.slice(5)),series,compact):chartBlank('当前范围暂无实收批次');
 return graphPanel(title,note+plot,compact?'trend-mini':'daily',controls,'ChartSpline')
}
const ageGroups=['0–3 天','4–7 天','8–14 天','15 天以上'];
function ageChart(items){
 const values=[0,0,0,0];
 for(const r of items)values[r.age<=3?0:r.age<=7?1:r.age<=14?2:3]+=r.gap;
 const total=sum(values,x=>x),top=Math.max(1,...values);
 const body=`<div class="age-list">${ageGroups.map((name,i)=>{
  const c=palette[[0,1,2,4][i]],v=values[i];
  return `<div style="--ink:${c}"><span>${name}</span><div class="track"><i style="width:${v/top*100}%"></i></div><strong>${ton(v,1)}</strong><em>${total?pct(v/total):'—'}</em></div>`
 }).join('')}</div>`;
 return graphPanel('待核查量按收割天数分布',total?body:chartBlank('当前范围无待核查量'),'ages','<span class="muted">吨 / 占比</span>','CalendarClock')
}
function statusPie(items){
 const labels=listLabels(),total=items.length,unit=tab===1?'户':'笔';
 let start=0,arcs='',list='';
 for(const [id,tone] of statusCards[tab]){
  const n=items.filter(r=>statusMatch(r,id)).length,p=total?n/total:0,c=palette[[0,2,4,1,3][tone]];
  const selected=id===filter,active=filter<0||!statusCards[tab].some(([i])=>i===filter)||selected;
  const tip=labels[id]+' '+num(n)+' '+unit+'，'+(total?pct(p):'暂无占比');
  if(n)arcs+=`<circle data-go="filter:${id}" cx="70" cy="70" r="56" fill="none" pathLength="100" stroke="${c}" opacity="${active?1:.38}" stroke-width="${selected?21:16}" stroke-dasharray="${p*100-Math.min(.65,p*20)} 100" stroke-dashoffset="${-start*100}"><title>${tip}</title></circle>`;
  start+=p;
  list+=`<button class="pie-option ${selected?'selected':''}" data-go="filter:${id}" aria-pressed="${selected}" title="${tip}">${dot(c,labels[id])}<b>${num(n)}</b><em>${total?pct(p):'—'}</em></button>`
 }
 const body=`<div class="pie-wrap"><div class="pie">
  <svg viewBox="0 0 140 140" aria-hidden="true"><g transform="rotate(-90 70 70)"><circle cx="70" cy="70" r="56" fill="none" stroke="#203946" stroke-width="16"/>${arcs}</g></svg>
  <div><b>${num(total)}</b>${tab===1?'农户':'上报记录'} (${unit})</div></div>
  <div class="pie-options">${list}</div></div>`;
 return graphPanel(tab===1?'农户风险分布':'核验状态分布',body,'breakdown','<span class="muted">点击筛选</span>','ChartPie')
}
function byRegion(items){
 const risk=tab===3,unit=risk?'批':'吨';
 const grouped=group(items,r=>townId?r.village:selection?townKey(r):r.code);
 const regions=Array.from(grouped,([id,rs])=>{
  const name=townId?id:selection?geoRanks.find(s=>s.code===id)?.name||'未匹配乡镇':district(id);
  const high=rs.filter(r=>r.high).length;
  const totals=risk?null:summary(rs.flatMap(r=>r.harvests));
  return {id,name,values:risk?[high,rs.length-high]:[totals.made/1000,totals.confirmed/1000]}
 });
 const score=d=>risk?d.values[0]+d.values[1]:d.values[0];
 const top=regions.sort((a,b)=>score(b)-score(a)).slice(0,8);
 const series=risk?[['积压预警',palette[4]],['需关注',palette[2]]]:[['产生量',palette[1]],['已核实',palette[0]]];
 const ceiling=risk?Math.max(4,Math.ceil(Math.max(0,...top.map(score))/4)*4):axisFor(Math.max(0,...top.flatMap(d=>d.values)));
 const bars=top.map(({id,name,values},i)=>{
  const x=(i+.5)/top.length;
  const action=townId?'chartVillage':(selection?'town:':'region:')+id;
  const label=name+'，'+series.map(([t],j)=>t+num(values[j],risk?0:2)+unit).join('，');
  return `<button class="bar-group ${x<.33?'tip-left':x>.67?'tip-right':''}" aria-label="${esc(label)}" data-go="${action}" data-village="${esc(name)}">
   <span class="bar-pair">${values.map((v,k)=>`<i style="--ink:${series[k][1]};height:${v/ceiling*100}%"></i>`).join('')}</span>
   <small>${esc(name)}</small>${tipBox(name,series,values,unit)}</button>`
 }).join('');
 const area=townId?'村庄':selection?'乡镇':'区县';
 const body=`<div class="plot-head">${chartKeys(series)}<span class="muted">${risk?'按预警数':'按产生量'}${regions.length>8?'取前 8 名':'排序'} · ${unit}</span></div>
 <div class="plot barplot ${risk?'stacked':''}">${axisGrid(ceiling)}<div class="bar-groups">${bars}</div></div>`;
 return graphPanel(area+(risk?'预警批次分布':'秸秆产生与核实量'),items.length?body:chartBlank('暂无匹配记录'),'regional','<span class="muted">点击柱形查看'+area+'</span>')
}
function byChannel(items){
 const series=[['已核实',palette[0]],['待补证',palette[2]]];
 const values=channels.map((_,i)=>{
  const matches=items.filter(r=>r.kind===i);
  return [sum(matches,'confirmed'),sum(matches,'pending')];
 });
 const top=Math.max(1,...values.map(([a,b])=>a+b));
 const rows=values.map(([a,b],i)=>{
  const selected=i===kind,tip=channels[i]+'，上报 '+ton(a+b)+' 吨，已核实 '+ton(a)+' 吨，待补证 '+ton(b)+' 吨';
  return `<button class="channel-stack ${selected?'selected':''}" data-go="chartKind:${i}" aria-pressed="${selected}" title="${tip}" aria-label="${tip}">
   <span>${channels[i]}</span><span class="track">${[a,b].map((v,j)=>`<i style="--ink:${series[j][1]};width:${v/top*100}%"></i>`).join('')}</span>
   <b>${ton(a,1)}</b><b>${ton(b,1)}</b></button>`
 }).join('');
 const body=`<div class="channel-chart"><div class="channel-head"><span>处理方式</span><span>上报量 (吨)</span>${chartKeys(series)}</div>${rows}</div>`;
 return graphPanel('各处理方式核验进度',items.some(r=>r.time)?body:chartBlank(filter===5?'未上报批次尚无处理方式':'暂无上报记录'),'channel-graph','<span class="muted">点击处理方式筛选</span>','ChartColumnIncreasing')
}
function updateListCharts(candidates,items){
 const el=$('#list-charts');
 if(!chartsVisible){el.innerHTML='';return}
 // Each interactive chart excludes its own filter, while all other filters remain active.
 if(tab===3)updateStatusCards(candidates);
 const left=tab===2?byChannel(kind<0?items:listCandidates(true).filter(r=>statusMatch(r,filter))):byRegion(items);
 el.innerHTML=left+(tab===3?ageChart(items):statusPie(candidates))
}
function scenarioChart(ongoing){
 const dates=Array.from({length:period},(_,i)=>dateAt(data.asOf,i+1).slice(5));
 const series=scenarios.map((t,i)=>{
  const byDate=Array(period).fill(0);
  for(const r of ongoing){
   const pred=forecast(r,i);
   if(pred.due<=period)byDate[pred.due-1]+=pred.weight
  }
  let total=0;
  return [t,palette[[0,2,1][i]],byDate.map(v=>(total+=v)/1000)]
 });
 const options=series.map(([t,c,values],i)=>`<button data-go="mode:${i}" aria-pressed="${mode===i}">${dot(c,t)}<b>${num(values.at(-1),1)} <small>吨</small></b></button>`).join('');
 const body=`<div class="scenario-compare">${lines(dates,series)}<div class="scenario-totals">${options}</div></div>`;
 return graphPanel('不同天气情景下的累计秸秆产生量',ongoing.length?body:chartBlank('暂无待收地块'),'scenarios','<span class="muted">未来 '+period+' 天 · 吨</span>','ChartSpline')
}

// Keep both sides of a material balance on one scale. The unverified remainder is never a confirmed use.
function compositionBand(label,series,base){
 const total=sum(series,item=>item[1]);
 const spans=series.map(([name,v,c])=>`<i style="--ink:${c};width:${v/base*100}%" title="${name} ${ton(v,3)} 吨"></i>`).join('');
 const legend=series.map(([name,v,c])=>dot(c,name+' '+ton(v,2))).join('');
 return `<div class="composition"><div>${label}<b>${ton(total,2)} 吨</b></div><div class="band">${spans}</div><div class="chart-keys">${legend}</div></div>`
}
function materialPlot(s){
 const base=Math.max(s.supply,s.confirmed+s.stock+s.lost,1);
 const supply=[['期初库存',s.opening,palette[3]],['秸秆产生',s.made,palette[1]],['核实转入',s.incoming,palette[0]]];
 const used=[['核实处理',s.confirmed,palette[0]],['核实库存',s.stock,palette[3]],['核实损耗',s.lost,palette[2]]];
 return box('秸秆收支对比 · 吨',compositionBand('可用量',supply,base)+compositionBand('已核实去向与库存',used,base),'ChartColumn')
}
function proofPlot(r){
 return r.request?compositionBand('本笔核实率 '+pct(r.confirmed/r.request),[['已核实',r.confirmed,palette[0]],['待补证',r.pending,palette[2]]],r.request):''
}
function comparePeer(r,p){
 const pair=(name,a,b,format)=>{
  const max=Math.max(a,b,1e-9);
  const cell=(v,tone,label)=>v==null?'—':shareBar(format(v),v/max,tone,label+' '+format(v));
  return `<tr><td>${name}</td><td>${cell(a,0,'本批次')}</td><td>${cell(b,3,'同类中位数')}</td></tr>`
 };
 const toNum=v=>num(v,1),toPct=v=>pct(v);
 return `<table class="compare"><thead><tr><th>对照项</th><th>本批次</th><th>同类中位数</th></tr></thead><tbody>
 ${pair('亩产 (kg/亩)',r.unit,p.unit,toNum)}
 ${pair('处理进度',r.supply?r.confirmed/r.supply:null,p.progress,toPct)}
 ${pair('待核查占比',r.rate,p.rate,toPct)}
 ${pair('待查量 (kg/亩)',r.gap/r.mu,p.perMu,toNum)}
 </tbody></table>`
}
