'use strict';
// Use the forecast city's wall clock. Open-Meteo's solar times are already local.
function skyState(data,now=new Date()){
 if(data?.previewTime)return lighting(data,data.previewTime.slice(0,10),Number(data.previewTime.slice(11,13))*60);
 let local=now;
 if(data?.timezone){
  try{
   const parts=new Intl.DateTimeFormat('en-GB',{timeZone:data.timezone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(now);
   const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
   return lighting(data,p.year+'-'+p.month+'-'+p.day,Number(p.hour)*60+Number(p.minute));
  }catch{ /* Older engines can lack a particular IANA name. */ }
 }
 if(Number.isFinite(data?.utc_offset_seconds)){
  local=new Date(now.getTime()+data.utc_offset_seconds*1000);
  return lighting(data,local.toISOString().slice(0,10),local.getUTCHours()*60+local.getUTCMinutes());
 }
 return lighting(data,[local.getFullYear(),pad(local.getMonth()+1),pad(local.getDate())].join('-'),local.getHours()*60+local.getMinutes());
}
const clamp=v=>Math.min(1,Math.max(0,v));
function lighting(data,date,minute){
 const daily=data?.daily,current=data?.current;
 const i=daily?.time?.indexOf(date)??-1;
 const minutes=t=>t?+t.slice(11,13)*60 + +t.slice(14,16):NaN;
 const rise=i<0?360:minutes(daily.sunrise?.[i]),set=i<0?1080:minutes(daily.sunset?.[i]);
 const valid=Number.isFinite(rise)&&Number.isFinite(set)&&rise!==set;
 const day=valid?(rise<set?minute>=rise&&minute<set:minute>=rise||minute<set):!!current?.is_day;
 const span=(set-rise+1440)%1440;
 const arc=valid?((minute-(day?rise:set)+1440)%1440)/(day?span:1440-span):.5;
 const distance=t=>Math.min(Math.abs(t-minute),1440-Math.abs(t-minute));
 const dawn=valid&&distance(rise)<distance(set);
 const edge=valid?distance(dawn?rise:set):90;
 const warmth=clamp(1-edge/65);
 const phase=warmth?(dawn?'dawn':'dusk'):day?'day':'night';
 const code=current?.weather_code??0;
 const [,kind,intensity=2]=condition(code,day);
 const wet=['snow','rain','storm'].includes(kind),fog=kind==='fog';
 const cover=clamp((current?.cloud_cover??[0,22,51,95][code]??90)/100);
 return {phase,day,arc,light:clamp(.5+(day?1:-1)*edge/110)*(.72+.28*Math.sin(arc*Math.PI)),warmth,kind,intensity,wet,fog,
  cover:wet||fog?Math.max(.82,cover):cover,wind:Math.min(22,current?.wind_speed_10m||0),
  direction:current?.wind_direction_10m??270};
}

// Small, tileable fractal noise map. The compositor drifts it behind the ridges.
// Bound decorative surfaces independently of device pixel density.
function skyResolution(){
 const high=prefs.theme==="Aurora"||prefs.highQuality;
 const budget=high?8300000:2100000;
 return Math.min(high?Math.max(1.25,devicePixelRatio):devicePixelRatio,
  high?2:1.5,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)));
}
function releaseCanvas(el){
 if(el.width||el.height)el.width=el.height=0;
}
let texture;
function clouds(state,gray){
 const layer=document.querySelector('#clouds');
 layer.hidden=state.cover<.06;
 if(layer.hidden){releaseCanvas(layer);return}
 if(!layer.width){layer.width=1024;layer.height=192}
 if(!texture){
  let seed=8147;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  texture=new Float32Array(512*192);
  const smooth=x=>x*x*(3-2*x);
  for(let n=4;n<=256;n*=2){
   const grid=Float32Array.from({length:n*(n+1)},rand);
   const amp=.52*Math.pow(4/n,.77);
   for(let y=0;y<192;y++){
    const v=y*n/192,j=Math.floor(v),t=smooth(v-j);
    for(let x=0;x<512;x++){
     const u=x*n/512,i=Math.floor(u),s=smooth(u-i),a=j*n+i,b=j*n+(i+1)%n;
     texture[y*512+x]+=amp*((grid[a]*(1-s)+grid[b]*s)*(1-t)+(grid[a+n]*(1-s)+grid[b+n]*s)*t);
    }
   }
  }
 }
 const c=layer.getContext('2d'),img=c.createImageData(512,192);
 const cool=gray||state.wet||state.fog;
 for(let k=0;k<texture.length;k++){
  const y=k/texture.length,v=texture[k];
  const density=clamp((v-.7+state.cover*.42)*4.7);
  const b=(.26+.74*state.light)*(32+118*clamp((.76-v)*2.5)+y*45);
  const offset=k*4;
  img.data[offset]=b*(cool ? .91:1);
  img.data[offset+1]=b*(cool ? .96:.83);
  img.data[offset+2]=b*(cool?1:.63);
  img.data[offset+3]=density*clamp((1-y)*6)*180;
 }
 c.putImageData(img,0,0);c.putImageData(img,512,0);
 const duration=1800/(5+state.wind);
 layer.style.animationDuration=duration+'s';
 layer.style.animationTimingFunction=prefs.highQuality?'linear':'steps('+Math.ceil(Math.min(innerWidth,duration*12))+')';
 layer.style.animationDirection=state.direction<180?'reverse':'normal';
}

