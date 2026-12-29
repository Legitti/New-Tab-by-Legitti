'use strict';
function sky([label,k,intensity=2,marks=intensity],n=36){
 const fill=['sun','moon','storm'].includes(k)?'url(#sun)':'url(#cloud)';
 const wet=k==='rain'||k==='snow',mixed=label==='Sleet';
 let shapes=`<use href="#fa-${wet?'wet':k}" width="100" height="100"/>`;
 if(wet){
  const count=mixed?intensity+1:marks;
  for(let i=0;i<count;i++){
   const flake=k==='snow'&&(!mixed||i%2===1);
   const size=flake||count===3?28:25;
   const x=50-size/2+(count===2?34:31)*(i-(count-1)/2);
   shapes+=`<use href="#${flake?'fa-snow':'cloud-drop'}" x="${x}" y="68" width="${size}" height="${size}" fill="${intensity===3?'#F9B420':'url(#silver)'}"/>`;
  }
 }
 return `<svg role="img" aria-label="${label}" width="${n}" height="${n}" viewBox="0 0 100 100" fill="${fill}"><g transform="translate(11 11) scale(.78)">${shapes}</g></svg>`;
}
const $=s=>document.querySelector(s);
const svg=(name,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'"><use href="#'+(name.startsWith('fa-')?'':'i-')+name+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(i=>i.replaceWith(document.createRange().createContextualFragment(svg(i.dataset.i))));
const read=(key,fallback)=>JSON.parse(localStorage.getItem(key)??'null')??fallback;
function save(key,data){localStorage.setItem(key,JSON.stringify(data))}
const defaults={name:'',engine:'Brave',theme:'Gold',clock:'24 h',unit:'°C',weather:true,quote:true,shortcuts:true,city:null};
let prefs=read('prefs',defaults),tasks=read('tasks',[]),links=read('links',[
 ['YouTube','https://youtube.com','youtube'],['Gmail','https://mail.google.com','envelope'],['GitHub','https://github.com','github'],['Reddit','https://reddit.com','reddit'],['Spotify','https://open.spotify.com','spotify'],['Discord','https://discord.com/app','discord']
]);
const engines={Brave:['brave','https://search.brave.com/search?q='],Google:['google','https://www.google.com/search?q='],DuckDuckGo:['magnifying-glass','https://duckduckgo.com/?q='],Bing:['microsoft','https://www.bing.com/search?q='],YouTube:['youtube','https://www.youtube.com/results?search_query=']};
function esc(x){return String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function url(s){
 if(!s||/\s/.test(s)||(!/^https?:\/\//i.test(s)&&!/^([\w-]+\.)+[\w-]+(:\d+)?([/?#]|$)|^localhost(:\d+)?([/?#]|$)/i.test(s)))return;
 try{const u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);if(!u.username&&!u.password)return u.href}catch{}
}
function choose(key,value){prefs[key]=value;save('prefs',prefs);render()}
function menu(open){
 $('#engines').hidden=!open;$('#engine').setAttribute('aria-expanded',open);
 if(!open)return;
 $('#engines').innerHTML=Object.entries(engines).map(([k,[icon]])=>'<button class="'+(k===prefs.engine?'picked':'')+'">'+svg(icon)+' '+k+'</button>').join('');
 $('#engines').querySelectorAll('button').forEach(b=>b.onclick=()=>{choose('engine',b.textContent.trim());menu(false);$('#query').focus()});
}
$('#engine').onclick=()=>menu($('#engines').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#engine,#engines'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(e.key==='/'&&!$('#modal').open&&document.activeElement!==$('#query')){e.preventDefault();$('#query').focus()}
});
$('#search').onsubmit=e=>{
 e.preventDefault();const q=$('#query').value.trim();
 if(q)location.assign(url(q)||engines[prefs.engine][1]+encodeURIComponent(q));
};
document.addEventListener('contextmenu',e=>e.preventDefault(),true);
let quoteDay=-1,quoteIndex=0;
function displayQuote(){
 $('#quote span').textContent='“'+quotes[quoteIndex]+'”';
}
$('#quote').onclick=()=>{
 quoteIndex=(quoteIndex+1)%quotes.length;
 displayQuote();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('#quote span').animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}],190);
};
const pad=n=>String(n).padStart(2,'0');
function tick(){
 const now=new Date(),h=now.getHours(),ampm=prefs.clock==='12 h';
 $('#hours').textContent=pad(ampm?h%12||12:h);
 $('#minutes').textContent=pad(now.getMinutes());
 $('#period').textContent=ampm?h>=12?'PM':'AM':'';
 $('#date').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
 $('#greet').textContent='Good '+(h<12?'morning':h<18?'afternoon':'evening')+(prefs.name?', ':'');
 $('#who').textContent=prefs.name;
 const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
 if(day!==quoteDay){quoteDay=day;quoteIndex=day%quotes.length;displayQuote()}

}
function panel(title,html){
 $('#modal h2').textContent=title;$('#content').innerHTML=html;
 if(!$('#modal').open)$('#modal').showModal();
 $('#modal').scrollTop=0;
}
const closePanel=()=>$('#modal').close();
$('#close').onclick=closePanel;
$('#modal').onclick=e=>{if(e.target===$('#modal')){
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
}};
const shortcutIcons=['link','house','star','github','youtube','envelope','reddit','spotify','discord','google-drive','google','brave','instagram','facebook','x-twitter','linkedin','twitch','whatsapp','microsoft'];
const iconNames={github:'GitHub',youtube:'YouTube','google-drive':'Google Drive','x-twitter':'X (Twitter)',linkedin:'LinkedIn',whatsapp:'WhatsApp'};
function select(id,label,opts,value){
 return '<label class="row">'+label+'<select id="'+id+'">'+opts.map(o=>'<option value="'+esc(o)+'" '+(o===value?'selected':'')+'>'+esc(id==='symbol'?(iconNames[o]||o[0].toUpperCase()+o.slice(1)):o)+'</option>').join('')+'</select></label>';
}
// Keep the original hit areas stable while the tiles slide into their preview slots.
const strip=$('#links');
let drag=null,suppressClick=false;
function moveShortcut(from,to){
 const order=links.slice();
 order.splice(to,0,order.splice(from,1)[0]);
 save('links',order);links=order;shortcuts();
}
strip.addEventListener('keydown',e=>{
 const anchor=e.target.closest('a');
 if(!anchor||!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const from=[...strip.children].indexOf(anchor.parentElement),to=from+(e.key==='ArrowRight'?1:-1);
 if(to<0||to>=links.length)return;
 moveShortcut(from,to);strip.children[to].querySelector('a').focus();
});
strip.addEventListener('click',e=>{
 if(suppressClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
},true);
strip.onpointerdown=e=>{
 suppressClick=false;
 const anchor=e.target.closest('a');
 if(!anchor||drag||e.button!==0||!e.isPrimary||links.length<2||e.ctrlKey||e.shiftKey||e.metaKey)return;
 const tiles=[...strip.querySelectorAll('.shortcut:has(a)')],from=tiles.indexOf(anchor.parentElement);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,from,to:from,tiles,anchor};
 anchor.setPointerCapture(e.pointerId);
};
function previewOrder(){
 const d=drag;if(!d?.ghost)return;
 const box=strip.getBoundingClientRect();
 const {px,py}=d;
 d.ghost.style.left=px-d.dx+'px';d.ghost.style.top=py-d.dy+'px';
 d.inside=px>=box.left-22&&px<=box.right+22&&py>=box.top-18&&py<=box.bottom+18;
 let nearest=Infinity,target=d.from;
 if(d.inside){
  const delta=(strip.scrollTop-d.scroll)*d.scale;
  d.slots.forEach((s,i)=>{
   const distance=Math.hypot(s.x+s.width/2-px,s.y+s.height/2-py-delta);
   if(distance<nearest){nearest=distance;target=i}
  });
  const dir=py<box.top+20?-1:py>box.bottom-20?1:0;
  if(dir){
   const before=strip.scrollTop;strip.scrollTop+=dir*5;
   if(before!==strip.scrollTop)d.frame=requestAnimationFrame(previewOrder);
  }
 }
 if(target===d.to)return;
 d.to=target;
 const order=d.tiles.slice();
 order.splice(target,0,order.splice(d.from,1)[0]);
 order.forEach((tile,i)=>{
  const old=d.slots[d.tiles.indexOf(tile)],next=d.slots[i];
  tile.style.transform='translate('+((next.x-old.x)/d.scale)+'px,'+((next.y-old.y)/d.scale)+'px)';
 });
}
strip.onpointermove=e=>{
 const d=drag;if(!d||e.pointerId!==d.id)return;
 if(!d.ghost){
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;
  suppressClick=true;
  d.slots=d.tiles.map(el=>el.getBoundingClientRect());d.scroll=strip.scrollTop;
  const src=d.tiles[d.from],slot=d.slots[d.from];
  d.scale=slot.width/src.offsetWidth;d.dx=d.x-slot.left;d.dy=d.y-slot.top;
  d.ghost=src.cloneNode(true);d.ghost.classList.add('floating');d.ghost.inert=true;
  d.ghost.style.transform='scale('+d.scale+')';document.body.append(d.ghost);
  src.classList.add('held');strip.classList.add('sorting');
 }
 d.px=e.clientX;d.py=e.clientY;cancelAnimationFrame(d.frame);previewOrder();
};
function finishDrag(commit=false){
 const d=drag;if(!d)return;
 drag=null;
 if(d.anchor.hasPointerCapture(d.id))d.anchor.releasePointerCapture(d.id);
 if(!d.ghost)return;
 cancelAnimationFrame(d.frame);d.ghost.remove();strip.classList.remove('sorting');
 d.tiles.forEach(tile=>{tile.style.transform='';tile.classList.remove('held')});
 if(commit&&d.inside&&d.from!==d.to)moveShortcut(d.from,d.to);
}
strip.onpointerup=e=>{if(e.pointerId===drag?.id)finishDrag(true)};
strip.onlostpointercapture=strip.onpointercancel=e=>{if(e.pointerId===drag?.id)finishDrag()};
window.addEventListener('blur',()=>finishDrag());
window.addEventListener('resize',()=>finishDrag());
document.addEventListener('keydown',e=>{if(e.key==='Escape')finishDrag()});
function shortcuts(){
 finishDrag();
 $('#links').innerHTML=links.map(([name,href,icon])=>'<div class="shortcut"><a draggable="false" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight" href="'+esc(href)+'"><span>'+svg(icon,24)+'</span><label>'+esc(name)+'</label></a><button class="edit" title="Edit '+esc(name)+'">'+svg('pen',11)+'</button></div>').join('')+
 '<div class="shortcut"><button id="add"><span>'+svg('plus',20)+'</span>Add</button></div>';
 $('#add').onclick=()=>edit(links.length);
 document.querySelectorAll('.shortcut .edit').forEach((b,i)=>{
  b.onclick=()=>edit(i);
 });
}
function edit(i){
 const [name='',href='',icon='link']=links[i]||[];
 panel(name?'Edit Shortcut':'Add Shortcut','<form style="display:block" id="edit"><label>Name<input id="name" required maxlength="24" value="'+esc(name)+'"></label><label>Website<input required id="address" placeholder="example.com" value="'+esc(href)+'"></label>'+
 select('symbol','Icon',shortcutIcons,icon)+'<div class="row"><button type="button" id="delete">'+(name?'Delete':'Cancel')+'</button><button class="gold">Save</button></div></form>');
 function finish(){save('links',links);shortcuts();closePanel()}
 $('#delete').onclick=()=>{if(name)links.splice(i,1);finish()};
 $('#address').oninput=e=>e.target.setCustomValidity('');
 $('#edit').onsubmit=e=>{
  e.preventDefault();const target=url($('#address').value.trim());
  if(!target){$('#address').setCustomValidity('Enter a website address.');$('#address').reportValidity();return}
  links[i]=[$('#name').value.trim()||new URL(target).hostname,target,$('#symbol').value];finish();
 };
 $('#name').focus();
}
function count(){$('#count').textContent=tasks.filter(t=>!t.done).length||''}
function todo(index=-1){
 panel('Tasks','<form id="newTask"><div class="taskEntry"><input id="taskText" required maxlength="200" placeholder="Add a task…" aria-label="Task" autocomplete="off"><button class="gold" aria-label="Save task">'+svg(index<0?'plus':'check')+'</button></div></form><div id="list"></div>');
 const input=$('#taskText');
 function update(){save('tasks',tasks);count();todo()}
 if(index>=0)input.value=tasks[index].text;
 $('#newTask').onsubmit=e=>{
  e.preventDefault();const text=input.value.trim();if(!text)return;
  const entry={text};
  if(index<0)tasks.push(entry);else Object.assign(tasks[index],entry);
  update();
 };
 if(!tasks.length)$('#list').innerHTML='<p>Your tasks will be saved on this device.</p>';
 tasks.map((t,i)=>({...t,i})).sort((a,b)=>+!!a.done- +!!b.done||+!!b.pin- +!!a.pin).forEach(({text,i,done,pin})=>{
  const row=document.createElement('div');row.className='row task'+(done?' done':'');
  row.innerHTML='<input aria-label="Complete task" type="checkbox" '+(done?'checked':'')+'><div class="taskCopy"><span>'+esc(text)+'</span></div><button title="Edit">'+svg('pen',13)+'</button><button class="'+(pin?'on':'')+'" title="'+(pin?'Unpin':'Pin')+'">'+svg('thumbtack',14)+'</button><button title="Delete">'+svg('trash',13)+'</button>';
  row.children[0].onchange=()=>{tasks[i].done=!done;update()};
  row.children[2].onclick=()=>todo(i);row.children[3].onclick=()=>{tasks[i].pin=!pin;update()};
  row.children[4].onclick=()=>{tasks.splice(i,1);update()};$('#list').append(row);
 });
 input.focus();
}
$('#tasks').onclick=()=>todo();
const transferKey='legitti-new-tab';
function selectionForm(data,restoring){
 const fields=[];
 if(data.settings)fields.push(['settings','Settings',[data.settings.name,data.settings.city?.name,data.settings.engine].filter(Boolean).join(' · ')]);
 if(data.links)fields.push(['links','Shortcuts ('+data.links.length+')',data.links.length?data.links.slice(0,4).map(l=>l[0]).join(', ')+(data.links.length>4?'…':''):'Empty list']);
 const action=restoring?'Import':'Export';
 panel(action+' Backup','<p>'+(restoring?'Selected items will replace your current data. Only import files you trust.':'Choose what to save in a local JSON file. Settings include your name and weather location.')+'</p>'+
 fields.map(([id,label,detail])=>'<label class="row backupChoice"><span>'+label+'<small>'+esc(detail)+'</small></span><input type="checkbox" checked value="'+id+'"></label>').join('')+
 '<p>Tasks and notes stay on this device.</p><p id="transferStatus" role="status"></p><div class="row"><button id="cancelTransfer">Back</button><button class="gold" id="transfer">'+action+'</button></div>');
 $('#cancelTransfer').onclick=settings;
 const status=$('#transferStatus');
 $('#transfer').onclick=()=>{
  const keys=Array.from(document.querySelectorAll('.backupChoice input:checked'),el=>el.value);
  if(!keys.length){status.textContent='Select at least one item.';return}
  if(!restoring){
   const file={app:transferKey,version:1};
   for(const k of keys)file[k]=data[k];
   const a=document.createElement('a');
   a.download='Legitti-Tab-'+new Date().toISOString().slice(0,10)+'.json';
   a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   status.textContent='Backup download started.';
   return;
  }
  const old=localStorage.getItem('links');
  try{
   if(keys.includes('links'))save('links',data.links);
   if(keys.includes('settings'))save('prefs',data.settings);
  }catch{
   if(keys.includes('links'))old===null?localStorage.removeItem('links'):localStorage.setItem('links',old);
   status.textContent='Not enough browser storage. Nothing was imported.';return;
  }
  if(keys.includes('links'))links=data.links;
  if(keys.includes('settings'))prefs=data.settings;
  render();settings();
  $('#backupStatus').textContent='Imported '+keys.map(k=>k==='settings'?'settings':links.length+' shortcuts').join(' and ')+'.';
  $('#backupStatus').scrollIntoView({block:'nearest'});
 };
}
function validateBackup(data){
 if(data?.app!==transferKey||data.version!==1||(!data.links&&!data.settings))throw Error();
 const clean={};
 if('settings' in data){
  const {name,city,weather,shortcuts,quote,unit,engine,theme,clock}=data.settings;
  const {latitude,longitude,name:cityName}=city||{};
  if(typeof name!=='string'||name.length>28||(city!==null&&(typeof cityName!=='string'||!cityName.trim()||cityName.length>256||
     !Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180))||
     ![weather,shortcuts,quote].every(flag=>typeof flag==='boolean')||
     !Object.keys(engines).includes(engine)||!['Gold','Graphite','Black'].includes(theme)||
     !['24 h','12 h'].includes(clock)||!['°C','°F'].includes(unit))throw Error();
  clean.settings={name,city:city===null?null:{name:cityName,latitude,longitude},weather,shortcuts,quote,unit,engine,theme,clock};
 }
 if('links' in data){
  if(!Array.isArray(data.links)||data.links.length>2000)throw Error();
  clean.links=data.links.map(entry=>{
   if(!Array.isArray(entry)||entry.length!==3)throw Error();
   const [label,href,icon]=entry;
   if(typeof label!=='string'||!label.trim()||label.length>256||typeof href!=='string'||
      !/^https?:\/\//i.test(href)||!url(href)||!shortcutIcons.includes(icon))throw Error();
   return [label,href,icon];
  });
 }
 return clean;
}
function setupTransfer(){
 const file=$('#backupFile'),status=$('#backupStatus');
 $('#export').onclick=()=>selectionForm({settings:prefs,links},false);
 $('#import').onclick=()=>{file.value='';file.click()};
 file.onchange=async()=>{
  const chosen=file.files[0];if(!chosen)return;
  try{
   if(chosen.size>2097152)throw Error();
   const data=validateBackup(JSON.parse(await chosen.text()));
   if(file.isConnected&&$('#modal').open)selectionForm(data,true);
  }catch{
   status.textContent='Choose a valid Legitti Tab JSON backup under 2 MB. Nothing changed.';
   status.scrollIntoView({block:'nearest'});
  }
 };
}
function settings(){
 const fields={theme:['Background',['Gold','Graphite','Black']],clock:['Time format',['24 h','12 h']],unit:['Temperature',['°C','°F']],engine:['Search engine',Object.keys(engines)]};
 panel('Settings','<label>Your name<input id="user" placeholder="Optional" maxlength="28" value="'+esc(prefs.name)+'"></label><button id="city" class="result on">'+svg('location-dot')+esc(prefs.city?.name||'Choose location')+svg('chevron-down',12)+'</button>'+
 Object.entries(fields).map(([k,[label,opts]])=>select('set-'+k,label,opts,prefs[k])).join('')+
 ['weather','shortcuts','quote'].map((k,i)=>'<label class="row">'+['Weather','Shortcuts','Daily quote'][i]+'<input id="set-'+k+'" type="checkbox" '+(prefs[k]?'checked':'')+'></label>').join('')+
 '<div class="transferBox"><strong>Backup &amp; Restore</strong><small>Settings and shortcuts</small><div class="transferActions"><button id="export">'+svg('arrow-right',14)+'Export</button><button id="import">'+svg('arrow-right',14)+'Import</button></div><input hidden type="file" id="backupFile" accept=".json,application/json"><p id="backupStatus" role="status"></p></div>'+
 '<p>Drag shortcuts to reorder. Press / to search.</p><button class="gold" id="done">Save</button><p class="weatherCredit">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · Locations by GeoNames</p>');
 setupTransfer();
 $('#user').oninput=e=>{prefs.name=e.target.value.trim();save('prefs',prefs);tick()};
 $('#city').onclick=places;$('#done').onclick=closePanel;
 document.querySelectorAll('dialog [id^="set-"]').forEach(el=>el.onchange=()=>choose(el.id.slice(4),el.type==='checkbox'?el.checked:el.value));
}
$('#settings').onclick=settings;
async function request(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(11000),credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)throw Error('Weather service unavailable');
 return r.json();
}
function places(){
 panel('Weather Location','<form id="lookup"><input placeholder="City or town" aria-label="City or town" id="town" required minlength="2"><button class="gold" aria-label="Find city">'+svg('magnifying-glass')+'</button></form><div id="results"></div><p>Forecasts by <a href="https://open-meteo.com/">Open-Meteo</a> · Locations by GeoNames</p>');
 $('#town').focus();
 $('#lookup').onsubmit=async e=>{
  e.preventDefault();const results=$('#results'),q=$('#town').value.trim();
  results.textContent='Searching…';
  try{
   const data=await request('https://geocoding-api.open-meteo.com/v1/search?count=7&name='+encodeURIComponent(q));
   if($('#town')?.value.trim()!==q)return;
   results.textContent=data.results?.length?'':'No results. Try a nearby city.';
   for(const {name,admin1,country,latitude,longitude} of data.results||[]){
    const b=document.createElement('button');b.className='result';b.textContent=[...new Set([name,admin1,country].filter(Boolean))].join(', ');
    b.onclick=()=>{choose('city',{name,latitude,longitude});closePanel()};results.append(b);
   }
  }catch{results.textContent='City search is unavailable. Please try again.'}
 };
}
function condition(code,day){
 if(code===0)return [day?'Sunny':'Clear',day?'sun':'moon'];
 if(code<3)return ['Partly cloudy',day?'part':'night'];
 if(code===3)return ['Cloudy','cloud'];
 if(code===45||code===48)return ['Fog','fog'];
 if(code>=95)return ['Thunderstorm','storm'];
 if(code>=71&&code<=77||code===85||code===86)return ['Snow','snow',[75,86].includes(code)?3:2];
 if(code>=51&&code<=82)return [code<60?'Drizzle':'Rain','rain',[55,65,82].includes(code)?3:[51,61,80].includes(code)?1:2];
 return ['Unknown','unknown'];
}
function temp(t){return Math.round(prefs.unit==='°F'?t*1.8+32:t)+'°'}
function showWeather(data,note=''){
 const location='<button class="place" title="Change location">'+svg('fa-pin',15)+'<span>'+esc(prefs.city?.name||'Choose location')+'</span>'+svg('chevron-down',10)+'</button>';
 let html=location;
 if(data){
  const c=data.current,h=data.hourly,now=c.time.slice(0,13),idx=h.time.findIndex(t=>t.slice(0,13)===now);
  const current=condition(c.weather_code,c.is_day);
  html='<div>'+location+'<div class="conditions">'+sky(current,58)+'<span class="temp">'+temp(c.temperature_2m)+'<sup>'+prefs.unit[1]+'</sup></span><div class="data">'+current[0]+'<small>Feels like '+temp(c.apparent_temperature)+'</small></div></div>'+
   '<div class="metrics">'+svg('fa-high',12)+temp(data.daily.temperature_2m_max[0])+svg('fa-low',12)+temp(data.daily.temperature_2m_min[0])+svg('fa-drop',12)+c.relative_humidity_2m+'% '+svg('fa-wind',14)+(prefs.unit==='°F'?(c.wind_speed_10m*2.23694).toFixed(1)+' mph':c.wind_speed_10m+' m/s')+'</div></div><div id="hoursList">';
  for(let i=idx;i>=0&&i<idx+6&&i<h.time.length;i++){
   const hr=Number(h.time[i].slice(11,13));
   const stamp=prefs.clock==='24 h'?pad(hr)+':00':(hr%12||12)+(hr>=12?' PM':' AM');
   const [label,kind,strength]=i===idx?current:condition(h.weather_code[i],h.is_day[i]);
   html+='<div class="hour" title="'+label+' · '+h.precipitation_probability[i]+'% precipitation"><small>'+(i===idx?'Now':stamp)+'</small>'+sky([label,kind,strength],42)+(i===idx?temp(c.temperature_2m):temp(h.temperature_2m[i]))+'</div>';
  }
  html+='</div>';
 }
 $('#forecast').innerHTML=html+'<button id="reload" title="Refresh weather" aria-label="Refresh weather">'+svg('rotate-right',13)+'</button>';
 $('.place').onclick=places;$('#reload').onclick=()=>weather(true);$('#notice').textContent=note;
}
let seq=0,loading='';
async function weather(force=false){
 $('#weather').hidden=!prefs.weather;
 if(!prefs.weather){seq++;loading='';return}
 $('#weather').classList.toggle('setup',!prefs.city);
 if(!prefs.city){
  seq++;loading='';
  $('#forecast').innerHTML='<button class="place">'+svg('fa-pin',16)+'Choose a weather location'+svg('chevron-down',11)+'</button>';
  $('#notice').textContent='';
  $('.place').onclick=places;
  return;
 }
 const {latitude,longitude}=prefs.city,id=latitude+','+longitude;
 const cache=read('forecast',{}),old=cache.id===id?cache.data:null;
 if(old&&!force&&Date.now()-cache.saved<900000){showWeather(old);return}
 if(loading===id)return;
 loading=id;const token=++seq;
 showWeather(old,old?'Updating…':'Checking weather…');
 try{
  const args=new URLSearchParams({latitude,longitude,current:'temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m',hourly:'temperature_2m,weather_code,is_day,precipitation_probability',daily:'temperature_2m_max,temperature_2m_min',timezone:'auto',forecast_days:2,wind_speed_unit:'ms'});
  const data=await request('https://api.open-meteo.com/v1/forecast?'+args);
  if(token!==seq)return;
  if(!Number.isFinite(data.current?.temperature_2m))throw Error();
  showWeather(data);save('forecast',{id,data,saved:Date.now()});
 }catch{
  if(token===seq)showWeather(old,old?'Offline · Saved '+new Date(cache.saved).toLocaleString():'Weather unavailable. Select a city or retry.');
 }finally{if(token===seq)loading=''}
}
let painted;
function render(){
 tick();count();shortcuts();
 if(painted!==prefs.theme){landscape(prefs.theme);painted=prefs.theme}
 $('#engine').innerHTML=svg(engines[prefs.engine][0],23)+svg('chevron-down',10);
 $('#engine').title=prefs.engine+' · Change search engine';
 $('#quote').hidden=!prefs.quote;$('#links').hidden=!prefs.shortcuts;weather();
}
// Shrink only when the natural layout cannot fit the available height.
const dashboard=$('#dashboard');
function fit(){
 const scale=Math.min(1,innerHeight/Math.max(1,Math.ceil(parseFloat(getComputedStyle(dashboard).height))));
 dashboard.style.transform=scale===1?'none':'scale('+scale+')';
}
new ResizeObserver(fit).observe(dashboard);
let resizing;
window.onresize=()=>{fit();clearTimeout(resizing);resizing=setTimeout(()=>landscape(prefs.theme),120)};
window.addEventListener('storage',e=>{
 if(e.key==='tasks'){tasks=read('tasks',[]);count();if($('#newTask')&&!$('#taskText').value)todo()}
 if(e.key==='links'){links=read('links',[]);shortcuts()}
 if(e.key==='prefs'){prefs=read('prefs',defaults);render()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();weather()}});
setInterval(()=>{if(!document.hidden){tick();weather()}},30000);
render();
