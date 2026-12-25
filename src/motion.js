// One entrance per view. Offscreen plots start when the reader reaches them.
const chartMotion=(()=>{
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const enabled=()=>!preference.matches&&typeof Element.prototype.animate==='function';
 const ease='cubic-bezier(.2,.68,.24,1)';
 const draw='cubic-bezier(.35,.06,.23,1)';
 const targets='.kpis,.rank,.lineplot,.barplot,.pie-wrap,.donutbox,.channel-chart,.age-list,.projection,.minis,.composition,.compare,#results';
 const id='chart-entrance';
 let lastView;

 function play(el,frames,duration,delay=0,easing=ease){
  el.animate(frames,{id,duration,delay,easing,fill:'backwards'})
 }
 function rise(el,i){
  play(el,[{opacity:.25,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],460,i*46)
 }
 function sweep(el,duration,delay){
  play(el,[{clipPath:'inset(-8% 100% -8% -2%)'},{clipPath:'inset(-8% -2% -8% -2%)'}],duration,delay,draw)
 }
 function grow(el,direction,duration,delay){
  const origin=direction==='Y'?'center bottom':'left center';
  play(el,[{transform:'scale'+direction+'(0)',transformOrigin:origin},
           {transform:'scale'+direction+'(1)',transformOrigin:origin}],duration,delay)
 }
 // Each arc keeps its real start angle. Sweep adjoining sectors clockwise in sequence.
 function arcs(root){
  const parts=root.querySelectorAll('circle[stroke-dasharray]');
  let offset=0;
  parts.forEach((el,i)=>{
   const value=parseFloat(el.getAttribute('stroke-dasharray'));
   if(!value)return;
   const gauge=el.closest('.gauge');
   const duration=gauge?780:Math.max(85,value*8);
   const delay=gauge?70+i*55:60+offset;
   play(el,[{strokeDasharray:'0 100'},{strokeDasharray:value+' 100'}],duration,delay,gauge?draw:'linear');
   if(!gauge)offset+=duration
  })
 }
 function start(plot){
  if(!plot.isConnected||!enabled())return;
  const each=(sel,fn)=>plot.querySelectorAll(sel).forEach(fn);
  if(plot.matches('.lineplot'))sweep(plot.querySelector('svg'),980,55);
  each('.spark',(el,i)=>sweep(el,810,65+i*48));
  each('.k-num,.minis b,.donut>div,.pie>div,.choice b',rise);
  each('.bars i,.age-list .track i,.share-bar i',(el,i)=>grow(el,'X',680,60+Math.min(i,10)*42));
  each('.channel-stack .track,.band',(el,i)=>sweep(el,745,60+i*68));
  each('.bar-pair',(el,i)=>grow(el,'Y',700,40+i*49));
  const step=Math.min(45,350/Math.max(1,plot.querySelectorAll('.pillar').length));
  each('.pillar',(el,i)=>grow(el,'Y',635,35+i*step));
  each('.interval',(el,i)=>play(el,[{opacity:0},{opacity:1}],220,475+i*step));
  arcs(plot)
 }
 function surface(){
  let frame=0,observer;
  function clear(){
   cancelAnimationFrame(frame);
   observer?.disconnect();
   observer=null
  }
  function open(root){
   clear();
   if(!enabled())return;
   // Navigation can also reset scroll position and populate a filtered table in the same turn.
   frame=requestAnimationFrame(()=>{
    if(!root.isConnected||!enabled())return;
    const plots=root.querySelectorAll(targets);
    const bounds=root.getBoundingClientRect();
    const top=Math.max(bounds.top,0),bottom=Math.min(bounds.bottom,innerHeight);
    const now=[];
    if('IntersectionObserver' in window){
     observer=new IntersectionObserver((entries,watch)=>{
      for(const item of entries){
       if(item.intersectionRatio>=.1||!item.target.isConnected){
        watch.unobserve(item.target);
        if(item.isIntersecting)start(item.target)
       }
      }
     },{threshold:.1})
    }
    for(const el of plots){
     const rect=el.getBoundingClientRect();
     if(!rect.height||!rect.width)continue;
     const visible=Math.min(rect.bottom,bottom)-Math.max(rect.top,top);
     if(!observer||visible>=rect.height*.1)now.push(el);
     else observer.observe(el)
    }
    now.forEach(start)
   })
  }
  return {open,clear}
 }
 const page=surface(),dialog=surface();
 function enter(){
  const key=countyFocus?(selection?'county':'city'):'tab'+tab;
  if(key!==lastView)page.open($('#app'));
  lastView=key
 }
 preference.addEventListener?.('change',()=>{
  if(!preference.matches)return;
  page.clear();dialog.clear();
  document.getAnimations().forEach(a=>{if(a.id===id)a.cancel()})
 });
 return {enter,openDialog:dialog.open,closeDialog:dialog.clear,expand:page.open}
})();
