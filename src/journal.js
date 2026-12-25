// 在同一收获季、作物和来源内，用稳定的业务键关联连续全量快照。
const caseTypes={
 harvest:['收割逾期','CalendarClock','核对地块实收记录或有效延期凭证'],
 inventory:['库存待核','Warehouse','补充有效盘点、库容和复核日期，或提供出库后的处理凭证'],
 family:['农户累计超限','UsersRound','逐批核对全户已过处理期的余量'],
 batch:['批次积压','Siren','核对积压批次的补报和库存变化'],
 proof:['核验异常','FileSearch','比对凭证、作业面积、分摊和损耗'],
 over:['账面超额','Scale','核实转入、处理量及库存是否重复'],
 peer:['亩产偏离','Network','核对实收面积、折标产量和同类样本']
};
const caseKey=(type,id,ref)=>JSON.stringify([type,id,ref]);
const subjectPlot=r=>r.plot||r.batch;
const casePhase=e=>e.closed?'已销号':e.hold&&e.raised?'已升级 · '+e.hold:e.hold|| (e.raised?'已升级':e.log.length>1?'跟踪中':'待跟踪');
const householdHit=r=>r.family?.high;
function gatherCases(rows,fields){
 const index=new Map(),farms=group(rows,r=>r.id),plots=group([...rows,...fields],r=>caseKey('harvest',r.id,subjectPlot(r)));
 const observe=(r,type,ref,hit,note,values={})=>{
  const key=caseKey(type,r.id,ref);
  index.set(key,{key,type,ref,hit,note,id:r.id,name:r.name,code:r.code,town:r.town,village:r.village,...values})
 };
 for(const rs of plots.values()){
  const pending=rs.filter(r=>r.uncut>0).sort((a,b)=>b.harvestPlan.days-a.harvestPlan.days);
  const r=pending[0]||rs[0],p=r.harvestPlan,harvestedMu=sum(rs.filter(x=>x.batch),'mu');
  const requiredMu=harvestedMu+sum(pending,'uncut');
  const original=p?.target||'缺少预计日期';
  const note=!p?'同地块实收 '+num(harvestedMu,1)+' 亩，未收面积为零':original+' 预计收割 · '+num(sum(pending,'uncut'),1)+' 亩未收'+(r.extension?' · 延期至 '+r.extension.until:'')+(p.days?' · 逾期 '+p.days+' 天':'');
  observe(r,'harvest',subjectPlot(r),!!p?.days,note,{requiredMu,harvestedMu,unharvested:!!pending.length,extended:!!r.extension,baseline:p?.target||'',batch:r.batch,fieldIndex:r.fieldIndex})
 }
 for(const [id,rs] of farms){
  const r=rs[0],f=r.family;
  observe(r,'family',id,f.high,f.batches.length+' 批过期 · 待查 '+ton(f.gap,3)+' 吨 / '+pct(f.rate)+(f.high&&!f.single?' · 仅累计触发':''),{members:f.batches,gap:f.gap,rate:f.rate})
 }
 for(const r of rows){
  const record=(type,hit,note,other)=>observe(r,type,r.batch,!!hit,note,{batch:r.batch,gap:r.gap,plot:r.plot,...other});
  record('inventory',r.stockReason,(r.stockReason||'库存已核对')+' · 申报 '+ton(r.stockDeclared,3)+' 吨 · 核实 '+ton(r.stock,3)+' 吨',{declared:r.stockDeclared,verified:r.stock,confirmed:r.confirmed,expiredDue:r.expiredDue});
  record('batch',r.high,'待查 '+ton(r.gap,3)+' 吨 / '+pct(r.rate)+' · 已核实 '+ton(r.confirmed,3)+' 吨');
  record('proof',r.checkIssue,(r.checkIssue?r.issues.filter(t=>t!==r.stockReason&&!['余量超限','库存到期','账面超额','亩产偏离'].includes(t)).join('、')||'待补凭证':'核验通过')+' · 待补证 '+ton(r.pending,3)+' 吨',{request:r.request,confirmed:r.confirmed,refs:r.reports.map(p=>p.proof).filter(Boolean)});
  record('over',r.over,'超额 '+ton(r.over,3)+' 吨');
  record('peer',r.outlier,'亩产 '+num(r.unit,1)+' kg/亩 · 同类 '+r.peer.size+' 批',{sufficient:r.peer.size>=10&&r.peer.unit>0})
 }
 return index
}
function caseHold(old,now){
 if(!now||old.plot&&old.plot!==now.plot)return '缺少原记录';
 if(old.type==='family'&&old.members.some(k=>!now.members.includes(k)))return '缺少原批次';
 if(old.type==='harvest'&&!now.hit){
  if(now.unharvested&&now.extended)return '延期观察';
  if(now.unharvested||now.harvestedMu+1e-7<old.requiredMu)return '待确认实收'
 }
 if(old.type==='inventory'&&!now.hit&&old.declared>now.declared&&now.gap>0&&now.verified+now.confirmed<old.declared+(old.confirmed||0))return '出库待核';
 if(old.type==='proof'&&!now.hit&&old.request>now.confirmed&&now.gap>0&&old.refs.some(key=>!now.refs.includes(key)))return '原上报待核';
 if(old.type==='peer'&&!now.sufficient)return '样本不足';
 return ''
}
function advanceCases(book,at,rows,fields){
 if(book.asOf&&at<book.asOf)throw Error('该收获季已有更晚快照，不能倒退预警记录');
 const index=gatherCases(rows,fields),cases=book.cases.slice();
 const active=new Map(),history=new Set();
 cases.forEach((e,i)=>{history.add(e.key);if(!e.closed)active.set(e.key,i)});
 for(const [key,i] of active){
  const prev=cases[i],now=index.get(key),hold=caseHold(prev,now);
  const next={...prev,...(hold?{}:now),hold,log:prev.log.slice(),last:at};
  if(prev.type==='harvest')next.requiredMu=Math.max(prev.requiredMu||0,now?.requiredMu||0);
  const push=(what,why)=>next.log.push({at,what,why});
  if(hold){
   if(prev.hold!==hold){
    const need=hold==='待确认实收'?' · 原登记 '+num(next.requiredMu,1)+' 亩':'';
    push(hold,(now?.note||'快照未包含原对象')+need+'，保留原预警')
   }
  }else if(!now.hit){
   next.closed=at;
   push('自动销号',now.note+' · 复算后不再触发该项规则')
  }else if(now.note!==prev.note||prev.hold||JSON.stringify(now.refs)!==JSON.stringify(prev.refs)){
   push('更新复核',now.note)
  }
  if(!next.closed&&!next.raised&&daysBetween(at,prev.since)>=rules.escalate){
   next.raised=at;push('预警升级','自首次发现已满 '+rules.escalate+' 天，尚未解除')
  }
  cases[i]=next
 }
 for(const [key,now] of index){
  if(!now.hit||active.has(key))continue;
  cases.push({...now,hold:'',since:at,last:at,log:[{at,what:history.has(key)?'再次触发':'首次预警',why:now.note}]})
 }
 return {asOf:at,cases}
}
const newBook=()=>({asOf:'',cases:[]});
// 历史演示只保留当时已实收的批次，晚于该日的上报暂视作尚未收到。
function priorDemo(data){
 const asOf=dateAt(data.asOf,-8)+' 16:30';
 const batches=data.batches.filter(b=>b.harvested<=asOf).map(b=>{
  const x={...b};
  if(b.reports)x.reports=b.reports.filter(p=>p.time<=asOf);
  else if(b.time>asOf){for(const k of reportKeys)delete x[k];Object.assign(x,noReport)}
  if(x.inventory?.checkedAt>asOf)delete x.inventory;
  return x
 });
 const past={...data,asOf,batches},rr=calculate(past);
 return advanceCases(newBook(),asOf,rr,planted(past,rr))
}
