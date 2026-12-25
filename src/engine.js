// 数量以公斤存储，处理、库存等均为含水率 15% 的秸秆折标重。
// 每行对应一个已收批次及其剩余未割面积。按户分组只在计算完单批差额后进行。
const channels=['粉碎还田','饲料化','肥料化','交付转出'];
const evidence=['还田作业单','投喂称重记录','堆肥投料记录','交付磅单'];
const causes=['凭证重复','数量不符','缺少凭证','影像相似'];
const dayMs=86400000;
const dateAt=(date,offset)=>new Date(Date.parse(date.slice(0,10))+offset*dayMs).toISOString().slice(0,10);
const daysBetween=(a,b)=>Math.round((Date.parse(a.slice(0,10))-Date.parse(b.slice(0,10)))/dayMs);
const round=Math.round,clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const sum=(rs,k)=>rs.reduce((s,r)=>s+(typeof k==='function'?k(r):r[k]),0);
const group=(list,key)=>{const by=new Map();for(let r of list){const k=key(r);if(!by.has(k))by.set(k,[]);by.get(k).push(r)}return by};
const district=code=>areas.find(a=>a.code==code)?.name||'邯郸市';
const median=arr=>{arr.sort((a,b)=>a-b);return (arr[Math.floor(arr.length/2)]+arr[Math.floor((arr.length-1)/2)])/2};
const riskNames=['低风险','中风险','高风险'];
const rules={harvestGrace:3,escalate:7,lossCap:.02,grace:7,tons:5,share:0.1,mid:0.06,high:0.12};
const num=(v,n=0)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:n,maximumFractionDigits:n});
const ton=(v,n=2)=>num(v/1000,n);
const pct=(v,n=1)=>num(v*100,n)+'%';
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function demo(season){
  const autumn=season===1,rand=rng(20411+season),ri=(l,h)=>l+Math.floor(rand()*(h-l+1)),pick=a=>a[ri(0,a.length-1)];
  const day=autumn?'2026-10-12':'2026-06-18',data={version:1,asOf:day+' 16:30',season:autumn?'2026 年秋收':'2026 年夏收',crop:autumn?'玉米':'小麦',batches:[]};
  const family='张王李刘马贾常杜赵陈孙杨郭武董田冯韩高秦申宋闫周崔胡邢魏许曹袁郑',given='建国 志强 海涛 晓梅 玉芬 国庆 立新 志华 永军 文杰 志刚 振华 淑芳 桂兰 明远 伟 俊杰 红霞 金玲 晓峰 玉明 强 志远 军 建峰 志鹏 俊霞 海军 长青 国强 东升 秀荣 健民 雪梅 福顺 立伟 振东 振国 建民 志刚 志新 国栋 晓玲 保军 宏伟 鹏飞'.split(' '),
  villages='东关村 西街村 南庄村 北街村 小屯村 河北村 新庄村 王庄村 张庄村 李庄村 南关村 前屯村 后营村 北城村'.split(' ');
  let n=0;
  areas.forEach(({code},i)=>{
    const counts=[101,70,64,86,171,258,188,179,340,129,183,156,164,137,148,317,212,246];
    const baseRisk=[.023,.018,.019,.035,.071,.078,.041,.152,.162,.028,.031,.084,.025,.034,.043,.091,.139,.02];
    const stress=baseRisk[(i+(autumn?5:0))%18];
    for(let j=0;j<counts[i];j++){
      n++;
      const id='HD'+String(100000+n),name=pick(family)+pick(given);
      const irrigated=rand()<.76, hurt=rand()<.08, split=rand()<.12, acres=ri(16,185);
      const planting=autumn?'2026-06-13':'2025-10-12',sow=dateAt(planting,ri(-6,6)),age=ri(0,17);
      for(let b=0;b<1+Number(split);b++){
        let offset=b?ri(0,age):age,mu=split?(b?Math.ceil(.35*acres):Math.floor(.65*acres)):acres;
        const uncut=(b===Number(split)&&rand()<.35)?ri(5,66):0;
        const historical=ri(465,531)+(autumn?87:0),unit=round((historical+ri(-40,37))*(hurt?.69:1)*(irrigated?1:.945)*(rand()<.019?.61:1));
        const ratio=autumn?1.12:1.02,collect=autumn?.82:.84,grain=mu*unit,total=round(grain*ratio*collect);
        const opening=rand()<.21?ri(1,14)*100:0, incoming=rand()<.06?ri(2,15)*100:0;
        const ready=total+opening+incoming,stock=rand()<.53?round(ready*rand()*.18):0;
        const lost=rand()<.08?round(ready*.008):0;
        const kind=pick([0,0,0,0,1,1,2,3,3,3]);
        const pending=rand()<.133,problem=pending?pick([1,1,2,2,3]):-1;
        let frac=stress*(.1+rand()*1.4);
        if(rand()<.36)frac=rand()<.5?0:stress*1.85;
        if(pending)frac+=rand()*.14+.018;
        if(rand()<.025&&!pending)frac=-.055;
        let confirmed=Math.max(0,ready-stock-lost-round(frac*ready));
        const request=confirmed+(pending?round((ready-stock-lost-confirmed)*.78):0);
        const harvested=dateAt(day,-offset),posted=dateAt(harvested,ri(0,offset)),time=posted+' '+String(ri(7,15)).padStart(2,'0')+':'+String(ri(0,59)).padStart(2,'0');
        const batch=(autumn?'Q':'X')+'26-'+String(10000+n*2+b),r={id,name,code,batch,sow,mu,uncut,irrigated,hurt,historical,grain,harvested,time,ratio,collect,opening,incoming,stock,lost,kind,request,confirmed,problem,proof:'P'+batch.replace('-',''),due:dateAt(harvested,ri(12,34)),waterEvents:ri(0,3)};
        if(j===5&&b===0&&i%2===0){
          const match=data.batches.find(x=>x.code===code&&x.id!==id);
          r.proof=match.proof;r.kind=match.kind;r.confirmed=0;r.problem=0;
        }
        data.batches.push(r);
      }
    }
  });
  // 演示用的相邻农户往往有相似的作业进度。分组不改变原始批次重量和区县总量。
  const draw=rng(30109);
  for(const [code,records] of group(data.batches,r=>r.code)){
    const local=[...subareas[code]];
    for(let j=local.length-1;j>0;j--){
      let k=Math.floor(draw()*(j+1));[local[j],local[k]]=[local[k],local[j]]
    }
    const farmers=[...group(records,r=>r.id).values()].map(batches=>{
      const r=batches[0],gap=1-(r.confirmed+r.stock+r.lost)/(r.grain*r.ratio*r.collect+r.opening+r.incoming);
      return {batches,progress:gap+draw()*.32}
    });
    for(let j=0;j<farmers.length;j+=local.length){
      farmers.slice(j,j+local.length).sort((a,b)=>a.progress-b.progress).forEach(({batches},i)=>{
        for(const b of batches){b.town=local[i].name;b.village=villages[(i+Math.floor(j/(local.length*6)))%villages.length]}
      })
    }
  }
  const weather=areas.map(({code},i)=>({
    code,temp:autumn?18+i%4:24+i%6,rain:(i*9+3)%38,light:13+i%7,
    nextTemp:autumn?18+i%5:25+i%5,nextRain:(i*4+7)%35,nextLight:15+i%6
  }));
  data.weather=weather;
  const donors=new Map();
  for(let r of data.batches){
    const k=Number(r.batch.slice(4)),cycle=daysBetween(day,r.sow);
    r.plot=r.id+'-'+(k%2+1);r.variety=autumn?'夏玉米':'冬小麦';
    r.previousDays=cycle+2+(k*17)%21;
    r.reseed=k%23===0;r.fertilized=k%9!==0;r.lodged=r.hurt&&!!(k%2);
    if(k%137===0&&r.kind!==3&&r.problem===-1){
      r.request=0;r.confirmed=0;r.time='';r.proof='';r.kind=-1;
    }
    r.proofWeight=r.confirmed;
    if(r.kind===0){
      r.workedMu=Math.min(r.mu,Math.ceil(Math.min(r.confirmed,r.grain*r.ratio*r.collect)*r.mu/Math.max(1,round(r.grain*r.ratio*r.collect))));
    }else if(r.confirmed>0){
      r.moisture=12+k%22;
      r.netWeight=Math.ceil(r.confirmed*.85/(1-r.moisture/100));
    }
    if(r.kind===3&&r.problem===-1&&r.confirmed>5000&&k%3===0)donors.set(r.code,r);
    if(r.incoming>0&&donors.has(r.code)){
      const source=donors.get(r.code);
      if(source.harvested<=r.harvested&&source.id!==r.id){r.transferFrom=source.batch;donors.delete(r.code)}
    }
  }
  // 未开镰地块独立建档，不产生空白的实收或上报记录。
  data.fields=[];
  for(let r of data.batches)if(r.uncut&&Number(r.batch.slice(4))%5===0){
    const {id,name,code,town,village,sow,uncut,irrigated,hurt,waterEvents,historical,ratio,collect,previousDays,variety,reseed,fertilized,lodged}=r;
    data.fields.push({id,name,code,town,village,sow,uncut,irrigated,hurt,waterEvents,historical,ratio,collect,previousDays,variety,reseed,fertilized,lodged,plot:'F'+r.batch});
    r.uncut=0;
  }
  // 演示数据保留旧版单笔格式，并加入多次上报、盘点差异和延期样本。
  const proofs=group(data.batches,r=>r.proof);
  data.batches.forEach((r,i)=>{
   if(r.stock){
    r.inventory={proof:'INV-'+r.batch,checkedAt:r.harvested,capacity:i%47?r.stock+300:round(r.stock*.6),confirmed:r.stock};
    if(i%71===8)delete r.inventory
   }
   if(r.lost)r.lossProof='LOSS-'+r.batch;
   if(i>5&&i%9===0&&[1,2].includes(r.kind)&&r.problem===-1&&r.request>500&&proofs.get(r.proof).length===1){
    const first=round(r.request*.6);
    r.reports=[first,r.request-first].map((amount,j)=>({kind:j?3-r.kind:r.kind,proof:r.proof+'-'+(j+1),time:j?r.time:r.harvested+' 06:00',request:amount,confirmed:amount,proofWeight:amount,netWeight:amount,moisture:15,problem:-1}));
    for(const key of reportKeys)delete r[key];
   }
  });
  [...data.fields,...data.batches.filter(r=>r.uncut)].forEach((f,i)=>{
   if(i%8===0){
    f.expectedHarvest=dateAt(day,-(4+i%11));
    if(i%40===0)f.extension={until:dateAt(day,3),reason:'降雨推迟收割',proof:'DELAY-'+i}
   }
  });
  return data;
}
// 只接收本地只读快照。核实量须来自外部核验记录，界面不授予用户审批权限。
function validate(data){
 const fail=msg=>{throw Error('数据校验未通过，'+msg)},date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&isFinite(Date.parse(s))&&dateAt(s,0)===s;
 const stamp=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d ([01]\d|2[0-3]):[0-5]\d$/.test(s)&&date(s.slice(0,10));
 const str=x=>typeof x==='string'&&x.trim()&&x.length<=50&&!/[<>\x00-\x1f]/.test(x);
 if(data?.version!==1||!stamp(data.asOf)||!str(data.season)||!str(data.crop)||!Array.isArray(data.batches)||(data.fields!==undefined&&!Array.isArray(data.fields))||!(data.batches.length+(data.fields?.length||0))||data.batches.length+(data.fields?.length||0)>50000)fail('请检查版本、日期、作物和批次列表');
 if(data.weather!==undefined){
   if(!Array.isArray(data.weather)||new Set(data.weather.map(w=>w?.code)).size!==data.weather.length)fail('每个区县最多一条气象记录');
   for(const w of data.weather)if(!w||!areas.some(a=>a.code===w.code)||['temp','rain','light','nextTemp','nextRain','nextLight'].some(k=>!Number.isFinite(w[k])||w[k]<-50||w[k]>10000))fail('气象数据错误');
 }
 if(data.sourceId!==undefined&&!str(data.sourceId))fail('来源编号无效');
 const qty=v=>Number.isFinite(v)&&v>=0&&v<=1e8;
 function checkWindow(r){
    if(r.expectedHarvest!==undefined&&(!date(r.expectedHarvest)||r.expectedHarvest<r.sow))fail('预计收割日无效');
    if(r.extension!==undefined){
      const e=r.extension,expected=r.expectedHarvest||(r.previousDays?dateAt(r.sow,r.previousDays):null);
      if(!e||!expected||!date(e.until)||e.until<=expected||!str(e.proof)||!str(e.reason))fail('延期须注明新日期、原因和凭证')
    }
 }
 const ids=new Set(),owners=new Map(),transfers=new Map();
 data.batches.forEach((r,i)=>{
   let err=s=>fail('第 '+(i+1)+' 行的'+s+'无效');
   if(!r||!areas.some(a=>a.code===r.code))err('区县');
   for(let k of ['id','name','batch','town','village'])if(!str(r[k]))err(k);
   if(!/^[a-zA-Z0-9_-]+$/.test(r.batch)||ids.has(r.batch))err('批次号');
   ids.add(r.batch);
   for(const k of ['plot','variety','transferFrom'])if(r[k]!==undefined&&!str(r[k]))err(k);
   if(r.previousDays!==undefined&&(!qty(r.previousDays)||r.previousDays>730))err('历史生育天数');
   for(const k of ['reseed','fertilized','lodged'])if(r[k]!==undefined&&typeof r[k]!=='boolean')err(k);
   if(r.transferFrom)transfers.set(r.transferFrom,(transfers.get(r.transferFrom)||0)+r.incoming);
   let identity=[r.name,r.code,r.town,r.village].join('/');
   if(owners.has(r.id)&&owners.get(r.id)!==identity)err('农户身份');
   owners.set(r.id,identity);
   for(let k of ['mu','uncut','grain','opening','incoming','stock','lost','historical','waterEvents','ratio','collect'])if(!Number.isFinite(r[k])||r[k]<0||r[k]>1e8)err(k);
    if(r.reports!==undefined&&(!Array.isArray(r.reports)||r.reports.length>100||reportKeys.some(k=>r[k]!==undefined)))err('多笔上报请仅使用 reports 数组，不能与单笔字段混填');
    for(const p of r.reports??[r]){
     if(!p||![-1,0,1,2,3].includes(p.kind)||![-1,0,1,2,3].includes(p.problem)||![p.request,p.confirmed].every(qty)||p.confirmed>p.request)err('上报数量或类型');
     if(p.kind===-1?(r.reports!==undefined||p.time!==''||p.proof!==''||p.request!==0):(!str(p.proof)||!stamp(p.time)||p.time>data.asOf||p.time<r.harvested))err('凭证号或上报时间');
     for(const key of ['proofWeight','netWeight','moisture','workedMu','allocated'])if(p[key]!==undefined&&!qty(p[key]))err(key);
     if((p.moisture===undefined)!==(p.netWeight===undefined)||p.moisture>=100||p.workedMu>r.mu)err('凭证重量、水分或作业面积');
    }
    const inv=r.inventory;
    if(inv!==undefined&&(!inv||!str(inv.proof)||!date(inv.checkedAt)||inv.checkedAt<r.harvested||inv.checkedAt>data.asOf||!qty(inv.capacity)||!qty(inv.confirmed)))err('库存盘点');
    if(r.lossProof!==undefined&&!str(r.lossProof))err('损耗凭证');
    if(!date(r.sow)||!date(r.harvested)||!date(r.due)||r.harvested>data.asOf||r.sow>r.harvested)err('事件日期');
    if(!r.mu||!r.historical||r.ratio<=0||r.ratio>10||r.collect>1||[r.hurt,r.irrigated].some(x=>typeof x!=='boolean'))err('类型、数量或参数');
    checkWindow(r);
 });
 const plots=new Set(data.batches.map(r=>r.plot).filter(Boolean));
 for(const f of data.fields||[]){
    if(!f||!areas.some(a=>a.code===f.code)||!['id','name','town','village','plot'].every(k=>str(f[k]))||plots.has(f.plot)||!date(f.sow)||f.sow>data.asOf)fail('未收割地块编号、日期或地区错误');
    if(['uncut','historical','waterEvents','ratio','collect','previousDays'].some(k=>!Number.isFinite(f[k])||f[k]<0||f[k]>1e8)||f.uncut===0||!f.historical||f.ratio<=0||f.ratio>10||f.collect>1||[f.hurt,f.irrigated].some(x=>typeof x!=='boolean'))fail('未收割地块面积或参数错误');
    if(f.previousDays>730)fail('历史生育天数无效');checkWindow(f);
    const identity=[f.name,f.code,f.town,f.village].join('/');
    if(owners.has(f.id)&&owners.get(f.id)!==identity)fail('未收割地块与农户身份不符');
    owners.set(f.id,identity);plots.add(f.plot)
 }
 const caps=evaluateReports(data.batches);
 const sources=new Map(data.batches.map(r=>[r.batch,r]));
 for(let r of data.batches)if(r.transferFrom){
  const source=sources.get(r.transferFrom);
  if(!source||source.id===r.id||source.harvested>r.harvested||sum(caps.get(source.batch).filter(p=>p.kind===3),'confirmed')<transfers.get(r.transferFrom))fail('批次 '+r.batch+' 的转入来源、时间或数量不符');
 }
 return data;
}
// 上报明细按凭证全局限额，批次的产量、库存和损耗始终只入账一次。
const reportKeys=['kind','time','proof','problem','request','confirmed','proofWeight','netWeight','moisture','workedMu','allocated'];
const noReport={kind:-1,time:'',proof:'',problem:-1,request:0,confirmed:0};
function evaluateReports(input){
 const grouped=new Map(),index=new Map();
 for(const b of input){
  const records=b.reports===undefined?[b]:b.reports.length?b.reports:[noReport];
  const reports=records.map((p,position)=>{
   const row=Object.fromEntries(reportKeys.map(k=>[k,p[k]]));
   Object.assign(row,{batch:b.batch,position,upstream:p.confirmed,notes:[],related:[]});
   if(p.proof){
    const key=p.proof.trim().toUpperCase();
    if(!index.has(key))index.set(key,[]);
    index.get(key).push(row)
   }
   return row
  });
  grouped.set(b.batch,reports)
 }
 for(const list of index.values()){
  const used=list.filter(r=>r.upstream>0),shared=used.length>1;
  const cap=Math.min(...used.map(p=>Math.min(p.proofWeight??Infinity,p.netWeight==null?Infinity:round(p.netWeight*(100-p.moisture)/85))));
  const allocated=shared&&isFinite(cap)&&used.every(p=>p.allocated!==undefined)&&sum(used,'allocated')<=cap;
  const refs=[...new Set(list.map(r=>r.batch))];
  for(const p of list){
   if(list.length>1){
    p.related=refs.filter(k=>k!==p.batch).slice(0,40);
    p.shared=allocated;
    if(!allocated)p.notes.push('重复凭证')
   }
   if(p.problem===0&&!allocated&&!p.notes.includes('重复凭证'))p.notes.push('重复凭证');
   else if(p.problem>0)p.notes.push(causes[p.problem]);
   const blocked=p.problem===2||p.problem===3||p.problem===0&&!allocated||shared&&!allocated;
   p.confirmed=blocked?0:Math.min(p.upstream,cap,p.allocated??Infinity);
   if(p.confirmed<p.upstream&&!p.notes.length)p.notes.push('凭证额度不足')
  }
 }
 for(const b of input){
  const reports=grouped.get(b.batch),made=round(b.grain*b.ratio*b.collect);
  const returns=reports.filter(p=>p.kind===0),excess=sum(returns,p=>p.workedMu||0)>b.mu+1e-7;
  let left=made;
  for(const p of reports){
   if(p.kind===0){
    const limit=excess?0:Math.min(left,round(made*(p.workedMu||0)/b.mu));
    if(p.confirmed>limit||excess||!p.workedMu)p.notes.push('还田面积不符');
    p.confirmed=Math.min(p.confirmed,limit);left-=p.confirmed
   }
   p.pending=p.request-p.confirmed;
   p.state=p.kind===-1?3:!p.pending&&!p.notes.length?0:p.confirmed>0?1:2;
  }
 }
 return grouped
}
function harvestPlan(r,date){
 if(!r.uncut)return null;
 const target=r.expectedHarvest||(r.previousDays?dateAt(r.sow,r.previousDays):null);
 const deadline=r.extension?.until||(target?dateAt(target,rules.harvestGrace):null);
 return {target,deadline,days:deadline?Math.max(0,daysBetween(date,deadline)):0}
}
function stockCheck(b,date,reused,priorDue){
 const evidence=b.inventory,expired=b.stock>0&&date>b.due;
 const stale=priorDue&&evidence&&evidence.checkedAt<=priorDue;
 let reason='';
 if(b.stock){
  if(expired)reason='库存到期';
  else if(!evidence)reason='缺少盘点凭证';
  else if(stale)reason='须重新盘点';
  else if(reused)reason='盘点凭证重复';
  else if(evidence.capacity<b.stock)reason='超出库容';
  else if(evidence.confirmed<b.stock)reason='盘点量不足'
 }
 const stock=!evidence||expired||stale||reused?0:Math.min(b.stock,evidence.confirmed,evidence.capacity);
 return {expired,expiredDue:expired?b.due:priorDue,stock,stockReason:reason,stockDeclared:b.stock,stockPending:b.stock-stock}
}
function calculate(data,history=[]){
 const overdue=new Map(history.filter(e=>e.type==='inventory'&&!e.closed&&e.expiredDue).map(e=>[JSON.stringify([e.id,e.ref]),e.expiredDue]));
 const losses=group(data.batches.filter(b=>b.lost&&b.lossProof),b=>b.lossProof.trim().toUpperCase());
 const date=data.asOf.slice(0,10);
 const weather=new Map((data.weather||[]).map(w=>[w.code,w]));
 const reportsByBatch=evaluateReports(data.batches);
 const inspections=group(data.batches.filter(b=>b.inventory&&b.stock),b=>b.inventory.proof.trim().toUpperCase());
 const rows=data.batches.map(input=>{
   const reports=reportsByBatch.get(input.batch),last=reports.reduce((x,y)=>x.time>=y.time?x:y);
   const inventory=stockCheck(input,date,input.inventory&&inspections.get(input.inventory.proof.trim().toUpperCase())?.length>1,overdue.get(JSON.stringify([input.id,input.batch])));
   const issues=[...new Set(reports.flatMap(p=>p.notes))];
   const d={...input,...last,...inventory,reports,upstream:sum(reports,'upstream'),request:sum(reports,'request'),confirmed:sum(reports,'confirmed'),
    related:[...new Set(reports.flatMap(p=>p.related))],met:weather.get(input.code),outbound:[],plotMatches:[],harvestPlan:harvestPlan(input,date)};
   const made=round(d.grain*d.ratio*d.collect),supply=made+d.opening+d.incoming;
   d.lossDeclared=d.lost;
   if(d.lost&&(!d.lossProof||losses.get(d.lossProof.trim().toUpperCase()).length>1||d.lost>Math.round(supply*rules.lossCap))){issues.push('损耗待核');d.lost=0}
   if(d.stockReason)issues.push(d.stockReason);
   const delta=supply-d.stock-d.lost-d.confirmed,gap=Math.max(0,delta),over=Math.max(0,-delta);
   const age=daysBetween(date,d.harvested),rate=supply?gap/supply:0;
   const state=reports.every(p=>p.state===0)?0:d.kind===-1?3:d.confirmed?1:2;
   const high=age>rules.grace&&gap>rules.tons*1000&&rate>rules.share;
   return {...d,made,supply,delta,gap,over,age,rate,state,high,unit:d.grain/d.mu,pending:d.request-d.confirmed,issues}
 }).sort((a,b)=>b.time.localeCompare(a.time)||a.batch.localeCompare(b.batch));
 const sets=group(rows,r=>r.code+'-'+r.town+'-'+r.village+'-'+r.sow.slice(0,7)+'-'+r.irrigated+'-'+r.hurt);
 const large=group(rows,r=>r.code+'-'+r.sow.slice(0,7)+'-'+r.irrigated+'-'+r.hurt);
 const regional=group(rows,r=>r.code);
 const metrics=new Map();
 const plots=group(rows.filter(r=>r.plot),r=>r.plot);
 const byCode=new Map(rows.map(r=>[r.batch,r]));
 for(const r of rows)if(r.transferFrom){
   const source=byCode.get(r.transferFrom);
   (source.outbound??=[]).push(r.batch)
 }
 for(let r of rows){
   let local=sets.get(r.code+'-'+r.town+'-'+r.village+'-'+r.sow.slice(0,7)+'-'+r.irrigated+'-'+r.hurt);
   let ref=local.length>=10?local:large.get(r.code+'-'+r.sow.slice(0,7)+'-'+r.irrigated+'-'+r.hurt);
   if(!metrics.has(ref))metrics.set(ref,{size:ref.length,unit:median(ref.map(x=>x.unit)),rate:median(ref.map(x=>x.rate)),perMu:median(ref.map(x=>x.gap/x.mu)),progress:median(ref.map(x=>x.supply?x.confirmed/x.supply:0))});
   r.peer=metrics.get(ref);r.peerScope=ref===local?'同村':'同区县';
   if(r.plot){
     r.plotMatches=plots.get(r.plot).filter(x=>x.id!==r.id).map(x=>x.batch);
     if(r.plotMatches.length)r.issues.push('地块重合');
   }
   if(r.over>0)r.issues.push('账面超额');
   if(r.state===3)r.issues.push('未上报');
   else if(r.state&&!r.issues.length)r.issues.push('待补凭证');
   r.checkIssue=!!(r.state||r.plotMatches.length||r.issues.includes('损耗待核'));
   r.outlier=r.peer.size>=10&&r.peer.unit>0&&Math.abs(r.unit/r.peer.unit-1)>.25;
   if(r.outlier)r.issues.push('亩产偏离');
   if(r.high)r.issues.push('余量超限');
   r.level=r.high?2:r.issues.length?1:0;
   r.tag=r.high?'余量超限':r.issues[0]||'正常';
   r.regionalUnit=0;
 }
 for(const set of regional.values()){
    const usable=set.filter(r=>!r.outlier&&r.unit>0&&!r.over&&r.state===0);
    const avg=usable.length?median(usable.map(r=>r.unit)):0;
    set.forEach(r=>r.regionalUnit=avg||r.historical);
 }
 for(const sets of group(rows,r=>r.id).values()){
   const mature=sets.filter(r=>r.age>rules.grace),s=summary(mature);
   const family={batches:mature.map(r=>r.batch),gap:s.gap,supply:s.supply,rate:s.rate,
    high:s.gap>rules.tons*1000&&s.rate>rules.share,single:mature.some(r=>r.high)};
   sets.forEach(r=>r.family=family)
 }
 return rows;
}
function planted(data,rows){
 const reference=new Map(rows.map(r=>[r.code,r.regionalUnit]));
 const met=new Map((data.weather||[]).map(w=>[w.code,w]));
 return (data.fields||[]).map((f,i)=>({...f,harvestPlan:harvestPlan(f,data.asOf),fieldIndex:i,batch:null,time:'',met:met.get(f.code),regionalUnit:reference.get(f.code)||f.historical,growingDays:daysBetween(data.asOf,f.sow)}));
}
function summary(rs){
 const s={records:rs.length,people:new Set(rs.map(x=>x.id)).size,alerts:rs.filter(x=>x.level).length};
 for(const k of ['made','mu','grain','request','confirmed','gap','stock','over','opening','incoming','lost','supply','pending','uncut'])s[k]=sum(rs,k);
 const refs=new Set(rs.map(r=>r.batch));
 s.internal=sum(rs,r=>refs.has(r.transferFrom)?r.incoming:0);
 s.confirmed-=s.internal;s.request-=s.internal;s.incoming-=s.internal;s.supply-=s.internal;
 s.rate=s.supply?s.gap/s.supply:0;
 s.risk=!rs.length?-1:s.rate>=rules.high?2:s.rate>=rules.mid?1:0;
 return s;
}
function ranks(rows){
 let gr=group(rows,r=>r.code);
 return areas.map(a=>({...summary(gr.get(a.code)||[]),code:a.code,name:a.name})).sort((a,b)=>b.rate-a.rate||b.gap-a.gap)
}
// 情景演示，实际预测系统可直接替换本函数及天气输入。
function forecast(r,mode=0){
 const w=r.met||{temp:24,rain:20,light:17,nextTemp:24,nextRain:20,nextLight:17};
 const nextTemp=w.nextTemp+(mode===1?4:mode===2?-3:0),rain=mode===1?1:mode===2?90:w.nextRain;
 const light=mode===1?22:mode===2?9:w.nextLight;
 const dry=clamp((32-w.rain-rain)/32,0,1)*(r.irrigated?.02:.09);
 const climate=clamp(1-dry-Math.max(0,rain+w.rain-75)*.0012-Math.max(0,(nextTemp+w.temp)/2-27)*.012+((w.light+light)/2-17)*.003,.65,1.05);
 const farm=(r.hurt?.82:1)*(r.irrigated?1:.96)*(r.lodged?.91:1)*(r.fertilized===false?.96:1)*(1+Math.min(r.waterEvents,3)*.004);
 const growth=(r.historical*.65+r.regionalUnit*.35)*farm*climate;
 const grain=round(growth*r.uncut),weight=round(grain*r.collect*r.ratio);
 const age=r.growingDays??(daysBetween(r.harvested,r.sow)+r.age);
 const remaining=(r.previousDays??age+10)-age+(r.reseed?4:0)+(r.lodged?2:0);
 const normal=age>180?26:20;
 const due=clamp(round(remaining*normal/clamp(.25*w.temp+.5*nextTemp+.25*normal,12,37)+Math.max(0,rain-45)/13),1,60);
 const err=r.hurt?.16:r.met?.09:.2;
 return {grain,weight,due,low:round(weight*(1-err)),upper:round(weight*(1+err)),err,climate,farm}
}
