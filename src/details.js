const kv=pairs=>'<div class="kv">'+pairs.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>';

const box=(title,body,i='')=>`<section class="box"><h3>${i?icon(i,17):''}${title}</h3>${body}</section>`;
const note=t=>'<p class="note">'+t+'</p>';
const text=t=>'<p class="desc">'+t+'</p>';
const quantities=(...pairs)=>kv(pairs.map(([t,v])=>[t,ton(v,3)+' 吨']));
const minis=pairs=>'<div class="minis">'+pairs.map(([t,v,c=''])=>`<div><span class="mini-label">${miniSymbol(t)}${t}</span><b class="${c}">${v}</b></div>`).join('')+'</div>';
function dataSheet(){
 showSheet('数据来源与接入',
 note(season===2?'刷新后恢复演示数据。预警历史按来源、收获季和作物保存在本浏览器，重新载入同源快照即可接续。':'当前为模拟收获季。农户、批次、气象、凭证及核验结果均为合成样例，不反映真实情况。')+
 box('当前数据',kv([['监测范围','邯郸市 · '+new Set(rows.map(r=>r.code)).size+' 个区县'],['收获季',esc(data.season+' · '+data.crop)],['快照时间',data.asOf],['农户 / 批次',num(new Set([...byFarmer.keys(),...fieldOwners.keys()]).size)+' 户 / '+num(rows.length)+' 批']]),'Database')+
 box('本地快照',text('下载当前 JSON 作为样例。每份文件对应一个收获季、一种作物。更新农事、气象、收割或补证记录后，重新载入完整快照即可重算。')+
 `<div class="flex actions">${button('template',icon('FileJson',16)+'下载当前 JSON','btn')}${button('import',icon('Upload',16)+'载入快照','btn primary')}${custom?button('demo','返回演示','btn'):''}</div>`+
 (window.showOpenFilePicker?button(watcher?'stopWatch':'watch',icon('RefreshCw',15)+(watcher?'停止自动更新':'选择并跟踪 JSON 文件'),'btn')+text('开启后每 15 秒检查已选择的本地文件。快照变化时重算台账、风险和预测。查看详情或离开页面时暂缓更新。'):'')+
 text('每条 batches 记录对应一个实收批次及分配给该批次的未收面积。尚未开镰的独立地块放在 fields 数组，不与批次重复统计。重量以千克保存，面积以亩保存，日期采用本地时间。农户编号和地块编号请先脱敏。')+
 text('处理方式 kind 依次为 0 还田、1 饲料、2 肥料、3 交付。未上报时 kind 为 −1，time 和 proof 留空字符串，上报量为零。problem 为 −1 表示无异常，0 至 3 依次为凭证重复、数量不符、缺少凭证和影像相似。')+
 text('confirmed 为上游核实量，proofWeight 为凭证上限，allocated 为共用单据的分摊额。netWeight 为净重，moisture 为水分百分数，workedMu 为还田亩数。transferFrom 引用交付方批次号。weather 按区县记录近 7 天和未来 7 天的均温、累计降水及日均辐射。'),'FileJson')+
 box('多渠道、库存与收割',text('新格式在批次内写 reports 数组，每一笔包含 kind、time、request、confirmed、proof、problem 及相应核验字段，不能与批次的旧单笔字段混填。空数组表示未报。可下载演示 JSON 查看样例。')+
 text('库存申报 stock 要有 inventory 对象，包含 proof、checkedAt、capacity、confirmed。due 是复核截止日，超期或无凭证暂不扣减。到期后需要重新盘点。损耗须有 lossProof 且不超过可用量的 2%。')+
 text('未收面积须保留固定地块编号。expectedHarvest 为建档预计日，extension 包含 until、reason、proof。实收时同户同地块转入 batches。文件可设置 sourceId 区分不同来源。')+button('trackingRules','查看跟踪规则','link'),'History')+
 box('监测口径',text('政府端仅展示台账和分析线索。影像比对与单据识别结果来自快照，页面不访问外部模型、农户设备或遥感数据。')+button('rules','查看风险分级与核算公式 '+icon('ChevronRight',14),'link'),'Info')+
 box('地图数据',text('行政区划边界来自 <a target="_blank" rel="noopener noreferrer" href="https://geo.datav.aliyun.com/areas_v3/bound/130400_full.json">阿里云 DataV · 邯郸市</a>。乡镇层参考公开历史轮廓和 2026 年名录，详细来源见县域地图右下角。三维高度和纹理仅用于风险示意，不代表海拔或实测地形。'),'Map'))
}
function rulesSheet(){
 showSheet('监测口径与风险分级',
 note('以下阈值是演示配置。系统生成核查线索，不能据此认定农户违规。')+
 box('区县与乡镇地图',text('按批次正差额之和占区域可用总量的比例着色，按未舍入数值分级。')+
 kv([[badge(2,'高风险'),'占比 ≥ 12%'],[badge(1,'中风险'),'6% ≤ 占比 < 12%'],[badge(0,'低风险'),'占比 < 6%'],[badge(-1,'暂无数据'),'无实收批次']]),'Map')+
 box('农户与批次',text('收割超过 7 天，且待核查量超过 5 吨、占批次可用量超过 10%，触发积压预警。按户另算本季所有超过 7 天的批次，汇总正差额，同样应用数量和占比两个门槛。')+
 text('库存到期、凭证疑点、数量超额及同类亩产偏离单列为关注线索。多个原因可同时命中，风险页按批次去重。'),'Siren')+
 box('逾期与销号',text('预计收割日后有 3 天确认期。有凭证的延期按核准期限判断。预警自首次发现满 7 天仍未消除则升级。系统按新快照复核，缺失记录继续跟踪。')+
 button('trackingRules','查看跟踪和销号规则 '+icon('ChevronRight',14),'link'),'History')+
 box('多渠道上报与库存',text('同一实收批次可有多笔处理记录。共用凭证须分摊且不得超过凭证额度。还田量受作业面积限制，净重按含水率折算。')+
 text('有效期内库存取申报量、盘点量、库容三者最小值。缺少盘点、凭证重复或过期均暂不扣减。损耗须有凭证且不超过可用量的 2%。'),'Warehouse')+
 box('物料平衡',text('可收集产生量 ＝ 折标粮食 × 草谷比 × 可收集系数。秸秆统一折算为含水率 15% 的风干重。')+
 text('可用量 ＝ 期初库存 ＋ 产生量 ＋ 核实转入。差额 ＝ 可用量 − 核实处理量 − 已核实库存 − 核实损耗。正差额待核查，负差额另列为账面超额。')+
 text('待补证量是上报量和核实量之差，不能在待核查量上再加一次。区县和全市汇总分别抵消范围内已匹配的户间转入及交付。核验列表保留原始批次。')+button('balance','查看当前范围物料平衡 '+icon('ChevronRight',14),'link'),'Scale')+
 box('区域对照',text('本季同村、相近播期、相同灌溉和受灾条件的批次进行对比。不满 10 批时扩大到区县，仍不足则不判定偏离。亩产与中位数相差超过 25% 时提示复查。'),'Network'))
}
function balanceSheet(){
 let s=summary(current);
 showSheet(areaLabel()+' · 物料平衡',
 minis([['待核查 (吨)',ton(s.gap),'c1'],['账面超额 (吨)',ton(s.over),'c3']])+
 materialPlot(s)+box('来源 · 吨',quantities(['期初库存',s.opening],['本季可收集秸秆',s.made],['核实转入',s.incoming],['可用总量',s.supply]),'Wheat')+
 box('去向 · 吨',quantities(['已核实处理',s.confirmed],['期末库存',s.stock],['核实损耗',s.lost],['收支净差额',s.supply-s.confirmed-s.stock-s.lost]),'Scale')+
 note('批次正负差额分别汇总，净差额等于待核查量减去账面超额。已抵消区域内户间流转 '+ton(s.internal,3)+' 吨。')+
 box('上报核验',quantities(['农户上报',s.request],['待补证',s.pending])+button('gaps','查看有待核查量的农户 '+icon('ChevronRight',14),'link'),'ClipboardCheck'))
}
function rankingSheet(){
 showSheet('全市区县风险排行',
 text('按待核查量占可用量的比例排序，选择任意区县查看监控数据。')+
 table(['排名','区县','风险等级','农户 (户)','上报量 (吨)','待核查 (吨)','占比'],ranking,s=>tr('region:'+s.code,[ranking.indexOf(s)+1,s.name,badge(s.risk,riskNames[s.risk]||'暂无数据'),num(s.people),ton(s.request),ton(s.gap),s.records?pct(s.rate):'—']),'wideTable'),true)
}
function profile(r,all){
 const s=summary(all),remaining=fieldOwners.get(r.id)||[];
 s.uncut+=sum(remaining,'uncut');
 return box('农户档案',kv([['农户编号',esc(r.id)],['所属地区','邯郸市 '+district(r.code)],['所在村镇',esc(r.town+' '+r.village)],['作物 / 品种',esc(data.crop+' · '+(r.variety||'未填'))],['本季已收 / 未收',num(s.mu,1)+' 亩 / '+num(s.uncut,1)+' 亩'],['收割批次',s.records+' 批']]),'Contact')+
 all.concat(remaining).filter(x=>x.harvestPlan?.days).map(x=>caseLink('harvest',x,subjectPlot(x))).join('')+
 familyBox(r)+materialPlot(s)+box('全户本季汇总',quantities(['秸秆产生量',s.made],['农户上报量',s.request],['核实处理量',s.confirmed],['期末库存',s.stock],['待核查量',s.gap],['账面超额',s.over]),'ClipboardList')+
 (remaining.length?box('未收割地块',remaining.map(f=>button('field:'+f.fieldIndex,esc(f.plot)+' · '+num(f.uncut,1)+' 亩 · 查看预测','link')).join(''),'Sprout'):'')+
 box('收割与上报记录',table(['收割批次','收割日','上报 (吨)','待查 (吨)','状态'],all,x=>tr('detail:'+x.batch+':1',[x.batch,x.harvested.slice(5),ton(x.request),ton(x.gap),badge(x.level,grades[x.level])]),'dense'),'History')
}
function ledger(r){
 return box('收割批次',kv([['地块编号',esc(r.plot||'未提供')],['播种日期',r.sow],['收割日期',r.harvested+'  ·  已收 '+r.age+' 天'],['已收面积',num(r.mu,1)+' 亩'],['实收亩产',num(r.unit,1)+' kg/亩'],['折标粮食',ton(r.grain,3)+' 吨']]),'Wheat')+
 box('可收集秸秆产生量',kv([['草谷比 / 可收集系数',r.ratio+' / '+r.collect]])+
 note(ton(r.grain,3)+' × '+r.ratio+' × '+r.collect+' ≈ '+ton(r.made,3)+' 吨'),'Scale')+
 stockBox(r)+materialPlot(r)+box('批次物料平衡',quantities(['期初库存',r.opening],['本期产生',r.made],['核实转入',r.incoming],['可用量',r.supply],['已核实 · '+reportName(r),r.confirmed],['期末库存',r.stock],['核实损耗',r.lost],['差额',r.delta])+
 note(r.over?'超额 '+ton(r.over,3)+' 吨，请复查重复扣减、来源漏记或测算偏差。':r.gap?'待核查量为 '+ton(r.gap,3)+' 吨，尚未核实的上报不扣减余额。':'本批次收支相符。')+
 relatedLinks([...(r.outbound||[]),...(r.transferFrom?[r.transferFrom]:[])],'户间交接'),'Warehouse')+
 (r.uncut?futureBox(r):'')
}
function relatedLinks(ids,t){
 return ids.length?`<div class="related"><h4>${t}</h4>${ids.map(id=>{let x=byBatch.get(id);return button('detail:'+x.batch+':3',icon('Link2',14)+esc(x.name)+' · '+x.batch+icon('ChevronRight',14),'link')}).join('')}</div>`:''
}
function proof(r){
 if(!r.time)return box('尚未上报',text('收割日 '+r.harvested+'，已过 '+r.age+' 天。'+(r.high?'余量已超过积压预警阈值。':'暂未触发积压预警。'))+quantities(['产生量',r.made],['库存量',r.stock],['待核查量',r.gap])+note('尚无处理去向或凭证记录，等待农户填报。'),'ClipboardList');
 const abnormal=r.state!==0;
 const reason=[ '比对交接明细，排查合并运输或分户拆单。','核对申报重量、单据净重和折标口径。','补充缺失的作业记录或签收材料。','核对原始影像、拍摄时间及地块编号。'];
 return box('农户上报',proofPlot(r)+kv([['上报时间',r.time],['上报方式',channelLabel(r.kind)],['地块',esc(r.plot||'未提供')],['所在位置',esc(district(r.code)+' '+r.town+' '+r.village)]])+quantities(['本次上报',r.request],['证据支持',r.confirmed],['待补证',r.pending]),'ClipboardList')+
 box('核验依据',kv([['材料类型',evidence[r.kind]],['凭证编号',esc(r.proof)],...(r.workedMu==null?[]:[['作业面积',num(r.workedMu,1)+' 亩 / '+num(r.mu,1)+' 亩'],['按面积估算还田量',ton(r.made*r.workedMu/r.mu,3)+' 吨']]),...(r.netWeight==null?[]:[['净重 / 实测水分',ton(r.netWeight,3)+' 吨 / '+num(r.moisture,1)+'%'],['按 15% 水分折标',ton(round(r.netWeight*(100-r.moisture)/85),3)+' 吨']]),['上游核实量',ton(r.upstream,3)+' 吨'],['核验状态',verify(r)],['凭证查重',r.shared?'已校验共单分摊':r.related.length?'另有 '+r.related.length+' 批使用':r.notes.includes('重复凭证')?'本批凭证重复':'未发现重复'],['核验标记',r.notes.join('、')||'无异常'],['支持比例',r.request?pct(r.confirmed/r.request):'—']])+
 text('本页读取核验摘要，未接入原始影像或票据。以核实量、凭证上限和折标重的最小值入账。多批次同时申请核销同一凭证时，需明确分摊，未分摊的数量暂不扣减。')+relatedLinks(r.related,'同凭证批次'),'FileSearch')+
 box('补证进度',note(abnormal?((r.pending?'待补 '+ton(r.pending,3)+' 吨。':'存在关联线索。')+(r.issues.includes('还田面积不符')?'核对还田面积与该地块实收量。':reason[r.problem]||reason[r.notes.includes('重复凭证')?0:2])):'申报数量已全部核实，无待补证量。')+text('农户在上报端补交或更正材料。政府端读取更新后的核验结果，只读跟踪。'),'FileCheck2')
}
function changeNote(r){
 const last=previous?.get(r.batch);
 if(!last||last.id!==r.id||season!==2)return '';
 const differences=[];
 for(const [k,t] of [['request','上报'],['confirmed','已核实'],['pending','待补证'],['gap','待查'],['stock','库存']]){
   if(last[k]!==r[k])differences.push([t+' (吨)',ton(last[k],3)+' → '+ton(r[k],3)])
 }
 if(last.proof!==r.proof)differences.push(['凭证更新',esc(last.proof)+' → '+esc(r.proof)]);
 if(last.level!==r.level)differences.push(['风险变化',grades[last.level]+' → '+grades[r.level]]);
 return differences.length?box('快照变化 · '+priorTime+' 至今',kv(differences),'History'):''
}
function trace(r){
 let p=r.peer,dev=p.unit?(r.unit/p.unit-1):0;
 return familyBox(r)+box('本批预警依据',`<div class="chips">${r.issues.map(t=>badge(t==='余量超限'?2:1,t)).join('')||badge(0,'本批未触发预警')}</div>`+
 kv([['收割天数 > 7 天',r.age+' 天'],['待核查量 > 5 吨',ton(r.gap,3)+' 吨'],['占可用量 > 10%',pct(r.rate,2)],['积压判断',r.high?'三项均满足，触发预警':'未同时满足三项条件']])+
 (r.expired?note('库存 '+ton(r.stockDeclared,3)+' 吨，已超过 '+r.due+' 复核日。'):'')+(r.over?note('账面超额 '+ton(r.over,3)+' 吨，建议核对来源和扣减记录。'):''),'Siren')+
 changeNote(r)+box('区域群体关联',text(r.peerScope+'同类 '+p.size+' 个批次 · '+esc(data.crop)+' · '+(r.irrigated?'有灌溉':'无灌溉')+' · '+(r.hurt?'受灾':'未报灾'))+
 comparePeer(r,p)+
 text(p.size<10?'同类样本不足，不判断偏离。':'亩产相对中位数偏差 '+(dev>0?'+':'')+pct(dev)+'。'+(r.outlier?'超过 25%，需复核收割数据。':'未超出 25% 参考范围。'))+
 relatedLinks(r.related,'同凭证批次')+relatedLinks(r.plotMatches||[],'相同地块编号')+relatedLinks([...(r.outbound||[]),...(r.transferFrom?[r.transferFrom]:[])],'户间交接')+
 (r.related.length?note('先查拼车、共用磅单及拆分记录。关联只作为核查线索。'):''),'Network')+
 box('批次时间线','<ol class="timeline">'+[[r.sow,'播种建档 · '+esc(r.variety||data.crop)],[r.harvested,'确认收割 · 产生 '+ton(r.made)+' 吨'],...r.reports.filter(p=>p.time).sort((a,b)=>a.time.localeCompare(b.time)).map(p=>[p.time,'农户上报 · '+channels[p.kind]+' '+ton(p.request)+' 吨']),[data.asOf,'本次快照 · 已核实 '+ton(r.confirmed)+' 吨，待补证 '+ton(r.pending)+' 吨']].map(([t,v])=>'<li><small>'+t+'</small>'+v+'</li>').join('')+'</ol>','History')
}
function detail(id,which,position=0){
 let r=byBatch.get(id),all=byFarmer.get(r.id);detailId=id;sub=which;
 const late=all.concat(fieldOwners.get(r.id)||[]).filter(x=>x.harvestPlan?.days);
 const level=which===0?Math.max(...all.map(x=>x.level)):r.level;
 const tabs=['农户档案','物料平衡','上报核验','风险溯源'];
 showSheet('农户详情',`<div class="identity flex"><span class="avatar">${icon('UserRound',24)}</span><div><h2>${esc(r.name)} ${which===0&&r.family.high?badge(2,'农户累计超限'):which===0&&late.length?badge(2,'收割逾期'):badge(level,grades[level])}</h2><span class="dim">${esc(district(r.code)+' · '+r.town+' · '+r.village)}</span></div></div>
 <div class="batchbar flex">${esc(data.season)} · ${esc(data.crop)} ${selectBox('batch','Layers',all.map(x=>opt(x.batch,x.batch,x.batch===id?id:'')).join(''))}</div>
 ${minis([['本批上报 (吨)',ton(r.request)],['已核实 (吨)',ton(r.confirmed),'c0'],['待核查 (吨)',ton(r.gap),'c1']])}
 <div class="tabs">${tabs.map((t,i)=>button('sub:'+i,icon(['Contact','Scale','ClipboardCheck','Network'][i],16)+t,i===sub?'current':'')).join('')}</div>${which===2?multiProof(r,position):[profile,ledger,proof,trace][which](r,all)}`)
}