let frame,fxTimer,activeSky,lastPaint;
function stopEffects(){cancelAnimationFrame(frame);clearTimeout(fxTimer)}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function atmosphere(state,animated){
 stopEffects();
 const canvas=document.querySelector('#weatherFX');
 canvas.hidden=!state||(!state.wet&&!state.fog);
 if(canvas.hidden||document.hidden){releaseCanvas(canvas);return}
 const w=innerWidth,h=innerHeight,c=canvas.getContext('2d');
 const high=prefs.highQuality;
 const scale=Math.min(high?Math.max(1,devicePixelRatio):1,Math.sqrt((high?4200000:1050000)/Math.max(1,w*h)));
 canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
 c.scale(scale,scale);
 const snow=state.kind==='snow',storm=state.kind==='storm';
 const drift=-Math.sin(state.direction*Math.PI/180)*state.wind;
 const density=storm?3:state.intensity;
 const particles=Array.from({length:Math.min(high?900:420,Math.ceil(w*h*density/(snow?6800:5200)))},()=>({
  x:Math.random()*w,y:Math.random()*h,z:.28+Math.random()*.72,offset:Math.random()*6.28
 }));
 let last=0;
 function draw(t){
  if(animated){
   if(high)frame=requestAnimationFrame(draw);
   else fxTimer=setTimeout(()=>{frame=requestAnimationFrame(draw)},state.fog?68:32);
  }
  const dt=Math.min(.06,(t-last)/1000);last=t;
  // Clear the rounded-up edge pixels too, even at fractional render scales.
  c.clearRect(0,0,canvas.width/scale+1,canvas.height/scale+1);
  if(state.fog){
   c.save();c.scale(1,.18);
   for(let j=0;j<6;j++){
    const x=(j*.29+.08*Math.sin(t*.00015+j)-.2)*w,y=(.49+.15*Math.sin(j*5+t*.00009))*h/.18;
    const g=c.createRadialGradient(x,y,0,x,y,w*.55);
    g.addColorStop(0,'#e7ebf333');g.addColorStop(1,'#e7ebf300');c.fillStyle=g;c.fillRect(0,0,w,h/.18);
   }
   c.restore();return;
  }
  if(storm&&animated){
   const glow=Math.pow(Math.max(0,Math.sin(t*.00048)),28);
   const flash=c.createRadialGradient(w*.78,h*.18,0,w*.78,h*.18,h*.55);
   flash.addColorStop(0,'rgba(195,210,255,'+(.18*glow)+')');flash.addColorStop(1,'rgba(195,210,255,0)');
   c.fillStyle=flash;c.fillRect(0,0,w,h);
  }
  const slant=Math.max(-.55,Math.min(.55,drift*.035));
  c.strokeStyle='#c9dded';c.fillStyle='#fff';
  for(const p of particles){
   const speed=p.z*(snow?82:450+130*density);
   p.y=(p.y+dt*speed+20)%(h+40)-20;
   p.x=(p.x+dt*(snow?drift*6*p.z+19*Math.sin(t*.001+p.offset):speed*slant)+w)%w;
   const side=clamp(Math.abs(p.x/w-.5)*3.2);
   const fade=snow&&!high?clamp((h-12-p.y)/48):1;
   if(!fade)continue;
   c.globalAlpha=fade*(.16+.84*side)*(snow ? .76:.36)*p.z*(animated?1:.65);
   c.beginPath();
   if(snow){c.arc(p.x,p.y,.45+p.z*1.7,0,7);c.fill()}
   else{const len=speed*.021;c.lineWidth=.4+p.z*.8;c.moveTo(p.x,p.y);c.lineTo(p.x+len*slant,p.y+len);c.stroke()}
  }
  c.globalAlpha=1;
 }
 draw(performance.now());
}
function wallpaper(data){
 activeSky=data;
 if(document.hidden)return;
 const theme=prefs.theme,animated=prefs.motion!==false&&!reduced.matches;
 const state=skyState(data);
 const key=JSON.stringify([theme,innerWidth,innerHeight,devicePixelRatio,!!prefs.highQuality,animated,state.phase,state.day,state.kind,state.intensity,state.cover,state.wind,state.direction,Math.round(state.arc*300),Math.round(state.warmth*30)]);
 if(lastPaint===key)return;
 lastPaint=key;
 document.body.classList.toggle('still',!animated);
 const black=theme==='Black';
 document.querySelector('#skyLight').hidden=black;
 document.querySelector('#clouds').hidden=black;
 document.querySelector('#landscape').classList.toggle('city',theme==='City');
 document.querySelector('#mountains').hidden=black||theme==='City';
 if(theme==='Aurora')drawAurora(state);
 else if(theme==='City')cityscape(state);
 else if(!black)landscape(theme,state);
 const sky=$('#skyLight'),shore=$('#mountains');
 if(black){
  releaseCanvas(sky);releaseCanvas($('#clouds'));texture=null;
 }else if(!shore.hidden&&$('#clouds').hidden){
  // Without a moving layer between them the sky and foreground can share a bitmap.
  const ctx=sky.getContext('2d');ctx.resetTransform();ctx.drawImage(shore,0,0);
  shore.hidden=true;
 }
 if(shore.hidden)releaseCanvas(shore);
 atmosphere(black&&!animated?null:state,animated);
}
reduced.addEventListener('change',()=>wallpaper(activeSky));
let releaseTimer;
document.addEventListener('visibilitychange',()=>{
 clearTimeout(releaseTimer);
 if(document.hidden){
  stopEffects();lastPaint=null;
  // Retain a frame briefly for quick tab switches.
  releaseTimer=setTimeout(()=>{
   if(!document.hidden)return;
   document.querySelectorAll('#landscape canvas').forEach(releaseCanvas);
   texture=null;
  },10000);
 }
});

