'use strict'; let chartId=0;
function precipitationTrend(list,widths){
 let width=0;
 const points=list.map((v,i)=>{
  const x=width+widths[i]/2;
  width+=widths[i];
  const known=Number.isFinite(v.rain);
  const wet=known&&v.rain>=10;
  return {x,wet,known,y:wet?20-18*Math.min(1,v.rain/100):22,
   color:v.sky?.[0]==='Sleet'?'#BBE5FF':v.sky?.[1]==='snow'?'#FFFFFF':'#49B4FF'};
 });
 if(!points.some(p=>p.wet))return '';
 const id='wave'+(++chartId);
 const parts=[];
 // Fade to the baseline on dry hours and stop at the column edge for missing data.
 for(let i=0;i<points.length;){
  if(!points[i].wet){i++;continue}
  const start=i;
  while(points[i]?.wet)i++;
  const first=points[start],last=points[i-1];
  const edge=(p,neighbor,x)=>({...p,x:neighbor?.known?neighbor.x:x,y:neighbor?.known?22:p.y,wet:false});
  const band=[edge(first,points[start-1],first.x-widths[start]/2),
   ...points.slice(start,i),edge(last,points[i],last.x+widths[i-1]/2)];
  const left=band[0],right=band[band.length-1],key=id+'-'+start;
  const stops=band.map(p=>`<stop offset="${(p.x-left.x)/(right.x-left.x)}" stop-color="${p.color}" stop-opacity="${p.wet?1:0}"/>`).join('');
  let d=`M${left.x} ${left.y}`;
  for(let j=1;j<band.length;j++){
   const a=band[j-1],b=band[j],mid=(a.x+b.x)/2;
   d+=` C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
  }
  parts.push(`<defs><linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${left.x}" x2="${right.x}">${stops}</linearGradient></defs>
   <path d="${d} V26 H${left.x} Z" fill="url(#${key})" mask="url(#precipFade)"/>
   <path d="${d}" stroke="url(#${key})" stroke-width="1.8" fill="none"/>`);
 }
 return `<svg class="chart rain-chart" aria-hidden="true" width="${width}" height="26" viewBox="0 0 ${width} 26" preserveAspectRatio="none">${parts.join('')}</svg>`;
}
const fmiHost='https://opendata.fmi.fi/';
const labelWeather=label=>t(label,({Sunny:'Aurinkoista',Clear:'Selkeää','Partly cloudy':'Puolipilvistä',Cloudy:'Pilvistä',Fog:'Sumua',Rain:'Vesisadetta',Drizzle:'Tihkusadetta',Snow:'Lumisadetta',Sleet:'Räntää',Thunderstorm:'Ukkosta',Unknown:'Tuntematon'})[label]||label);
function fmiCode(n){
 return ({1:0,2:2,3:3,21:80,22:81,23:82,31:61,32:63,33:65,41:85,42:86,43:86,51:71,52:73,53:75,61:95,62:95,63:95,64:95,71:68,72:69,73:69,81:45,82:45})[n];
}
async function addFMI(data,lat,lon){
 if(!await originAccess(fmiHost,false))throw Error();
 const fields={Temperature:'temperature_2m',WindSpeedMS:'wind_speed_10m',WeatherSymbol3:'weather_code',PoP:'precipitation_probability',Humidity:'relative_humidity_2m',WindDirection:'wind_direction_10m',TotalCloudCover:'cloud_cover',FeelsLike:'apparent_temperature'};
 const start=new Date();start.setUTCMinutes(0,0,0);
 const query=new URLSearchParams({service:'WFS',version:'2.0.0',request:'getFeature',storedquery_id:'fmi::forecast::edited::weather::scandinavia::point::timevaluepair',latlon:lat+','+lon,timestep:60,starttime:start.toISOString().replace('.000',''),endtime:new Date(+start+86400000).toISOString().replace('.000',''),parameters:Object.keys(fields).join(',')});
 const doc=xmlDocument(await fetchXML(fmiHost+'wfs?'+query)),h=data.hourly;
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:data.timezone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
 let found=false;
 for(const series of doc.getElementsByTagNameNS('*','MeasurementTimeseries')){
  const name=series.getAttribute('gml:id')?.split('-').pop(),key=fields[name];
  if(!key||!h[key])continue;
  for(const sample of series.getElementsByTagNameNS('*','MeasurementTVP')){
   const time=fmt.format(new Date(sample.getElementsByTagNameNS('*','time')[0].textContent)).replace(' ','T');
   const i=h.time.indexOf(time);
   let v=Number(sample.getElementsByTagNameNS('*','value')[0].textContent);
   if(i<0||!Number.isFinite(v)||v===-9999)continue;
   if(key==='weather_code')v=fmiCode(v);
   if(v==null)continue;
   if(key==='temperature_2m')found=true;
   if(['relative_humidity_2m','precipitation_probability','cloud_cover'].includes(key))v=Math.round(v);
   h[key][i]=v;
   if(time.slice(0,13)===data.current.time.slice(0,13))data.current[key]=v;
  }
 }
 if(!found)throw Error();
 for(const [i,date] of data.daily.time.entries()){
  const temps=h.temperature_2m.filter((v,j)=>Number.isFinite(v)&&h.time[j].startsWith(date));
  if(temps.length){data.daily.temperature_2m_max[i]=Math.max(...temps);data.daily.temperature_2m_min[i]=Math.min(...temps)}
 }
}
function formatTime(stamp){
 if(prefs.clock==='24 h')return stamp.slice(11,16);
 const h=Number(stamp.slice(11,13)),min=stamp.slice(14,16);
 return (h%12||12)+(min==='00'?'':':'+min)+(h<12?' AM':' PM');
}
function solar(data,stamp){
 const d=data.daily;
 const events=['sunrise','sunset'].flatMap(kind=>(d[kind]||[]).filter(time=>time&&time>stamp).map(time=>({time,kind}))).sort((a,b)=>a.time.localeCompare(b.time));
 if(!events.length)return '';
 const {kind,time}=events[0],label=kind==='sunrise'?t('Sunrise','Auringonnousu'):t('Sunset','Auringonlasku');
 return '<span class="solar" data-tip="'+label+'" aria-label="'+label+' '+formatTime(time)+'">'+svg('fa-'+kind,18)+formatTime(time)+'</span>';
}
function speed(v){
 if(!Number.isFinite(v))return '—';
 return (v*(prefs.unit==='°F'?2.23694:1)).toLocaleString(t('en-US','fi-FI'),{maximumFractionDigits:1})+(prefs.unit==='°F'?' mph':' m/s');
}
function summary(data,idx){
 const h=data.hourly,c=idx<0?data.current:Object.fromEntries(Object.entries(h).map(([k,arr])=>[k,arr[idx]]));
 const day=Math.max(0,data.daily.time.indexOf(c.time.slice(0,10))),skyInfo=condition(c.weather_code,c.is_day);
 return '<div class="conditions">'+sky(skyInfo,59)+'<span class="temp">'+temp(c.temperature_2m).replace('°','')+'<sup>'+prefs.unit+'</sup></span><div class="data">'+esc(labelWeather(skyInfo[0]))+'<small>'+t('Feels like ','Tuntuu kuin ')+temp(c.apparent_temperature)+'</small></div></div>'+
 '<div class="metrics">'+svg('fa-high',12)+temp(data.daily.temperature_2m_max[day])+svg('fa-low',12)+temp(data.daily.temperature_2m_min[day])+svg('fa-drop',12)+Math.round(c.relative_humidity_2m)+'% '+svg('fa-wind',14)+speed(c.wind_speed_10m)+'</div><div class="sunRow">'+solar(data,c.time)+
 '<a class="weatherRepo" target="_blank" rel="noopener noreferrer" href="https://weather.legitti.com/"><img src="weather-icon.png" alt="" width="21" height="21" draggable="false"><span>Weather <b>by Legitti</b></span></a></div>';
}
// Composite the visible layers once, including any unfinished fade on rapid clicks.
function captureSky(){
 const scene=$('#landscape'),bounds=scene.getBoundingClientRect();
 const layers=scene.querySelectorAll('canvas:not([hidden])');
 if(!layers.length||!bounds.width||!bounds.height)return;
 const scale=prefs.theme==='Aurora'?skyResolution():Math.min(1,Math.sqrt(2073600/(bounds.width*bounds.height)));
 const snapshot=document.createElement('canvas');
 snapshot.width=Math.ceil(bounds.width*scale);snapshot.height=Math.ceil(bounds.height*scale);
 const ctx=snapshot.getContext('2d');
 ctx.scale(scale,scale);
 for(const layer of layers){
  if(!layer.width||!layer.height)continue;
  const rect=layer.getBoundingClientRect();
  ctx.globalAlpha=Number(getComputedStyle(layer).opacity);
  ctx.drawImage(layer,rect.left-bounds.left,rect.top-bounds.top,rect.width,rect.height);
 }
 return snapshot;
}
function fadeSky(snapshot){
 const scene=$('#landscape');
 scene.querySelector('.previousSky')?.remove();
 if(!snapshot)return;
 snapshot.className='previousSky';scene.append(snapshot);
 const fade=snapshot.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out'});
 fade.onfinish=fade.oncancel=()=>{snapshot.remove();snapshot.width=0};
}
let selectedHour='',lastChart;
function showWeather(data,note=''){
 const location='<button class="place" data-tip="'+t('Change Location','Vaihda sijaintia')+'">'+svg('fa-pin',15)+'<span>'+esc(prefs.city?.name)+'</span>'+svg('chevron-down',10)+'</button>';
 const previous=$('#hoursList')?.scrollLeft||0;
 const reload='<button id="reload" aria-label="'+t('Refresh Weather','Päivitä sää')+'">'+svg('rotate-right',15)+'</button>';
 let html='<div class="current"><div class="weatherHead">'+location+'<small id="previewHour" hidden></small>'+reload+'</div><div id="summary"></div></div>';
 if(data){
  const h=data.hourly,start=Math.max(0,h.time.indexOf(data.current.time.slice(0,13)+':00'));
  const list=h.time.slice(start,start+24).map((time,i)=>{
   const j=start+i,c=i?h:data.current;
   const rain=h.precipitation_probability[j];
   const symbol=condition(i?c.weather_code[j]:c.weather_code,i?c.is_day[j]:c.is_day);
   if(['rain','snow'].includes(symbol[1]))symbol[3]=Math.max(symbol[2],rain>=85?3:rain>=50?2:1);
   return {time,sky:symbol,rain,wind:h.wind_speed_10m[j],degrees:i?h.temperature_2m[j]:data.current.temperature_2m,mm:h.precipitation?.[j]};
  });
  const chart=precipitationTrend(list,list.map(()=>74));
  const buttons=list.map((v,i)=>{
   const snow=v.sky[1]==='snow',wet=v.rain>=50,mm=v.mm,imperial=prefs.unit==='°F';
   const amount=mm>=(imperial ? .254:.1)?(imperial?mm/25.4:mm).toLocaleString(t('en-US','fi-FI'),{maximumFractionDigits:imperial?2:1})+(imperial?' in':' mm'):'';
   return '<button class="hour" data-idx="'+(i?start+i:-1)+'" data-tip="'+esc(labelWeather(v.sky[0]))+'"><small>'+(i?formatTime(v.time):t('Now','Nyt'))+'</small>'+sky(v.sky,38)+'<b>'+temp(v.degrees)+'</b><span class="chance '+(wet?'likely':'')+'">'+svg(snow?'fa-snow':'fa-drop',12)+(v.rain==null?'—':v.rain+'%')+'</span><small>'+speed(v.wind)+'</small>'+(amount?'<small>'+amount+'</small>':'')+'</button>';
  }).join('');
  html+='<div class="hourPanel"><div class="hourTop">'+svg('fa-clock',15)+t('Hourly Forecast','Tuntiennuste')+'<button id="prev" aria-label="'+t('Earlier','Aiemmin')+'">'+svg('chevron-left',12)+'</button><button id="next" aria-label="'+t('Later','Myöhemmin')+'">'+svg('chevron-right',12)+'</button></div><div id="hoursList"><div id="hourTrack" class="'+(chart?'wet':'')+'">'+buttons+chart+'</div></div></div>';
 }
 $('#forecast').innerHTML=html;
 $('.place').onclick=places;$('#reload').onclick=()=>{
  selectedHour='';
  weather(true);
 };
 $('#notice').textContent=note||(data?.fallback?t('Using Open-Meteo · Selected source unavailable','Käytössä Open-Meteo · Valittu lähde ei ole saatavilla'):'');
 if(!data)return;
 const scroll=$('#hoursList'),hours=[...scroll.querySelectorAll('.hour')];
 function preview(idx){
  selectedHour=idx<0?'':data.hourly.time[idx];
  for(const b of hours)b.setAttribute('aria-pressed',String(+b.dataset.idx===idx));
  $('#summary').innerHTML=summary(data,idx);
  $('#previewHour').hidden=idx<0;
  $('#previewHour').textContent=idx<0?'':formatTime(selectedHour);
  if(idx>=0){
   const current=Object.fromEntries(Object.entries(data.hourly).map(([key,v])=>[key,v[idx]]));
   const stamp=current.time;
   wallpaper({...data,current,previewTime:stamp});
  }else wallpaper(data);
 }
 const selected=hours.find(b=>data.hourly.time[+b.dataset.idx]===selectedHour);
 preview(selected?+selected.dataset.idx:-1);
 for(const b of hours)b.onclick=()=>{
  const idx=b.getAttribute('aria-pressed')==='true'?-1:+b.dataset.idx;
  if(idx<0&&!selectedHour)return;
  const previousSky=!reduced.matches&&prefs.motion!==false?captureSky():null;
  preview(idx);
  fadeSky(previousSky);
  if(!reduced.matches){
   for(const node of [$('#summary'),$('#previewHour')]){
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'});
   }
  }
 };
 scroll.scrollLeft=previous;
 const update=()=>{$('#prev').disabled=scroll.scrollLeft<2;$('#next').disabled=scroll.scrollLeft+scroll.clientWidth>=scroll.scrollWidth-2};
 scroll.onscroll=update;update();
 for(const [id,dir] of [['#prev',-1],['#next',1]])$(id).onclick=()=>scroll.scrollBy({left:dir*74*Math.max(1,Math.floor(scroll.clientWidth/74)),behavior:reduced.matches?'auto':'smooth'});
 let goal=0,frame=0,last=0;
 function glide(now){
  const delta=goal-scroll.scrollLeft,elapsed=Math.max(1,now-last);
  last=now;
  if(!scroll.isConnected||Math.abs(delta)<1){scroll.scrollLeft=goal;frame=0;return}
  scroll.scrollLeft+=Math.sign(delta)*Math.max(1,Math.abs(delta)*(1-Math.exp(-elapsed/85)));
  frame=requestAnimationFrame(glide);
 }
 function stop(){cancelAnimationFrame(frame);frame=0}
 scroll.onpointerdown=stop;
 scroll.onwheel=e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)){stop();return}
  e.preventDefault();
  const amount=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?scroll.clientWidth:1);
  goal=Math.round(Math.max(0,Math.min(scroll.scrollWidth-scroll.clientWidth,(frame?goal:scroll.scrollLeft)+amount)));
  if(reduced.matches){stop();scroll.scrollLeft=goal}
  else if(!frame){last=performance.now();frame=requestAnimationFrame(glide)}
 };
}
let seq=0,loading='',shown='';
// Let the request and the return to Now run together, including on fast responses.
async function returnToNow(scroll){
 if(!scroll)return;
 if(reduced.matches||document.hidden){scroll.scrollLeft=0;return}
 const start=scroll.scrollLeft;
 const duration=start?Math.min(460,220+start*.18):210;
 const track=scroll.querySelector('#hourTrack');
 const fade=track.animate([{opacity:1},{opacity:.52,offset:.36},{opacity:1}],duration);
 let frame;
 function move(){
  if(!scroll.isConnected)return;
  const t=Math.min(1,fade.currentTime/duration);
  scroll.scrollLeft=start*(1-t)**3;
  if(t<1)frame=requestAnimationFrame(move);
 }
 if(start)move();
 try{await fade.finished}catch{}
 cancelAnimationFrame(frame);
 scroll.scrollLeft=0;
}
async function weather(force=false){
 $('#weather').hidden=!prefs.weather;
 $('#weather').classList.toggle('compact',prefs.weatherInfo===false);
 if(!prefs.weather||!prefs.city){
  wallpaper(null);seq++;loading=shown=selectedHour='';lastChart=null;
  $('#weather').classList.add('setup');
  $('#forecast').innerHTML='<button class="place">'+svg('fa-pin',16)+t('Choose a Weather Location','Valitse sääpaikkakunta')+svg('chevron-down',11)+'</button>';
  $('#notice').textContent='';$('.place').onclick=places;return;
 }
 $('#weather').classList.remove('setup');
 const {latitude,longitude}=prefs.city,source=prefs.source||'auto',id=[latitude,longitude,source].join(',');
 if(shown!==id){selectedHour='';shown=id;$('#forecast').replaceChildren();lastChart=null}
 const cache=read('forecast',{}),old=cache.id===id?cache.data:null;
 const stamp=[cache.saved,id,prefs.lang,prefs.city.name,prefs.unit,prefs.clock].join('|');
 if(loading&&loading!==id){seq++;loading=''}
 if(old&&!force&&Date.now()-cache.saved<900000){
  if(lastChart!==stamp){showWeather(old);lastChart=stamp}
  else wallpaper(selectedHour?activeSky:old);
  return;
 }
 if(loading===id){if(!lastPaint)wallpaper(activeSky);return}
 loading=id;const token=++seq;lastChart=null;
 if(!old)wallpaper(null);
 showWeather(old,old?'':t('Checking weather…','Haetaan säätä…'));
 const returning=force?returnToNow($('#hoursList')):null;
 $('#reload').classList.add('spin');$('#reload').disabled=true;
 try{
  const args=new URLSearchParams({latitude,longitude,current:'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,wind_direction_10m,cloud_cover',hourly:'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation_probability,precipitation',daily:'temperature_2m_max,temperature_2m_min,sunrise,sunset',timezone:'auto',forecast_days:3,wind_speed_unit:'ms'});
  const api='https://api.open-meteo.com/v1/forecast?';
  let data;
  if(source==='foreca'){
   try{data=await forecaWeather(latitude,longitude)}catch{}
  }
  if(models[source]){
   try{data=await request(api+args+'&models='+models[source])}catch{}
  }
  if(!Number.isFinite(data?.current?.temperature_2m)){
   data=await request(api+args);data.fallback=source==='foreca'||!!models[source];
  }
  if(token!==seq)return;
  if(!Number.isFinite(data.current?.temperature_2m))throw Error();
  if(source==='fmi'){
   try{await addFMI(data,latitude,longitude)}catch{data.fallback=true}
  }
  if(token!==seq)return;
  if(returning)await returning;
  if(token!==seq)return;
  const saved=Date.now();
  if(force)selectedHour='';
  showWeather(data);
  save('forecast',{id,data,saved});
  lastChart=[saved,id,prefs.lang,prefs.city.name,prefs.unit,prefs.clock].join('|');
  if(force)notify(t('Weather updated','Säätiedot päivitetty'));
 }catch{
  if(returning)await returning;
  if(token===seq){
   showWeather(old,old?t('Offline · Saved ','Ei yhteyttä · Tallennettu ')+new Date(cache.saved).toLocaleString():t('Weather unavailable. Try again.','Säätiedot eivät ole saatavilla. Yritä uudelleen.'));
   if(!old||Date.now()-cache.saved>=10800000)wallpaper(null);
   if(force)notify(t('Weather update failed','Säätietojen päivitys epäonnistui'),true);
  }
 }finally{if(token===seq)loading=''}
}

const forecaOrigin='https://weatherapi.foreca.net/';
function forecaCode(symbol){
 const [,sky,rain,type]=symbol;
 if(rain==='4')return 95;
 if(rain==='0')return [0,1,2,2,3,1,45][sky];
 if(type==='2')return rain==='2'?85:rain==='1'?71:73;
 if(type==='1')return rain==='1'?68:69;
 return rain==='2'?80:rain==='1'?61:63;
}
async function forecaWeather(latitude,longitude){
 const key=localStorage.getItem('forecaToken');
 if(!key)throw Error();
 async function load(path,extra=''){
  const endpoint=forecaOrigin+'api/v1/'+path+'/'+longitude+','+latitude+'?dataset=full&rounding=0'+extra;
  const response=await fetch(endpoint,{headers:{Authorization:'Bearer '+key},redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error();
  return response.json();
 }
 const [{current:now},{forecast:hours},{forecast:days}]=await Promise.all([
  load('current'),load('forecast/hourly','&periods=48&history=1'),load('forecast/daily','&periods=3')
 ]);
 function report(o){
  if(!Number.isFinite(o.temperature)||!o.symbol)throw Error();
  return {time:o.time.slice(0,16),temperature_2m:o.temperature,apparent_temperature:o.feelsLikeTemp??o.temperature,
   weather_code:forecaCode(o.symbol),is_day:+o.symbol.startsWith('d'),relative_humidity_2m:o.relHumidity,
   wind_speed_10m:o.windSpeed,wind_direction_10m:o.windDir,cloud_cover:o.cloudiness,
   precipitation:o.precipAccum??null,precipitation_probability:o.precipProb??null};
 }
 const columns=rows=>Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.map(r=>r[k])]));
 const current=report(now);
 const hourly=columns(hours.map(report));
 const daily=columns(days.map(day=>{
  const solar=time=>time?day.date+'T'+time.slice(0,5):null;
  return {time:day.date,temperature_2m_max:day.maxTemp,temperature_2m_min:day.minTemp,sunrise:solar(day.sunrise),sunset:solar(day.sunset)};
 }));
 const offset=(Date.parse(current.time+'Z')-Date.parse(now.time))/1000;
 return {current,hourly,daily,utc_offset_seconds:Math.round(offset/60)*60};
}
