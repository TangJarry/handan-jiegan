// 本地三维正交投影。以市中心纬度折算经度尺度，将行政边界沿 z 轴拉伸。
// 每个高度切片按视线方向重绘，共边界在同一高度对齐，最后投影标注和拾取区域。
const terrainCache=new Map();
function terrain(w,h){
 const id=w+'x'+h;
 if(terrainCache.has(id))return terrainCache.get(id);
 const tex=document.createElement('canvas');tex.width=w;tex.height=h;
 const c=tex.getContext('2d'),im=c.createImageData(w,h),rand=rng(300117),grid=Float32Array.from({length:65536},()=>rand()-.5);
 const a=(x,y)=>grid[(x&255)+((y&255)<<8)];
 const mix=(u,v,k)=>u+(v-u)*k;
 function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;
   u*=u*(3-2*(x-i));v*=v*(3-2*(y-j));
   return mix(mix(a(i,j),a(i+1,j),u),mix(a(i,j+1),a(i+1,j+1),u),v)
 }
 const surface=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const nx=x/w,ny=y/w*1.22;let v=0;
   for(let k=0,f=8,m=.95;k<7;k++,f*=2,m*=.55)v+=m*Math.abs(noise(nx*f,ny*f));
   surface[y*w+x]=v;
 }
 for(let i=0;i<w*h;i++){
   const n=surface[i],s=(n-surface[i+1]+n-surface[i+w])*4.2;
   const west=1-Math.min(1,i%w/w*1.6);
   let v=Math.min(255,Math.max(0,124+((n-.4)*107+s*125)*(.5+west*1.1)+(rand()-.5)*45));
   im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255;
 }
 c.putImageData(im,0,0);
 if(terrainCache.size>2)terrainCache.clear();terrainCache.set(id,tex);return tex;
}
function reliefBackdrop(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');c.scale(2,2);w/=2;h/=2;
 const glow=c.createRadialGradient(w*.5,h*.55,0,w*.5,h*.55,w*.66);
 glow.addColorStop(0,'#164251');glow.addColorStop(.68,'#0c2535');glow.addColorStop(1,'#091d29');
 c.fillStyle=glow;c.fillRect(0,0,w,h);
 // The subdued reference grid sits behind the geographical shapes.
 const step=w>850?33:26;
 c.beginPath();
 for(let x=(w/2)%step;x<w;x+=step){c.moveTo(x,0);c.lineTo(x,h)}
 for(let y=(h/2)%step;y<h;y+=step){c.moveTo(0,y);c.lineTo(w,y)}
 c.strokeStyle='#559db322';c.lineWidth=.65;c.stroke();
 c.strokeStyle='#87d4de54';c.lineWidth=.7;c.beginPath();
 for(let x=(w/2)%step;x<w;x+=step)for(let y=(h/2)%step;y<h;y+=step){
   c.moveTo(x-1.6,y);c.lineTo(x+1.6,y);c.moveTo(x,y-1.6);c.lineTo(x,y+1.6)
 }
 c.stroke();
 return canvas;
}
const mapPalette=[
 ['#1b8d88','#104f59','#144349','#041f2b','#2ca4a0','#74eee4'],
 ['#c39250','#856033','#654528','#34291f','#e8ae68','#ffda9d'],
 ['#de726c','#a4414a','#842d3d','#371727','#f07973','#ffc0a7'],
 ['#526575','#455567','#3e5160','#243643','#607584','#95adbb']
];
const labelGeo=[[114.50,36.503],[114.586,36.644],[114.35,36.59],[114.17,36.477],[114.824,36.582],[114.627,36.789],[114.57,36.255],[114.708,36.394],[115.246,36.294],[113.73,36.58],[114.304,36.349],[115.218,36.794],[114.851,36.881],[115.026,36.493],[115.294,36.616],[114.929,36.259],[115.016,36.73],[114.034,36.75]];
let view={tilt:33,yaw:0,zoom:1},mapCtrl=null;
function initMap(){
 const canvas=$('#atlas');if(!canvas)return;
 const c=canvas.getContext('2d'),parent=canvas.parentElement;
 const detailed=countyFocus;
 const local=!!selection,geo=local?subareas[selection].filter(a=>a.rings):areas,chosen=local?townId:0;
 const rankByCode=new Map(geoRanks.map(s=>[s.code,s]));
 function describe(){
   if(!detailed)return;
   const title=district(selection)+(local?'乡镇地图，':'区县地图，')+countyMetrics.find(m=>m[0]===mapMetric)[1];
   canvas.setAttribute('aria-label',title+'。'+geo.map(g=>g.name+' '+measureLabel(rankByCode.get(g.code))).join('，'));
 }
 describe();
 let panel=0,topPad=0,bottomPad=0;
 let w,h,scale,background,texture,picked=null,hit=[],pressed=null,rotateFrame=0;
 function redraw(fast=false){
   if(!w||!h||!canvas.isConnected)return;
   let pitch=view.tilt*Math.PI/180,yaw=view.yaw*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
   let tilt=Math.cos(pitch),drop=Math.sin(pitch);
   const world=([lon,lat])=>{let x=(lon-114.48)*.804,y=36.54-lat;return [x*cos+y*sin,(-x*sin+y*cos)*tilt]};
   let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity;
   let all=geo.map((a,i)=>{
     const rank=rankByCode.get(a.code),lv=rank.risk,active=chosen===a.code,pick=!!picked&&picked===a.code;
     let polys=a.rings.flat().map(ring=>ring.map(pt=>{let [x,y]=world(pt);xmin=Math.min(x,xmin);ymin=Math.min(y,ymin);xmax=Math.max(x,xmax);ymax=Math.max(y,ymax);return [x,y]}));
     return {i,a,rank,polys,lv,active,pick,st:mapPalette[lv<0?3:lv]};
   });
   const right=detailed?(w>=540?69:26):local&&w>=540?55:24,left=local?panel+(detailed?right:17):24;
   const usableH=detailed?h-topPad-bottomPad-38:h-(w<560?105:109);
   const factor=Math.max(1,Math.min((w-left-right)/(xmax-xmin),usableH/(ymax-ymin)))*view.zoom;
   const zscale=drop*clamp(w/850,.72,1.3)*Math.sqrt(view.zoom);
   const origin=[(local?(w+left-right)/2:w*.502)+(view.panX||0),(detailed?(topPad+h-bottomPad)/2+6:h*.5+13)+15*zscale+(view.panY||0)];
   if(view.zoom>1&&chosen){
    const focus=geo.find(a=>a.code===chosen);
    if(focus){
      const [x,y]=world(focus.center),k=(view.zoom-1)*factor/view.zoom;
      origin[0]-=k*(x-(xmax+xmin)/2);origin[1]-=k*(y-(ymax+ymin)/2)
    }
   }
   const screen=([x,y])=>[origin[0]+factor*(x-(xmax+xmin)*.5),origin[1]+factor*(y-(ymax+ymin)*.5)];
   all.forEach(d=>{
     d.z=round(zscale*(31+Math.max(0,d.lv)*4+(d.active?13:0)+(d.pick&&!d.active&&!detailed?7:0)));
     d.path=new Path2D();
     for(let r of d.polys){r.forEach((pt,j)=>{const [x,y]=screen(pt);if(j)d.path.lineTo(x,y);else d.path.moveTo(x,y)});d.path.closePath()}
     d.pt=screen(world(local?d.a.center:labelGeo[d.i]));d.pt[1]-=d.z;
   });
   c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
   c.drawImage(background,0,0,w,h);
   c.lineJoin='round';
   let full=new Path2D();all.forEach(d=>full.addPath(d.path));
   c.save();c.translate(0,6);c.shadowBlur=28*scale;c.shadowColor='#000a';c.shadowOffsetY=10*scale;
   c.fillStyle='#081822';c.fill(full);c.shadowColor='#51dceaae';c.shadowBlur=16*scale;c.shadowOffsetY=0;
   c.lineWidth=1.4;c.strokeStyle='#75f8ff91';c.stroke(full);c.restore();
   function layer(d,z,fill,stroke,l){
     c.save();c.translate(0,-z);c.fillStyle=fill;c.fill(d.path,'evenodd');if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke(d.path)}c.restore()
   }
   all.sort((a,b)=>a.z-b.z);
   const top=Math.max(...all.map(d=>d.z));
   for(let z=0;z<=top;z+=fast?3:1){
     for(let d of all)if(d.z>=z){
       let k=z/d.z;
       const col=z===0?d.st[4]:k<.24?d.st[3]:k<.83?d.st[2]:d.st[1];
       layer(d,z,col,z===0?d.st[5]:d.st[3]+'48',fast?2:.5)
     }
   }
   for(let d of all){
     let [x,y]=d.pt;
     const grd=c.createLinearGradient(x-31,y-67,x+15,y+88);
     grd.addColorStop(0,d.st[0]);grd.addColorStop(1,d.st[1]);
     layer(d,d.z,grd,d.st[4],1.7)
   }
   c.save();let land=new Path2D();for(let d of all)land.addPath(d.path,new DOMMatrix().translate(0,-d.z));
   c.clip(land);c.globalCompositeOperation='overlay';c.globalAlpha=.62;
   c.drawImage(texture,0,0,w,h);c.restore();
   hit=[];
   for(let d of all){
     let sel=d.active||d.pick;
     c.save();c.translate(0,-d.z);
     if(sel||chosen&&geo.some(t=>t.code===chosen)){c.fillStyle=sel?'#ddfff427':'#040f2344';c.fill(d.path,'evenodd')}
     c.shadowColor=sel?'#fff':d.st[5];c.shadowBlur=(sel?8:2.2)*scale;c.lineWidth=sel?2.35:1.15;
     c.strokeStyle=sel?'#f6fffd':d.st[5];c.stroke(d.path);c.restore();
     hit.push(d)
   }
   if(detailed)drawTownLabels(c,all,w,h,scale,panel,topPad,bottomPad);
   else {
   const fs=local?clamp((w-panel)/53,9.5,14):clamp(w/65,10,16),labels=[];
   for(let d of all.slice().sort((a,b)=>Number(b.active)-Number(a.active)||b.lv-a.lv)){
      let [x,y]=d.pt;
      if(x<panel-6||y<10||y>h-13||x>w+6){d.label=null;continue}
      const size=fs*(!local&&d.i===3?.88:local&&d.a.name.length>4?.89:1);
      const title=d.a.name;
      let wide=size*title.length/2+2;
      const anchorX=x,anchorY=y,minX=panel+wide+4,maxX=w-wide-(local&&w>540?44:5);
      x=clamp(x,minX,maxX);y=clamp(y,local?57:48,h-39);
      let ty=y;
      // Place labels at their internal anchor or the closest free callout slot.
      const conflict=(cx,cy)=>labels.some(l=>Math.abs(l.x-cx)<l.ww+wide+2&&Math.abs(l.y-cy)<fs+4);
      if(conflict(x,ty)){
        let best=Infinity;
        for(let j=-10;j<=10;j++)for(let k=-7;k<=7;k++){
          let u=x+k*14,v=y+j*(fs+4);
          if(u<minX||u>maxX||v<53||v>h-38||conflict(u,v))continue;
          let score=Math.hypot(k*12,j*(fs+4));
          if(score<best){best=score;ty=v;d.lx=u}
        }
        x=d.lx??x
      }
      if(Math.hypot(x-anchorX,ty-anchorY)>9){
        c.strokeStyle='#d2fbffaf';c.lineWidth=.9;c.beginPath();c.moveTo(anchorX,anchorY);c.lineTo(x,ty);c.stroke();
        c.fillStyle='#d6feff';c.beginPath();c.arc(anchorX,anchorY,1.9,0,Math.PI*2);c.fill()
      }
      labels.push({x,y:ty,ww:wide});d.label=labels[labels.length-1];
      if((d.lv===2&&(!local||w>580&&geo.length<15))||d.active||d.pick){
        let yy=ty-size*.55-10,rad=clamp(fs*.76,6,12);c.save();c.translate(x,yy);c.scale(1,.76);
        c.strokeStyle='#fff9dcaa';c.lineWidth=1;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke();
        c.fillStyle='#ffefbd4d';c.fill();c.shadowColor='#fffee6';c.shadowBlur=11*scale;c.fillStyle='#fff';
        c.beginPath();c.arc(0,0,rad*.43,0,Math.PI*2);c.fill();c.restore()
      }
      c.textAlign='center';c.textBaseline='middle';c.font='600 '+size+'px "Microsoft YaHei",sans-serif';
      c.shadowColor='#092022';c.shadowBlur=3*scale;c.shadowOffsetY=1*scale;c.strokeStyle='#14252a62';c.lineWidth=2.5;c.strokeText(title,x,ty);c.fillStyle='#fff';c.fillText(title,x,ty);c.shadowBlur=0;c.shadowOffsetY=0;
   }
   }
   $('#north').style.transform='rotate('+(-view.yaw)+'deg)';
   $('#flat').classList.toggle('on',!view.tilt);$('#solid').classList.toggle('on',!!view.tilt);
 }
 function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const info=parent.querySelector(".localinfo");panel=info&&info.offsetTop<h-40?info.offsetLeft+info.offsetWidth:0;
    if(detailed){
      topPad=(parent.querySelector('.map-top')?.offsetHeight||55)+5;
      bottomPad=w<580?47:52;
    }
    scale=Math.min(3,Math.max(2,window.devicePixelRatio));
    canvas.width=w*scale;canvas.height=h*scale;
    background=reliefBackdrop(w*2,h*2);texture=terrain(Math.min(1800,w*2),Math.min(1050,h*2));redraw();
 }
 function get(e){
   let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height;
   return hit.find(d=>d.label&&Math.abs(d.label.x-x)<d.label.ww&&Math.abs(d.label.y-y)<(d.label.hh||10))||hit.slice().reverse().find(d=>c.isPointInPath(d.path,x*scale,(y+d.z)*scale,'evenodd'));
 }
 canvas.onpointerdown=e=>{if(e.button!==0)return;pressed={x:e.clientX,y:e.clientY,...view,pan:e.shiftKey,drag:false};canvas.setPointerCapture(e.pointerId);hideTip()};
 canvas.onpointermove=e=>{
    if(pressed){
      let {x,y,yaw,tilt}=pressed;let dx=e.clientX-x,dy=e.clientY-y;
      if(Math.abs(dx)+Math.abs(dy)>5)pressed.drag=true;
      if(pressed.drag){
        picked=null;
        if(pressed.pan){
          view.panX=clamp((pressed.panX||0)+dx,-w*.5,w*.5);
          view.panY=clamp((pressed.panY||0)+dy,-h*.5,h*.5)
        }else{view.yaw=yaw+dx*.28;view.tilt=tilt===0?0:clamp(tilt+dy*.26,12,61)}
        if(!rotateFrame)rotateFrame=requestAnimationFrame(()=>{rotateFrame=0;redraw(true)});
      }
      return
    }
    if(e.pointerType==='touch')return;
    const d=get(e);canvas.style.cursor=d?'pointer':'grab';
    if(picked!==d?.a.code){picked=d?.a.code;redraw()}
    if(d)showMapTip(d.rank,e);else hideTip();
 };
 canvas.onpointerup=e=>{
   const was=pressed;pressed=null;
   if(rotateFrame){cancelAnimationFrame(rotateFrame);rotateFrame=0}
   if(!was||was.drag){redraw();return}
   let d=get(e);hideTip();if(d){if(local)chooseTown(d.a.code);else selectRegion(d.a.code,{x:e.clientX,y:e.clientY})}
 };
 canvas.onpointercancel=()=>{pressed=null;redraw()};
 canvas.onpointerleave=()=>{const had=picked;picked=null;hideTip();if(had&&!pressed)redraw()};
 function action(key){
  if(key==='labels')describe();
  if(key==='home')view={tilt:33,yaw:0,zoom:1};
  if(key==='solid')view.tilt=33;
  if(key==='flat')view.tilt=0;
  if(key==='in'||key==='out')view.zoom=clamp(view.zoom*(key==='in'?1.16:1/1.16),.68,2.4);
  redraw()
 }
 canvas.onwheel=e=>{if(enlarged||detailed&&w>650||e.ctrlKey||e.shiftKey){e.preventDefault();action(e.deltaY<0?'in':'out')}};
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 mapCtrl={action,hover(code){picked=code;redraw()},destroy(){ro.disconnect();cancelAnimationFrame(rotateFrame);hideTip()}};
}

