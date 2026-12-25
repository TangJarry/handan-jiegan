// Shared workspace shell, scoped area navigation and shortcuts.
let railCollapsed=false;
function workspaceHeader(){
 const count=liveCases().length;
 const screenText=countyFocus?'综合看板':selection?'县域大屏':'监测大屏';
 return `<div class="bar">
 ${button('home',brand+'<span><strong>邯郸市秸秆监测平台</strong><small>HANDAN STRAW MONITOR</small></span>','brand','返回全市综合监控')}
 <nav aria-label="业务模块">${navs.map(([i,t],j)=>button('nav:'+j,icon(i,17)+t,j===tab?'active':'')).join('')}</nav>
 <div class="account">
 ${button('screen',icon(countyFocus?'LayoutDashboard':'ScanLine',17)+'<span>'+screenText+'</span>','screen-switch',screenText)}
 ${button('find',icon('Search',17),'round-tool find-tool','搜索农户和批次 (Ctrl+K)')}
 ${button('track:all',icon('Bell',18)+(count?'<i></i>':''),'round-tool bell-tool','未销号预警 '+count+' 件')}
 ${button('full',icon(document.fullscreenElement?'Minimize':'Maximize',16),'round-tool full-tool','切换全屏')}
 ${button('rules',icon('CircleHelp',18),'round-tool tips-tool','核算说明')}
 ${button('data','<span class="person">'+icon('UserRound',17)+'</span><span>政府端</span>'+icon('ChevronDown',14),'identity-tool','政府只读端 · 数据源与口径')}
 </div></div>`
}
function workspaceToolbar(){
 const scope=selectBox('loc','MapPin',opt(0,'邯郸市',selection)+areas.map(a=>opt(a.code,a.name,selection)).join(''));
 const cycle=selectBox('season','CalendarDays',opt(0,'2026 年夏收 · 小麦',season)+opt(1,'2026 年秋收 · 玉米',season)+(custom?opt(2,custom.season+' · '+custom.crop,season):''));
 const heading=countyFocus?'监测大屏':navs[tab][1];
 return `<div class="toolbar ${selection?'scoped':''} ${countyFocus?'focus-toolbar':''}">
 <div class="tools">
 ${tab&&railCollapsed?button('rail',icon('Menu',18),'round-tool show-rail','展开辖区导航'):''}
 <h1>${heading}</h1>
 ${countyFocus&&selection?button('region:0',icon('ArrowLeft',14)+'返回全市','btn return-city'):''}
 ${scope}${townPicker()}${cycle}
 </div>
 <div class="tools">
 ${button('data','<i class="live"></i>'+(season===2?(watcher?'自动更新':'本地快照'):'演示数据'),'demo','数据源与导入')}
 <span class="stamp"><span>数据更新</span>${data.asOf}</span>
 ${button('export',icon('Download',16)+'<span>导出数据</span>','btn primary','导出当前数据')}</div></div>`
}
function workspaceRail(){
 if(!tab||railCollapsed)return '';
 const list=areas.map(a=>ranking.find(r=>r.code===a.code));
 const count=new Set([...byFarmer.keys(),...fieldOwners.keys()]).size;
 const row=({name,code,people})=>button('region:'+code,`<span>${name}</span><small>${num(people)}</small>`,selection===code?'rail-active':'');
 return `<aside class="area-rail" aria-label="辖区导航">
  <h2>${icon('MapPinned',17)}监测辖区${button('rail',icon('PanelRightClose',16),'round-tool rail-fold','收起辖区导航')}</h2>
  <div class="rail-head"><span>行政区划</span><span>监测户数</span></div>
  <div class="rail-list">${row({name:'邯郸市',code:0,people:count})}${list.map(row).join('')}</div>
 </aside>`
}
function showLookup(){
 showSheet('搜索农户与批次',`<label class="search lookup-input">${icon('Search',18)}<input type="search" id="lookup" placeholder="输入姓名、农户编号、批次、凭证号或村镇" autocomplete="off" aria-label="全市搜索"></label><div id="lookup-results"></div>`);
 updateLookup();$('#lookup').focus()
}
function updateLookup(){
 const q=$('#lookup').value.toLowerCase().trim();
 const matches=r=>!q||[r.id,r.name,r.batch,r.proof,...(r.reports||[]).map(p=>p.proof),r.plot,r.town,r.village,district(r.code)].some(v=>String(v||'').toLowerCase().includes(q));
 const records=q?rows.filter(matches):rows.filter(r=>r.time),growing=q?fields.filter(matches):[];
 const examples=records.concat(growing).slice(0,10);
 $('#lookup-results').innerHTML=`<div class="lookup-label">${q?'全市匹配 '+num(records.length+growing.length)+' 条，显示前 '+examples.length+' 条':'全市最新上报'} <span>${esc(data.season)} · ${esc(data.crop)}</span></div>`+
 (examples.length?examples.map(r=>button(r.batch?'detail:'+r.batch+':0':'field:'+r.fieldIndex,
 `<span><b>${esc(r.name)}</b><small>${esc(r.id)}</small></span><span>${esc(district(r.code)+' · '+r.town)}<small>${esc(r.village)}</small></span><span>${esc(r.batch||r.plot)}<small>${!r.batch?'未收割':r.time?'上报 '+ton(r.request)+' 吨':'未上报'}</small></span>${icon('ChevronRight',15)}`,'lookup-row')).join(''):'<div class="empty">没有匹配的农户或批次</div>')
}
function toggleScreen(){
 closeSheet();tab=0;reset();enlarged=false;returnToScreen=false;countyFocus=!countyFocus;
 mapMetric='rate';view={tilt:33,yaw:0,zoom:1};render();window.scrollTo(0,0)
}
function focusRegionNav(){
 const rail=$('.rail-list'),selected=$('.rail-active');
 if(rail&&selected)rail.scrollTop=Math.max(0,selected.offsetTop-rail.clientHeight/2);
 document.title=(countyFocus?district(selection)+'监测大屏':navs[tab][1])+' · 邯郸市秸秆监测平台';
 const active=$('nav .active');if(active)active.setAttribute('aria-current','page')
}
// A single glow avoids creating a separate moving layer per card.
const glint=document.createElement('div');glint.className='glass-glint';glint.hidden=true;document.body.appendChild(glint);
const glowOK=matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
function hideGlint(){glint.hidden=true}
document.addEventListener('pointermove',e=>{
 if(!glowOK.matches||e.pointerType==='touch')return hideGlint();
 const el=e.target.closest('.kpi,.choice,.focus-info,.minis>div');
 if(!el)return hideGlint();
 const r=el.getBoundingClientRect();
 Object.assign(glint.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(el).borderRadius,background:'radial-gradient(220px circle at '+(e.clientX-r.left)+'px '+(e.clientY-r.top)+'px,#b0fff818,#a7bcff09 48%,transparent 88%)'});
 glint.hidden=false
},{passive:true});
window.addEventListener('blur',hideGlint);document.addEventListener('scroll',hideGlint,true);document.addEventListener('pointerleave',hideGlint);