const scenarios=['基准预报','高温少雨','持续降雨'];
function projection(){
 return current.concat(currentFields).filter(r=>r.uncut>0).map(r=>({...r,pred:forecast(r,mode)})).filter(r=>r.pred.due<=period)
}
function fieldSheet(r){
 const owned=byFarmer.get(r.id)?.[0];
 showSheet('地块收割预测',
 box('农户与地块',kv([['农户',esc(r.name+' · '+r.id)],['地块',esc(r.plot||r.batch)],['地区',esc(district(r.code)+' '+r.town+' '+r.village)],['作物 / 播种',esc(data.crop+' · '+r.sow)],['滚动预测收割日',dateAt(data.asOf,forecast(r,mode).due)]]),'Sprout')+
 futureBox(r)+(owned?button('detail:'+(r.batch||owned.batch)+':0','查看农户实收档案 '+icon('ChevronRight',15),'btn'):''))
}
function futureBox(r){
 const f=forecast(r,mode),w=r.met;
 return harvestBox(r)+box('剩余地块预测 · '+scenarios[mode],kv([['未收割面积',num(r.uncut,1)+' 亩'],['历史 / 校准参考亩产',num(r.historical,1)+' / '+num(r.regionalUnit,1)+' kg/亩'],['灌溉 / 受灾',r.waterEvents+' 次 / '+(r.hurt?'有':'无')],['估计粮食产量',ton(f.grain)+' 吨'],['秸秆预测区间',ton(f.low)+' – '+ton(f.upper)+' 吨'],['预计收割窗口',dateAt(data.asOf,Math.max(1,f.due-2)).slice(5)+' 至 '+dateAt(data.asOf,f.due+2).slice(5)]])+
 (w?weatherReadings(w):text('缺少气象记录，采用默认气象条件。'))+note('未收割预测不计入实收台账。'),'CloudSun')
}
function modelSheet(){
 showSheet('预测方法与范围',note('当前使用演示估算公式和情景参数，尚未使用当地多年试验数据标定。区间是示意误差带。')+
 box('产量与收割日',text('未收地块亩产以农户历史亩产 65% 和区县参考亩产 35% 混合。参考值取排除亩产异常、待补证和账面超额后的实收亩产中位数，缺失时回退历史值。')+
 text('气象修正使用实况及预报的均温、降水和辐射，农事修正结合灌溉、施肥、受灾和倒伏。以历史生育天数减去已生长天数，根据温度、降雨、倒伏及补种情况修正预计收割日。'),'Sprout')+
 box('情景模拟',text('基准读取区县气象快照。高温少雨将预报均温上调 4 ℃、周降水调整为 1 mm。持续降雨将预报均温下调 3 ℃、周降水调整为 90 mm。')+
 text('预测秸秆量 ＝ 修正亩产 × 未收面积 × 草谷比 × 可收集系数。示意误差为 ±9%，受灾时 ±16%，缺失气象时采用默认值并按 ±20% 估算。'),'CloudSun')+
 box('更新与汇总',text('仅对独立未收割地块和已建档批次的剩余未收面积估算，按预计收割日归入 7、15 或 30 天窗口。更新快照或切换情景时重算。实际确认收割后更新未收面积，另记实收批次。'),'CalendarClock'))
}
function predictions(){
 const ongoing=current.concat(currentFields).filter(r=>r.uncut),f=projection(),days=Array.from({length:period},(_,i)=>{
   const g=f.filter(r=>r.pred.due===i+1);
   return {date:dateAt(data.asOf,i+1).slice(5),weight:sum(g,r=>r.pred.weight),grain:sum(g,r=>r.pred.grain),low:sum(g,r=>r.pred.low),upper:sum(g,r=>r.pred.upper)}
 });
 const peak=days.reduce((m,d)=>d.weight>m.weight?d:m), total=sum(days,'weight');
 const axis=Math.ceil(Math.max(100,...days.map(d=>d.upper))/100000)*100;
 const projections=Array.from(group(f,r=>selection?townKey(r):r.code),([code,rs])=>({code,amount:sum(rs,r=>r.pred.weight),mu:sum(rs,'uncut'),grain:sum(rs,r=>r.pred.grain),low:sum(rs,r=>r.pred.low),upper:sum(rs,r=>r.pred.upper)})).sort((a,b)=>b.amount-a.amount);
 const key=(choices,active,cmd)=>'<div class="seg">'+choices.map((t,j)=>button(cmd+':'+(cmd==='mode'?j:t),(cmd==='mode'?icon(forecastGlyphs[j],16):'')+t+(cmd==='period'?' 天':''),(cmd==='mode'?j:t)===active?'on':'')).join('')+'</div>';
 const predictionsChart=`<div class="projection">
 <div class="axis">${[4,3,2,1,0].map(k=>'<span>'+num(axis*k/4)+'</span>').join('')}</div>
 <div class="columns">${days.map((d,i)=>`<div class="col" tabindex="0">
 <div class="pillar" style="height:${d.weight/10/axis}%"></div><i class="interval" style="bottom:${d.low/10/axis}%;height:${(d.upper-d.low)/10/axis}%"></i>
 <div class="ctip"><b>${d.date}</b><br>秸秆 ${ton(d.weight)} 吨<br>区间 ${ton(d.low,1)} – ${ton(d.upper,1)} 吨<br>粮食 ${ton(d.grain)} 吨</div>
 <small>${i%Math.ceil(period/10)===0?d.date:''}</small></div>`).join('')}</div></div>`;
 return `<div class="harvest-alert">${icon('CalendarClock',19)}<span>待收地块 <b>${num(ongoing.length)}</b> 块</span><span>逾期未确认 <b class="c1">${latePlots().length}</b> 块</span>${button('track:harvest','查看收割逾期'+icon('ChevronRight',14),'more')}</div><section class="card pred">
 ${heading('ChartSpline','未收割产量预测',button('model',icon('Info',15),'muted','预测方法'),key([7,15,30],period,'period'))}
 <div class="pctrl">${key(scenarios,mode,'mode')}<span class="dim">情景估算 · 不计入实收台账</span></div>
 ${minis([['窗口内待收 (亩)',num(sum(f,'uncut'),1)],['预计粮食 (吨)',ton(sum(days,'grain'),1)],['预计秸秆 (吨)',ton(total,1),'c0'],['秸秆区间 (吨)',ton(sum(days,'low'),0)+' – '+ton(sum(days,'upper'),0)],['预计产生高峰',total?peak.date:'—','c1']])}
 </section><div class="grid predictGrid">
 <section class="card">${heading('ChartColumn','每日预计产生量','<span class="muted">单位 · 吨</span>','<span class="muted">竖线表示估算区间</span>')}${total?predictionsChart:empty()}</section>
 <section class="card">${heading('CloudSun','预测依据','',more('model','方法说明'))}
 <div class="basis">${kv([['气象数据',ongoing.length?new Set(ongoing.filter(r=>r.met).map(r=>r.code)).size+' 个区县 · 周汇总':'暂无'],['当前情景',`<span class="weather-state">${icon(forecastGlyphs[mode],16)}${scenarios[mode]}</span>`],['模拟截止',dateAt(data.asOf,period)],['未收总面积',num(sum(ongoing,'uncut'),1)+' 亩'],['窗口内农户',new Set(f.map(r=>r.id)).size+' 户']])}
 ${note('结合历史亩产、同区县实收、灌溉、灾损及气象实况和预报。气象和农事记录随快照更新。')}</div></section>
 ${scenarioChart(ongoing)}
 <section class="card">${heading('Map','区域收割预测','',townId?button('town:0','全部乡镇','link'):selection?button('region:0','返回全市','link'):'')}
 ${table([selection?'乡镇 / 街道':'区县','待收 (亩)','预计粮食 (吨)','预计秸秆 (吨)','估算区间 (吨)'],projections,d=>tr(townId?'local':(selection?'town:':'region:')+d.code,[selection?geoRanks.find(s=>s.code===d.code).name:district(d.code),num(d.mu,1),ton(d.grain),shareBar(ton(d.amount),total?d.amount/total:0,0,'占窗口预测总量 '+(total?pct(d.amount/total):'—')),ton(d.low,1)+' – '+ton(d.upper,1)]))}</section>
 <section class="card">${heading('CalendarClock','近期预计收割','',more('export','导出明细'))}
 ${table(['农户','预计日期','待收 (亩)','预计秸秆 (吨)'],f.sort((a,b)=>a.pred.due-b.pred.due).slice(0,10),r=>tr(r.batch?'future:'+r.batch:'field:'+r.fieldIndex,[bname(r),dateAt(data.asOf,r.pred.due).slice(5),num(r.uncut,1),ton(r.pred.weight)]))}</section></div>`
}
