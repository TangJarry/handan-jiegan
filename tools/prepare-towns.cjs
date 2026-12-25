// Rebuild optional offline outline cache. Input directory contains the 19 downloaded county files, named <county>.json.
// Source https://github.com/rooma1989/china_geo_data/tree/main/河北省/邯郸市
// Directory and jurisdictions https://www.xzqh.org/show/china/2026/13/130400.html
// Boundary vintage differs from directory. No current survey geometry is inferred.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const source=process.argv[2]||'test/town-source';
const directory={
 "邯山区": [
  "火磨街道",
  "陵园街道",
  "光明路街道",
  "滏东街道",
  "罗城头街道",
  "渚河路街道",
  "浴新南街道",
  "农林路街道",
  "贸东街道",
  "贸西街道",
  "盛和路街道",
  "北张庄镇",
  "马头镇",
  "河沙镇镇",
  "高臾镇",
  "光禄镇",
  "南堡乡",
  "代召乡",
  "辛庄营乡",
  "花官营乡",
  "台城乡"
 ],
 "丛台区": [
  "丛台西街道",
  "联纺西街道",
  "联纺东街道",
  "光明桥街道",
  "丛台东街道",
  "四季青街道",
  "和平街道",
  "中华街道",
  "人民路街道",
  "柳林桥街道",
  "黄粱梦镇",
  "尚璧镇",
  "南沿村镇",
  "苏曹乡",
  "南吕固乡",
  "兼庄乡",
  "三陵乡",
  "小西堡乡",
  "姚寨乡"
 ],
 "复兴区": [
  "胜利桥街道",
  "百家村街道",
  "铁路大院街道",
  "化林路街道",
  "庞村街道",
  "二六七二街道",
  "石化街道",
  "户村镇",
  "林坛镇",
  "彭家寨乡",
  "康庄乡",
  "南城乡"
 ],
 "峰峰矿区": [
  "滏阳东路街道",
  "临水镇",
  "峰峰镇",
  "新坡镇",
  "大社镇",
  "和村镇",
  "义井镇",
  "彭城镇",
  "界城镇",
  "大峪镇",
  "西固义乡"
 ],
 "肥乡区": [
  "肥乡镇",
  "天台山镇",
  "辛安镇镇",
  "大寺上镇",
  "东漳堡镇",
  "毛演堡镇",
  "西吕营镇",
  "元固镇",
  "北高镇"
 ],
 "永年区": [
  "临洺关镇",
  "大北汪镇",
  "张西堡镇",
  "广府镇",
  "永合会镇",
  "刘营镇",
  "东杨庄镇",
  "讲武镇",
  "西苏镇",
  "刘汉镇",
  "界河店镇",
  "小龙马镇",
  "正西乡",
  "曲陌乡",
  "辛庄堡乡",
  "西河庄乡",
  "西阳城乡"
 ],
 "临漳县": [
  "临漳镇",
  "南东坊镇",
  "孙陶集镇",
  "柳园镇",
  "称勾集镇",
  "邺城镇",
  "章里集镇",
  "张村集镇",
  "砖寨营镇",
  "习文镇",
  "柏鹤集镇",
  "杜村集镇",
  "狄邱乡",
  "西羊羔乡"
 ],
 "成安县": [
  "成安镇",
  "商城镇",
  "漳河店镇",
  "李家疃镇",
  "北乡义镇",
  "道东堡镇",
  "辛义乡",
  "柏寺营乡",
  "长巷乡"
 ],
 "大名县": [
  "大名镇",
  "杨桥镇",
  "万堤镇",
  "龙王庙镇",
  "束馆镇",
  "金滩镇",
  "沙圪塔镇",
  "大街镇",
  "铺上镇",
  "孙甘店镇",
  "北峰镇",
  "黄金堤镇",
  "西付集镇",
  "张铁集镇",
  "王村乡",
  "旧治乡",
  "西未庄乡",
  "埝头乡",
  "红庙乡",
  "营镇回族乡"
 ],
 "涉县": [
  "平安街道",
  "河南店镇",
  "索堡镇",
  "西戌镇",
  "井店镇",
  "更乐镇",
  "固新镇",
  "西达镇",
  "偏城镇",
  "神头乡",
  "辽城乡",
  "偏店乡",
  "龙虎乡",
  "木井乡",
  "关防乡",
  "合漳乡",
  "鹿头乡"
 ],
 "磁县": [
  "磁州镇",
  "讲武城镇",
  "岳城镇",
  "观台镇",
  "白土镇",
  "黄沙镇",
  "路村营镇",
  "时村营镇",
  "陶泉乡",
  "都党乡",
  "北贾璧乡"
 ],
 "邱县": [
  "新马头镇",
  "邱城镇",
  "梁二庄镇",
  "香城固镇",
  "古城营镇",
  "南辛店乡",
  "陈村回族乡"
 ],
 "鸡泽县": [
  "鸡泽镇",
  "小寨镇",
  "双塔镇",
  "曹庄镇",
  "浮图店镇",
  "吴官营镇",
  "风正乡"
 ],
 "广平县": [
  "广平镇",
  "平固店镇",
  "胜营镇",
  "南阳堡镇",
  "东张孟镇",
  "十里铺镇",
  "南韩镇"
 ],
 "馆陶县": [
  "馆陶镇",
  "房寨镇",
  "柴堡镇",
  "魏僧寨镇",
  "寿山寺镇",
  "王桥镇",
  "南徐村乡",
  "路桥乡"
 ],
 "魏县": [
  "魏城镇",
  "德政镇",
  "北皋镇",
  "双井镇",
  "牙里镇",
  "车往镇",
  "回隆镇",
  "张二庄镇",
  "东代固镇",
  "院堡镇",
  "南双庙镇",
  "棘针寨镇",
  "边马镇",
  "泊口镇",
  "仕望集镇",
  "沙口集镇",
  "大兴庄镇",
  "野胡拐乡",
  "前大磨乡",
  "大马村乡",
  "北台头乡"
 ],
 "曲周县": [
  "曲周镇",
  "安寨镇",
  "侯村镇",
  "河南疃镇",
  "第四疃镇",
  "白寨镇",
  "槐桥镇",
  "南里岳镇",
  "大河道乡",
  "依庄乡"
 ],
 "武安市": [
  "武安镇",
  "康二城镇",
  "午汲镇",
  "磁山镇",
  "伯延镇",
  "淑村镇",
  "大同镇",
  "邑城镇",
  "矿山镇",
  "贺进镇",
  "阳邑镇",
  "徘徊镇",
  "冶陶镇",
  "上团城镇",
  "西土山镇",
  "北安庄乡",
  "北安乐乡",
  "西寺庄乡",
  "活水乡",
  "石洞乡",
  "管陶乡",
  "马家庄乡"
 ]
};
const synonyms={'陵园路街道':'陵园街道','西光禄镇':'光禄镇','马庄乡':'盛和路街道','北贾壁乡':'北贾璧乡','旧店乡':'北高镇','屯庄营乡':'西吕营镇','大西韩乡':'大寺上镇','香菜营乡':'邺城镇','大辛庄乡':'大兴庄镇','南韩村乡':'南韩镇'};
const names=Object.values(directory).flat();
const codes=Object.fromEntries(require('../data/130400.json').features.map(f=>[f.properties.name,f.properties.adcode]));
const old=fs.readdirSync(source).filter(n=>n.endsWith('.json')).flatMap(n=>JSON.parse(fs.readFileSync(path.join(source,n),'utf8')));
const round=x=>Math.round(x*1e5)/1e5;
const shape=f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p.map(r=>r.map(([x,y])=>[round(x),round(y)])));
// Select a point inside the largest polygon, separated from holes and the nearest arc.
function marker(rings){
 const area=r=>Math.abs(r.slice(1).reduce((s,p,i)=>s+p[1]*r[i][0]-p[0]*r[i][1],0));
 const poly=rings.slice().sort((a,b)=>area(b[0])-area(a[0]))[0];
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
 for(const [x,y] of poly[0]){left=Math.min(x,left);right=Math.max(x,right);bottom=Math.min(y,bottom);top=Math.max(y,top)}
 let best=-1,bx,by;
 for(let i=0;i<34;i++)for(let j=0;j<34;j++){
   let x=left+(right-left)*(i+.5)/34,y=bottom+(top-bottom)*(j+.5)/34,inside=false,min=Infinity;
   for(const ring of poly)for(let k=1;k<ring.length;k++){
      const [a,b]=ring[k-1],[c,d]=ring[k];
      if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
      let vx=(c-a)*.68,vy=d-b,u=(x-a)*.68,v=y-b,t=Math.max(0,Math.min(1,(u*vx+v*vy)/(vx*vx+vy*vy||1)));
      min=Math.min(min,(u-vx*t)**2+(v-vy*t)**2)
   }
   if(inside&&min>best){best=min;bx=x;by=y}
 }
 if(best<0)throw Error('Bad polygon');
 return [round(bx),round(by)]
}
const geo={},list={};
for(const f of old){
 const previous=f.properties.乡;
 if(previous==='涉城镇')continue;
 const name=synonyms[previous]|| (names.includes(previous)?previous:previous.replace(/乡$/,'镇'));
 if(geo[name]||!names.includes(name))throw Error('Match failed '+previous+' '+name);
 const rings=shape(f);
 geo[name]={rings,center:marker(rings),...(name!==previous?{alias:previous}:{})};
}
for(const [county,names] of Object.entries(directory)){
 list[codes[county]]=names.map((name,i)=>({name,code:codes[county]*100+i+1,...(geo[name]||{})}));
}
const missing=Object.values(list).flat().filter(a=>!a.rings).map(a=>a.name);
console.log('Townships',names.length,'mapped',Object.keys(geo).length,'list only',missing);
if(names.length!==242||missing.length!==2)throw Error('Unexpected directory');
fs.writeFileSync('data/towns.json',JSON.stringify(list));

