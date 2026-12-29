// A repeatable panorama, painted once per viewport change.
function landscape(theme){
 const canvas=document.querySelector('#mountains');
 canvas.hidden=theme==='Black';
 if(canvas.hidden)return;
 let seed=76241;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2),c=canvas.getContext('2d');
 canvas.width=w*d; canvas.height=h*d;c.scale(d,d);
 const gray=theme==='Graphite',gold=gray?'201,209,221':'249,180,32';
 const sky=c.createLinearGradient(0,0,0,h);
 ['#010101','#070707',gray?'#202328':'#221b11',gray?'#565b63':'#755126','#080808'].forEach((v,i)=>sky.addColorStop([0,.28,.49,.64,1][i],v));
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 function glow(x,y,r,alpha,scale=1){
  c.save();c.translate(x,y);c.scale(1,scale);
  let g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'rgba('+gold+','+alpha+')');g.addColorStop(1,'rgba('+gold+',0)');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
 }
 glow(w*.82,h*.53,w*.38,.48,.41);glow(w*.09,h*.55,w*.32,.23,.47);
 for(let i=0;i<w*h/1850;i++){
  const x=rand()*w,y=rand()*h*.56,r=rand()**5+.25;
  c.fillStyle='rgba(255,244,218,'+(.12+rand()*.63)+')';
  c.beginPath();c.arc(x,y,r,0,7);c.fill();
  if(r>1.19){c.fillRect(x-3,y-.25,6,.5);c.fillRect(x-.25,y-3,.5,6)}
 }
 const mx=w*.813,my=h*.236,m=Math.min(w*.031,h*.043);
 if(w>740){
  glow(mx,my,m*4,.14);glow(mx,my,m*1.6,.12);
  c.save();c.translate(mx,my);c.rotate(-.64);
  c.fillStyle=gray?'#eee':'#ffce67';c.beginPath();c.arc(0,0,m,0,Math.PI*2);
  c.arc(m*.42,-m*.08,m*.94,0,Math.PI*2);c.clip('evenodd');
  c.beginPath();c.arc(0,0,m-.65,0,7);c.fill();c.restore();
 }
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
  points.slice(1).forEach((v,i)=>ridge(Math.round(w*i/13),Math.round(w*(i+1)/13),points[i]*h,v*h,h*(l<3?.044:.02)));
  const fill=c.createLinearGradient(0,h*(.42+.05*l),0,h*(.60+.054*l));
  const tone=[45,32,21,13,7,2][l];
  const rgb=n=>'rgb('+n+','+Math.round(n*(gray?1:.87))+','+Math.round(n*(gray?1.06:.71))+')';
  fill.addColorStop(0,rgb(tone));fill.addColorStop(1,rgb(tone+[37,33,26,19,12,0][l]));
  c.fillStyle=fill;c.beginPath();c.moveTo(0,h);
  ys.forEach((y,x)=>c.lineTo(x,y));c.lineTo(w,h);c.fill();
  if(l>1){
   const size=[0,0,6,16,40,103][l]*Math.min(1.3,h/900);
   for(let x=0;x<w;x+=Math.max(1,Math.floor(size*(.025+rand()*.115))))
    tree(x,ys[x]+2,size*(.16+rand()**2*.96)*(.42+Math.abs(x/w-.5)*1.5));
  }
  if(l<3)glow(w*.82,h*(.535+l*.048),w*.27,.22-l*.045,.19);
 });
 const fade=c.createLinearGradient(0,h*.68,0,h);fade.addColorStop(0,'#0000');fade.addColorStop(1,'black');
 c.fillStyle=fade;c.fillRect(0,0,w,h);
}
