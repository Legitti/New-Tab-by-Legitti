'use strict';
// A northern lake. Sky and shoreline use separate layers for drifting clouds.
function drawAurora(state,preview){
 const {arc,day,cover,light,warmth,phase,wet,fog}=state;
 const sky=preview||$('#skyLight'),shore=preview?document.createElement('canvas'):$('#mountains');
 const d=skyResolution();
 if(!preview){sky.width=innerWidth*d;sky.height=innerHeight*d;clouds(state,true)}
 shore.width=sky.width;shore.height=sky.height;
 const w=sky.width,h=sky.height,horizon=Math.floor(.713*h);
 let seed=57013;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let ctx=sky.getContext('2d');
 function gradient(top,bottom,colors){
  const g=ctx.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
 }
 const overcast=clamp(cover*.85+((wet||fog) ? .25 : 0));
 const night=[[1,3,13],[5,18,42],[19,58,79],[63,110,118]];
 const noon=[[6,24,49],[19,71,107],[88,155,182],[238,218,170]];
 const dusk=phase==='dawn'?[[8,7,31],[62,50,94],[215,119,128],[255,205,142]]:[[8,8,28],[49,45,91],[190,88,87],[255,176,77]];
 const colors=night.map((row,i)=>{
  const rgb=row.map((v,j)=>v+(noon[i][j]-v)*light);
  const c=rgb.map((v,j)=>v+(dusk[i][j]-v)*warmth);
  const gray=c[1]*(wet ? .62 : .87);
  return 'rgb('+c.map((v,j)=>Math.round(v+(gray*[.78,.92,1.08][j]-v)*overcast)).join(',')+')';
 });
 ctx.fillStyle=gradient(0,horizon,colors);ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#e2f6ff';
 for(let i=0;i<950;i++){
  const x=rand()*w,y=rand()*horizon,r=(.35+rand()**5*1.65)*h/940;
  ctx.globalAlpha=(1-light)*(1-cover)*rand()*(1-y/horizon);
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 // Overlapping light curtains appear as the sky darkens.
 ctx.globalCompositeOperation='lighter';
 const strength=(1-light)*(1-warmth)*(1-overcast)**2;
 for(let k=0;k<3&&strength>.01;k++){
  const ribbon=gradient(-h*.33,0,['#00000000','#7651e519','#4194b73d','#2df5b292','#37f9bd00']);
  const step=Math.max(1,Math.floor(w/1600));
  for(let x=0;x<w;x+=step){
   const u=x/w,t=u*8+arc*4+k*.76;
   const y=h*(.24+k*.082+.095*Math.sin(t)+.031*Math.sin(t*2.7)+.008*Math.sin(t*5));
   ctx.globalAlpha=strength*(.32+.17*rand()+.17*Math.sin(32*t)+.12*Math.cos(8*t));
   ctx.save();ctx.translate(x,y);ctx.transform(1,0,.24-u*.5,1,0,0);
   ctx.fillStyle=ribbon;ctx.fillRect(0,-h*.33,step+.35,h*.33);ctx.restore();
  }
 }
 ctx.globalCompositeOperation='source-over';
 const x=w*(.12+.76*arc),y=h*(.58-.43*Math.sin(Math.PI*arc)),radius=Math.min(h,w)*.032;
 ctx.globalAlpha=(1-overcast)**2*(.12+.88*clamp((Math.abs(arc-.5)-.08)*5));
 const halo=ctx.createRadialGradient(x,y,0,x,y,h*.27);
 halo.addColorStop(0,day?'#ffd780cc':'#b4e5ff83');halo.addColorStop(1,'#ffffff00');
 ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
 ctx.fillStyle=day?'#fff2be':'#d7eaff';ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=1;
 ctx=shore.getContext('2d');
 function spruce(x,y,size){
  if(size>h*.1){
   ctx.fillRect(x-size*.009,y-size*.94,size*.018,size*.94);
   ctx.beginPath();
   for(let j=0;j<68;j++){
    const f=j/68,top=y-size*(1-f*.91),length=size*(.005+f*.115)*(.52+rand()*.65);
    for(const dir of [-1,1]){
     ctx.moveTo(x,top);
     for(let q=1;q<=9;q++){
      const v=q/9;
      ctx.lineTo(x+dir*length*v,top+length*(.55*v+(q%2 ? .18 : 0)+rand()*.13));
     }
     ctx.lineTo(x,top+size*.045);ctx.closePath();
    }
   }
   ctx.fill();return;
  }
  ctx.beginPath();ctx.moveTo(x,y-size);
  for(let side of [-1,1]){
   for(let j=0;j<7;j++){
    const i=side<0?j:6-j;
    const a=x+side*size*(.04+i*.018)*(.7+.4*rand()),b=y-size*(.74-i*.12);
    if(side>0)ctx.lineTo(x+(a-x)*.45,b);
    ctx.lineTo(a,b);
    if(side<0)ctx.lineTo(x+(a-x)*.45,b);
   }
   if(side<0)ctx.lineTo(x,y);
  }
  ctx.fill();
 }
 for(let layer=0;layer<4;layer++){
  ctx.fillStyle=['#13294177','#0c1c30b0','#081321ed','#03080e'][layer];
  for(let i=0;i<w;i+=2){
   const u=i/w,edge=Math.abs(2*u-1)**2;
   const rise=(3-layer)*(.022+.014*Math.sin(13*u+layer*2)+.005*Math.cos(45*u))+.061*edge;
   const top=horizon-h*rise;
   ctx.fillRect(i,top,2,horizon-top);
   if(layer>0)spruce(i,top+2,h*(.003+(.006+.019*edge)*rand())*layer);
  }
 }
 // Mirror the shoreline in broken strips, with wind controlling the ripples.
 const reflection=document.createElement('canvas');reflection.width=w;reflection.height=Math.ceil(h*.64);
 const mirror=reflection.getContext('2d');const crop=horizon-reflection.height;
 mirror.drawImage(sky,0,-crop);mirror.drawImage(shore,0,-crop);
 for(let i=0;i<h-horizon;i++){
  const depth=i/(h-horizon),dx=(rand()-.5)*(2+depth*35)*(1+state.wind/8);
  ctx.drawImage(reflection,0,Math.max(0,reflection.height-1-i*2.2),w,1,dx-Math.abs(dx),horizon+i,w+2*Math.abs(dx),1);
 }
 releaseCanvas(reflection);
 ctx.fillStyle=gradient(horizon,h,['#02111b55','#010912ad','#000']);ctx.fillRect(0,horizon,w,h-horizon);
 for(let i=0;i<650;i++){
  const v=rand(),u=rand();
  ctx.globalAlpha=(1-v)*rand()*.22;
  ctx.fillStyle=Math.abs(u-x/w)<.04?'#ffde98':'#9bc7dc';
  ctx.fillRect(w*u,horizon+(h-horizon)*v,rand()*w*.023,1);
 }
 ctx.globalAlpha=1;ctx.fillStyle='#010305';
 for(let i=0;i<85;i++){
  const u=rand()**2*.17;
  spruce((rand()<.5?u:1-u)*w,h*1.06,h*(.1+.63*rand())*(1-u*5));
 }
 const veil=ctx.createRadialGradient(w*.5,h*.47,0,w*.5,h*.47,w*.51);
 veil.addColorStop(0,'#0009');veil.addColorStop(.64,'#0004');veil.addColorStop(1,'#0000');
 ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
 if(preview){sky.getContext('2d').drawImage(shore,0,0);releaseCanvas(shore)}
}