function landscape(theme,state,preview){
 const canvas=preview?document.createElement('canvas'):document.querySelector('#mountains'),skyCanvas=preview||document.querySelector('#skyLight');
 const {light,day,arc,cover,warmth,phase,wet,fog}=state;
 let seed=76241;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const w=preview?preview.width:innerWidth,h=preview?preview.height:innerHeight,d=preview?1:skyResolution();
 let c=skyCanvas.getContext('2d');
 skyCanvas.width=w*d;skyCanvas.height=h*d;c.scale(d,d);
 const cold=wet||fog,muted=cold||cover>.8;
 const gold=cold?'172,191,212':warmth>.32?'255,138,50':'249,180,32';
 const sky=c.createLinearGradient(0,0,0,h);
 const mix=(a,b,p)=>a.map((v,i)=>Math.round(v+(b[i]-v)*p));
 const night=[[1,2,6],[9,12,23],[30,35,53],[88,68,42]];
 const daylight=[[9,17,28],[35,54,74],[126,137,141],[246,197,124]];
 const twilight=[[8,6,19],[51,31,53],[195,86,42],[255,182,76]];
 const weather=[[4,7,10],[22,30,40],[78,95,113],[163,173,179]];
 night.forEach((v,i)=>{
  let rgb=mix(mix(v,daylight[i],light),twilight[i],warmth);
  rgb=mix(rgb,weather[i].map(n=>n*(.48+.52*light)),cold ? .92:cover*.58);
  sky.addColorStop([0,.27,.5,.65][i],'rgb('+rgb+')');
 });
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 function glow(x,y,r,alpha,scale=1){
  c.save();c.translate(x,y);c.scale(1,scale);
  let g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'rgba('+gold+','+alpha+')');g.addColorStop(1,'rgba('+gold+',0)');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
 }

 const mx=w*(.14+.72*arc),my=h*(.435-(day ? .338 : .29)*Math.sin(arc*Math.PI)),m=Math.min(w*.034,h*.05);
 glow(mx,h*.51,w*.42,(.28+.47*warmth)*(1-cover*.65),.37);
 glow(w-mx,h*.54,w*.32,.18,.47);
 c.globalAlpha=(1-light)*(1-cover);
 for(let i=0;i<w*h/1850;i++){
  const x=rand()*w,y=rand()*h*.56,r=rand()**5+.25;
  c.fillStyle='rgba(255,244,218,'+(.12+rand()*.63)+')';
  c.beginPath();c.arc(x,y,r,0,7);c.fill();
  if(r>1.19){c.fillRect(x-3,y-.25,6,.5);c.fillRect(x-.25,y-3,.5,6)}
 }
 c.globalAlpha=1;
 if(w>540&&cover<.82){
  c.save();
  // Keep the clock readable as the sun crosses the center at midday.
  const behindClock=clamp(1-Math.abs(arc-.5)*5);
  c.globalAlpha=(1-cover*.7)*(day?1:1-warmth)*(1-.78*behindClock);
  glow(mx,my,m*6,.23);glow(mx,my,m*2,.24);
  c.translate(mx,my);c.rotate(-.64);
  if(day){
   const disc=c.createLinearGradient(0,-m,0,m);
   disc.addColorStop(0,'#fff6cf');disc.addColorStop(1,warmth>.5?'#ff8b24':'#f9b420');
   c.fillStyle=disc;
  }else{
   c.fillStyle='#ffce67';c.beginPath();c.arc(0,0,m,0,Math.PI*2);
   c.arc(m*.42,-m*.08,m*.94,0,Math.PI*2);c.clip('evenodd');
  }
  c.beginPath();c.arc(0,0,Math.max(1,m-.65),0,7);c.fill();c.restore();
 }
 if(!preview)clouds(state,false);
 c=canvas.getContext('2d');canvas.width=w*d;canvas.height=h*d;c.scale(d,d);
 function tree(x,y,s){
  c.beginPath();c.moveTo(x,y-s);
  for(let side of [-1,1]){
   for(let j=0;j<12;j++){
    const f=j/12,b=y-s+s*f;
    c.lineTo(x+side*s*(.01+.08*f),b);
    for(let k=1;k<=4;k++)c.lineTo(x+side*s*(.03+.16*f)*k/4,b+s*(.06*k+rand()*.05));
   }
   c.lineTo(x,y+s*.12);c.lineTo(x,y-s);
  }c.fill();
 }
 const layers=[
 [.49,.39,.48,.45,.57,.60,.63,.61,.58,.52,.45,.49,.37,.45],
 [.40,.50,.44,.53,.51,.63,.59,.65,.63,.59,.55,.44,.53,.44],
 [.48,.54,.52,.60,.63,.67,.68,.65,.69,.62,.56,.58,.49,.54],
 [.54,.55,.63,.64,.69,.74,.72,.69,.63,.66,.59,.58,.61,.55],
 [.58,.65,.67,.74,.75,.80,.79,.78,.76,.72,.68,.69,.63,.59],
 [.68,.72,.76,.81,.86,.88,.90,.86,.84,.83,.80,.76,.73,.68]];
 layers.forEach((points,l)=>{
  const ys=[];
  function ridge(a,b,u,v,amp){
   if(b-a<2){ys[a]=u;ys[b]=v;return}
   const mid=(a+b)>>1,z=(u+v)/2+(rand()-.5)*amp;
   ridge(a,mid,u,z,amp*.61);ridge(mid,b,z,v,amp*.61);
  }
  points.slice(1).forEach((v,i)=>ridge(Math.round(w*i/13),Math.round(w*(i+1)/13),points[i]*h,v*h,h*(l<3 ? .044:.02)));
  const fill=c.createLinearGradient(0,h*(.42+.05*l),0,h*(.60+.054*l));
  const tone=[45,32,21,13,7,2][l]*(.78+.48*light);
  const rgb=n=>'rgb('+n+','+Math.round(n*(muted?1:.87))+','+Math.round(n*(muted?1.12:.71))+')';
  fill.addColorStop(0,rgb(tone));fill.addColorStop(1,rgb(tone+[37,33,26,19,12,0][l]));
  c.fillStyle=fill;c.beginPath();c.moveTo(0,h);
  ys.forEach((y,x)=>c.lineTo(x,y));c.lineTo(w,h);c.fill();
  if(l>1){
   const size=[0,0,6,16,40,103][l]*Math.min(1.3,h/900);
   for(let x=0;x<w;x+=Math.max(1,Math.floor(size*(.025+rand()*.115))))
    tree(x,ys[x]+2,size*(.16+rand()**2*.96)*(.42+Math.abs(x/w-.5)*1.5));
  }
  if(l<3)glow(mx,h*(.535+l*.048),w*.27,.22-l*.045,.19);
 });
 const fade=c.createLinearGradient(0,h*.68,0,h);fade.addColorStop(0,'#0000');fade.addColorStop(1,'black');
 c.fillStyle=fade;c.fillRect(0,0,w,h);
 if(preview){preview.getContext('2d').drawImage(canvas,0,0);releaseCanvas(canvas)}
}
