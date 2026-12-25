const fs=require('node:fs'),assert=require('node:assert/strict');
const areas=require('../data/130400.json').features.map(f=>({name:f.properties.name,code:f.properties.adcode})),subareas=require('../data/towns.json');
const core=['engine','journal'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {validate,calculate,planted,summary,advanceCases,newBook,priorDemo,demo,casePhase}=Function('areas','subareas',core+';return {validate,calculate,planted,summary,advanceCases,newBook,priorDemo,demo,casePhase}')(areas,subareas);
const samples=['01-open','02-escalate','03-close'].map(f=>require('../examples/'+f+'.json'));
const copy=d=>JSON.parse(JSON.stringify(d)),[first,second,last]=samples;
function processSnapshot(d,book=newBook()){
 const rows=calculate(validate(d),book.cases),fields=planted(d,rows);
 return {rows,fields,book:advanceCases(book,d.asOf,rows,fields)}
}
const firstRun=processSnapshot(first);
const {rows,fields,book:start}=firstRun;
assert.deepEqual(start.cases.map(e=>e.type).sort(),['family','harvest','inventory']);
assert.equal(fields[0].harvestPlan.days,4);
assert.equal(summary(rows).made,40000);assert.equal(summary(rows).confirmed,32000);
assert.equal(rows[0].reports.length,2);assert.equal(rows[1].stockPending,4000);
assert.ok(rows.every(r=>r.family.high&&!r.high&&r.family.gap===8000&&r.family.rate===.2));
const again=processSnapshot(first,start);assert.deepEqual(again.book,start);
const mid=processSnapshot(second,start);
assert.equal(mid.fields[0].harvestPlan.days,11);
assert.ok(mid.book.cases.every(e=>casePhase(e)==='已升级'));
const closed=processSnapshot(last,mid.book);
assert.equal(closed.book.cases.length,3);assert.ok(closed.book.cases.every(e=>e.closed&&e.log.length>=3&&e.log.at(-1).what==='自动销号'));
assert.equal(summary(closed.rows).gap,0);assert.equal(summary(closed.rows).stock,4000);
assert.throws(()=>processSnapshot(first,closed.book),/倒退/);
const repeat=processSnapshot({...second,asOf:'2026-06-27 12:00'},closed.book);
assert.equal(repeat.book.cases.length,6);assert.equal(repeat.book.cases.at(-1).log[0].what,'再次触发');
const gone=copy(second);gone.batches.pop();gone.fields=[];
const missing=processSnapshot(gone,start);
assert.ok(missing.book.cases.every(e=>e.hold&&!e.closed));
const extension=copy(second);
extension.fields[0].extension={until:'2026-07-01',reason:'降雨',proof:'A1'};
assert.equal(processSnapshot(extension,start).book.cases.find(e=>e.type==='harvest').hold,'延期观察');
const oldStock=copy(last);oldStock.asOf='2026-07-11 11:00';
assert.equal(processSnapshot(oldStock).rows.find(r=>r.stockDeclared).stock,0);
const expired=processSnapshot(oldStock);
const renewed=copy(oldStock);renewed.asOf='2026-07-12 11:00';renewed.batches[1].due='2026-07-25';
const stale=processSnapshot(renewed,expired.book);
assert.equal(summary(stale.rows).stock,0);
assert.equal(stale.book.cases.find(e=>e.type==='inventory').closed,undefined);
renewed.batches[1].inventory.checkedAt='2026-07-12';
assert.equal(summary(processSnapshot(renewed,stale.book).rows).stock,4000);
const withdrawn=copy(second);withdrawn.batches[1].stock=0;
assert.equal(processSnapshot(withdrawn,start).book.cases.find(e=>e.type==='inventory').hold,'出库待核');
const under=copy(last);under.batches[2].mu=10;
const partial=processSnapshot(under,mid.book).book;
assert.equal(partial.cases.find(e=>e.type==='harvest').hold,'待确认实收');
assert.ok(processSnapshot(last,partial).book.cases.every(e=>e.closed));
const loss=copy(first);
for(const b of loss.batches)Object.assign(b,{lost:250,lossProof:'LOSS-01'});
assert.equal(summary(processSnapshot(loss).rows).lost,0);
const small=copy(last);small.batches[1].inventory.capacity=1500;
assert.equal(summary(processSnapshot(small).rows).stock,1500);
const dupeInv=copy(last);dupeInv.batches[0].stock=100;dupeInv.batches[0].inventory=dupeInv.batches[1].inventory;
assert.equal(summary(processSnapshot(dupeInv).rows).stock,0);
const shared=copy(first);
for(const p of shared.batches[0].reports)Object.assign(p,{proof:'same',proofWeight:20000,netWeight:17000,moisture:25,allocated:p.confirmed});
const net=d=>processSnapshot(d).rows.find(r=>r.batch==='LOT1').confirmed;
assert.equal(net(shared),0);
shared.batches[0].reports[0].allocated=11000;assert.equal(net(shared),15000);
const conflict=copy(first);conflict.batches[0].request=1;assert.throws(()=>processSnapshot(conflict),/混填/);
const area=copy(first);Object.assign(area.batches[0].reports[0],{kind:0,workedMu:4});
assert.equal(net(area),6000);
const recent=copy(first);recent.batches[0].harvested='2026-06-11';
recent.batches[0].reports.forEach(r=>r.time='2026-06-11 12:00');
assert.ok(!processSnapshot(recent).rows[0].family.high);
for(const i of [0,1]){
 const d=demo(i),r=processSnapshot(d,priorDemo(d));
 assert.ok(r.book.cases.some(e=>e.closed));assert.ok(r.book.cases.some(e=>e.raised));
 assert.ok(r.rows.some(r=>r.family.high&&!r.family.single));
 assert.equal(r.rows.filter(r=>r.issues.includes('还田面积不符')&&r.state===0).length,0)
}
console.log('Passed: multi-report ledger, allocation, harvest deadline, inventory, cumulative risk, escalation, missing records, closure and recurrence')
