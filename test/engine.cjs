// node test/engine.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const areas=require('../data/130400.json').features.map(f=>({name:f.properties.name,code:f.properties.adcode}));
const subareas=require('../data/towns.json');
const core=fs.readFileSync(path.join(__dirname,'../src/engine.js'),'utf8');
const {demo,calculate,summary,validate,forecast,ranks,planted}=Function('areas','subareas',core+';return {demo,calculate,summary,validate,forecast,ranks,planted}')(areas,subareas);
const directory=Object.values(subareas).flat();
assert.equal(directory.length,242);
assert.equal(directory.filter(a=>a.rings).length,240);
assert.equal(new Set(directory.map(a=>a.code)).size,242);
const inside=([x,y],ring)=>ring.reduce((inside,[u,v],i)=>{
 const [a,b]=ring[(i+1)%ring.length];
 return (v>y)!=(b>y)&&x<(a-u)*(y-v)/(b-v)+u?!inside:inside
},false);
for(const a of directory.filter(d=>d.rings)){
 assert.ok(a.rings.some(poly=>poly.filter(r=>inside(a.center,r)).length%2===1),a.name);
}
for(let season=0;season<=1;season++){
 const data=validate(demo(season)), rows=calculate(data), all=summary(rows);
 assert.equal(ranks(rows).length,18);
 const recognized=new Set(rows.map(r=>r.code+'-'+r.town));
 for(const [county,parts] of Object.entries(subareas)){
  const countyRows=rows.filter(r=>r.code===+county),total=summary(countyRows);
  const partsTotals=parts.map(a=>{
   assert.ok(recognized.has(county+'-'+a.name),a.name);
   return summary(countyRows.filter(r=>r.town===a.name));
  });
  for(const k of ['gap','people','made','records','over','stock','pending']){
   assert.equal(partsTotals.reduce((v,t)=>v+t[k],0),total[k],county+'-'+k)
  }
 }
 assert.equal(all.gap-all.over,all.supply-all.stock-all.lost-all.confirmed);
 assert.equal(all.request-all.confirmed,all.pending);
 assert.equal(all.people,3149);
 assert.ok(all.internal>0);
 for(const r of rows){
    assert.equal(r.delta,r.gap-r.over);
    assert.equal(r.supply,r.made+r.incoming+r.opening);
    assert.ok(r.pending>=0);
    const pred=forecast(r);
    assert.ok(pred.upper>=pred.weight&&pred.weight>=pred.low);
    assert.ok(pred.due>0&&pred.due<=60);
 }
}
const data=demo(0);
const base={...data.batches[0],harvested:'2026-06-09',time:'2026-06-11 10:50',opening:0,incoming:0,request:20000,confirmed:20000,stock:0,lost:0,grain:30000,ratio:1,collect:1,problem:-1,kind:3};
for(let k of ['proofWeight','workedMu','moisture','netWeight','transferFrom','inventory','expectedHarvest','extension'])delete base[k];
const run=(updates,other=[])=>calculate(validate({...data,batches:[{...base,...updates},...other]}));
assert.ok(run({})[0].high);
assert.ok(!run({harvested:'2026-06-11'})[0].high);
assert.ok(!run({grain:25000})[0].high);
const counted={grain:60000,stock:34000,due:'2026-06-25',inventory:{proof:'I-1',checkedAt:'2026-06-17',capacity:34000,confirmed:34000}};
assert.ok(!run(counted)[0].high);
assert.ok(run({...counted,inventory:undefined})[0].high);
assert.equal(run({grain:18000})[0].over,2000);
assert.equal(run({proofWeight:16000})[0].pending,4000);
assert.equal(run({netWeight:17000,moisture:25})[0].confirmed,15000);
assert.equal(run({stock:5000,due:'2026-06-14'})[0].expired,true);
const second={...base,name:'示例户',id:'T10001',batch:'TEST-2',plot:'TEST-P'};
let duplicated=run({},[second]);
assert.equal(summary(duplicated).confirmed,0);
assert.equal(duplicated[0].related.length,1);
assert.equal(summary(run({allocated:11000,proofWeight:20000},[{...second,allocated:9000,proofWeight:20000}])).confirmed,20000);
const transfer={...second,proof:'other',transferFrom:base.batch,incoming:15000};
const pair=summary(run({},[transfer]));
assert.equal(pair.internal,15000);
assert.equal(pair.confirmed,25000);
assert.equal(pair.supply,60000);
assert.equal(pair.gap,35000);
assert.throws(()=>run({},[base]));
assert.throws(()=>run({},[{...transfer,incoming:23000}]));
assert.throws(()=>run({time:'2028-04-12 12:00'}));
assert.throws(()=>run({confirmed:30000}));
assert.throws(()=>run({stock:-1}));
assert.throws(()=>run({name:'<a>'}));
assert.throws(()=>run({netWeight:700,moisture:100}));
const future=run({uncut:100,irrigated:false,hurt:false})[0];
assert.ok(forecast(future,0).weight>forecast(future,1).weight);
assert.ok(forecast(future,0).due<forecast(future,2).due);
assert.equal(future.made,30000);
const beforeHarvest=validate({...data,batches:[]});
const preFields=planted(beforeHarvest,[]);
assert.ok(preFields.length>0&&forecast(preFields[0]).weight>0);
assert.equal(summary(calculate(beforeHarvest)).made,0);
assert.ok(ranks(calculate(beforeHarvest)).every(x=>x.risk===-1));
const unreported=run({kind:-1,request:0,confirmed:0,proof:'',time:''})[0];
assert.equal(unreported.state,3);
assert.equal(unreported.gap,30000);
assert.equal(unreported.related.length,0);
console.log('Passed: seasonal ledgers, forecasts, warning thresholds, shared receipts, moisture, transfers, import validation');