// Each label is a hit target on the projected polygon. Keep both name and value visible.
// Crowded streets get a short leader and a separate label outside their small polygon.
function drawTownLabels(c,all,w,h,scale,panel,topPad,bottomPad){
 const available=w-panel,small=available<560;
 const dense=all.filter(d=>d.a.name.endsWith('街道')).length>=5;
 const fs=clamp(Math.min(available/(dense?68:56),(h-topPad-bottomPad)/36),small?9:11,dense?13:17);
 const labels=[],border=small?3:11;
 const titleFace=size=>'600 '+size+'px "Microsoft YaHei",sans-serif';
 const valueFace=size=>'bold '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';
 const candidates=all.map(d=>{
   const title=d.a.name,value=measureLabel(d.rank),[ax,ay]=d.pt;
   const size=fs*(title.length>=5?.89:1),vs=fs*(small?1:1.05);
   c.font=titleFace(size);const tw=c.measureText(title).width;
   c.font=valueFace(vs);const vw=c.measureText(value).width;
   const ww=Math.ceil(Math.max(tw,vw)/2)+(small?3:6),hh=Math.ceil((size+vs)/2)+(small?3:5);
   return {d,title,value,ax,ay,ww,hh,size,vs,vw}
 });
 // Place central dense labels before isolated ones, independent of hover state.
 for(const a of candidates)a.density=candidates.filter(b=>Math.abs(a.ax-b.ax)<a.ww+b.ww&&Math.abs(a.ay-b.ay)<a.hh+b.hh).length;
 // Keep isolated polygons anchored; route the clustered urban streets into open space.
 if(dense)for(const a of candidates)if(!a.title.endsWith('街道'))a.density+=100;
 const right=w-border,lower=h-bottomPad;
 for(const a of candidates.sort((a,b)=>b.density-a.density||a.d.i-b.d.i)){
   const {ax,ay,ww,hh,d}=a;
   if(ax<panel-10||ay<0||ay>h+10||ax>w+10){d.label=null;continue}
   const x0=clamp(ax,panel+ww+border,right-ww),y0=clamp(ay,topPad+hh,lower-hh);
   function fits(x,y){
     if(x-ww<panel+border||x+ww>right||y-hh<topPad||y+hh>lower)return false;
     if(x+ww>w-(small?34:61)&&(y+hh>h-bottomPad-150||y-hh<topPad+50))return false;
     return !labels.some(l=>Math.abs(l.x-x)<ww+l.ww&&Math.abs(l.y-y)<hh+l.hh)
   }
   let x=x0,y=y0,best=Infinity;
   if(!fits(x,y)){
    const step=small?5:8;
    for(let dy=0;dy<=h&&dy<=best;dy+=step){
     for(let dx=0;dx<w&&dx<=best;dx+=step){
       let q=Math.hypot(dx,dy);
       if(q>=best)break;
       for(const signX of [1,-1])for(const signY of [1,-1]){
         const tx=x0+signX*dx,ty=y0+signY*dy;
         if(fits(tx,ty)){x=tx;y=ty;best=q}
       }
     }
    }
   }
   a.x=x;a.y=y;a.offset=Math.hypot(x-ax,y-ay)>fs*1.4;d.label=a;labels.push(a)
 }
 c.save();
 for(const {x,y,ax,ay,offset} of labels)if(offset){
   c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y);
   c.strokeStyle='#061c27a6';c.lineWidth=2.7;c.stroke();c.strokeStyle='#def9ffd9';c.lineWidth=.95;c.stroke();
   c.beginPath();c.arc(ax,ay,2.25,0,2*Math.PI);c.fillStyle='#fff';c.fill()
 }
 for(const {x,y,ww,hh,title,value,vs,size,vw,d,offset} of labels){
    const active=d.active||d.pick;
    c.save();c.translate(x,y);c.textAlign='center';c.textBaseline='middle';
    if(active||offset){
     c.fillStyle=active?'#0b202ff5':'#0a2333d6';c.beginPath();c.roundRect(-ww+1,-hh+1,ww*2-2,hh*2-2,5);c.fill();
     c.strokeStyle=active?'#ecfff8':d.st[5]+'bb';c.lineWidth=active?1.5:.8;c.stroke()
    }
    c.font=titleFace(size);c.fillStyle='#fff';c.shadowColor='#04131a';c.shadowBlur=2.3*scale;
    c.lineWidth=2;c.strokeStyle='#11232c80';c.strokeText(title,0,-vs*.59);c.fillText(title,0,-vs*.59);
    c.shadowBlur=0;
    if(!offset&&!active){
     c.fillStyle='#081a26a3';c.beginPath();c.roundRect(-vw/2-3,1,vw+6,vs+3,4);c.fill();
    }
    c.font=valueFace(vs);c.fillStyle=active?d.st[5]:'#fff';c.fillText(value,0,vs*.5+2.1);
    c.restore();
 }
 c.restore()
}
