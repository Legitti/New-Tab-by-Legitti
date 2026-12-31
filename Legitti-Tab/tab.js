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
 return `<svg role="img" aria-label="${labelWeather(label)}" width="${n}" height="${n}" viewBox="0 0 100 100" fill="${fill}"><g transform="translate(11 11) scale(.78)">${shapes}</g></svg>`;
}
const $=s=>document.querySelector(s);
const svg=(name,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'"><use href="#'+(name.startsWith('fa-')?'':'i-')+name+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(i=>i.replaceWith(document.createRange().createContextualFragment(svg(i.dataset.i))));
const read=(key,fallback)=>JSON.parse(localStorage.getItem(key)??'null')??fallback;
function save(key,data){localStorage.setItem(key,JSON.stringify(data))}
const defaults={lang:'en',source:'auto',seconds:false,name:'',engine:'Brave',theme:'Gold',clock:'24 h',unit:'°C',weather:true,quote:true,shortcuts:true,city:null};
let prefs=read('prefs',defaults),tasks=read('tasks',[]),links=read('links',[
 ['YouTube','https://youtube.com','youtube'],['Gmail','https://mail.google.com','envelope'],['GitHub','https://github.com','github'],['Reddit','https://reddit.com','reddit'],['Spotify','https://open.spotify.com','spotify'],['Discord','https://discord.com/app','discord']
]);
// Restore the last layout before the first dashboard render.
if(read('clockOnly',false)===true){
 document.body.classList.add('clockOnly');
 $('#dashboard').style.setProperty('--clock-y',(prefs.clockY??.5)*100+'%');
}
const engines={'The Pirate Bay':['skull-crossbones','https://thepiratebay.org/search.php?q='],Brave:['brave','https://search.brave.com/search?q='],Google:['google','https://www.google.com/search?q='],DuckDuckGo:['magnifying-glass','https://duckduckgo.com/?q='],Bing:['microsoft','https://www.bing.com/search?q='],YouTube:['youtube','https://www.youtube.com/results?search_query=']};
function esc(x){return String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function url(s){
 if(!s||/\s/.test(s)||(!/^https?:\/\//i.test(s)&&!/^([\w-]+\.)+[\w-]+(:\d+)?([/?#]|$)|^localhost(:\d+)?([/?#]|$)/i.test(s)))return;
 try{const u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);if(!u.username&&!u.password)return u.href}catch{}
}
function choose(key,value){prefs[key]=value;save('prefs',prefs);render();if(['clock','lang'].includes(key))updateReminders()}
function orderedEngines(order=prefs.engineOrder){
 const names=Object.keys(engines);
 return [...new Set([...(Array.isArray(order)?order.filter(k=>names.includes(k)):[]),...names])];
}
function engineList(list){
 const settings=list.id==='engineList',hidden=new Set(prefs.hiddenEngines||[]);
 const current=orderedEngines().filter(k=>settings||!hidden.has(k));
 list.innerHTML=current.map(k=>{
  const visible=!hidden.has(k);
  const control=settings?'<input type="checkbox" aria-label="'+esc(t('Show ','Näytä ')+k)+'" '+(visible?'checked':'')+(visible&&current.length-hidden.size===1?' disabled':'')+'>':'';
  return '<div class="engineRow" data-key="'+esc(k)+'">'+
   '<button class="engineOption" aria-pressed="'+(k===prefs.engine)+'" '+(visible?'':'disabled')+'>'+svg(engines[k][0])+
   esc(k)+(k===prefs.engine?svg('check',13):'')+'</button>'+control+'</div>';
 }).join('');
 for(const button of list.querySelectorAll('.engineOption'))button.onclick=()=>{
  choose('engine',button.parentElement.dataset.key);
  if(!settings){menu(false);$('#query').focus()}
  else engineList(list);
 };
 if(settings)$('#activeEngine').textContent=prefs.engine;
 for(const toggle of list.querySelectorAll('input'))toggle.onchange=()=>{
  const key=toggle.parentElement.dataset.key;
  if(toggle.checked)hidden.delete(key);else hidden.add(key);
  const first=current.find(k=>!hidden.has(k));
  if(!first){toggle.checked=true;return}
  if(hidden.has(prefs.engine))prefs.engine=first;
  choose('hiddenEngines',[...hidden]);engineList(list);
  list.querySelectorAll('input')[current.indexOf(key)].focus({preventScroll:true});
 };
 sortable(list,(a,b)=>{
  const order=orderedEngines(),to=order.indexOf(b);
  order.splice(order.indexOf(a),1);order.splice(to,0,a);
  prefs.engineOrder=order;save('prefs',prefs);
  engineList(list);notify(t('Search order saved','Hakukoneiden järjestys tallennettu'));
 },'.engineOption');
}
function menu(open){
 $('#engines').hidden=!open;$('#engine').setAttribute('aria-expanded',open);
 if(open){
  const box=$('#engines'),r=$('#search').getBoundingClientRect();
  box.classList.toggle('above',innerHeight-r.bottom<innerHeight*.42&&r.top>innerHeight-r.bottom);
  engineList(box);
 }
}
$('#appearance').onclick=appearance;
$('#rss').onclick=()=>feeds();
$('#engine').onclick=()=>menu($('#engines').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#engine,#engines'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(e.key==='/'&&!$('#modal').open&&!e.target.closest('input,textarea')){e.preventDefault();$('#query').focus()}
});
$('#search').onsubmit=e=>{
 e.preventDefault();const q=$('#query').value.trim();
 if(q)location.assign(url(q)||engines[prefs.engine][1]+encodeURIComponent(q));
};
document.addEventListener('contextmenu',e=>e.preventDefault(),true);
let clockTimer,weatherTimer;
function scheduleClock(){
 clearTimeout(clockTimer);
 if(document.hidden)return;
 const period=prefs.seconds&&(prefs.showClock!==false||document.body.classList.contains('clockOnly'))?1000:60000;
 clockTimer=setTimeout(()=>{
  const now=new Date();
  if(period===60000||Number($('#minutes').textContent)!==now.getMinutes())tick();
  else $('#seconds').textContent=pad(now.getSeconds());
  scheduleClock();
 },period-Date.now()%period+5);
}
let quoteDay=-1,quoteIndex=-1;
function randomQuote(){
 const last=read('lastQuote',-1);
 let deck=read('quoteDeck',[]);
 if(!Array.isArray(deck)||!deck.length||deck.some(i=>!Number.isInteger(i)||i<0||i>=quotes.length)){
  deck=quotes.map((_,i)=>i);
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  if(deck.at(-1)===last)deck.push(deck.shift());
 }
 quoteIndex=deck.pop();
 try{save('lastQuote',quoteIndex);save('quoteDeck',deck)}catch{}
}
function displayQuote(){
 $('#quote span').textContent='“'+quotes[quoteIndex]+'”';
}
$('#quote').onclick=()=>{
 randomQuote();
 displayQuote();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  $('#quote span').animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}],190);
};
const pad=n=>String(n).padStart(2,'0');
function tick(){
 const now=new Date(),h=now.getHours(),ampm=prefs.clock==='12 h';
 $('#hours').textContent=pad(ampm?h%12||12:h);
 $('#minutes').textContent=pad(now.getMinutes());
 $('#seconds').hidden=$('#sep').hidden=!prefs.seconds;
 $('#seconds').textContent=pad(now.getSeconds());
 $('#clock').classList.toggle('detailed',!!prefs.seconds);
 $('#period').textContent=ampm?h>=12?'PM':'AM':'';
 $('#date').textContent=now.toLocaleDateString(t('en-US','fi-FI'),{weekday:'long',month:'long',day:'numeric'}).replace(/^./u,c=>c.toLocaleUpperCase('fi-FI'));
 $('#greet').textContent=(h<12?t('Good morning','Hyvää huomenta'):h<18?t('Good afternoon','Hyvää iltapäivää'):t('Good evening','Hyvää iltaa'))+(prefs.name?', ':'');
 $('#who').textContent=prefs.name;$('#bang').textContent=prefs.name?'.':'';
 const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
 if(day!==quoteDay){quoteDay=day;randomQuote();displayQuote()}

}
function panel(title,html){
 $('#modal h2').textContent=title;$('#content').innerHTML=html;
 if(!$('#modal').open)$('#modal').showModal();
 $('#modal').scrollTop=0;
 if(!reduced.matches)$('#content').animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],160);
}
const closePanel=()=>$('#modal').close();
$('#modal').addEventListener('close',()=>{
 if($('#modal').open)return;
 document.body.append($('#toast'));
 $('#content').querySelectorAll('canvas').forEach(releaseCanvas);
 $('#content').replaceChildren();$('#modal h2').replaceChildren();
});
$('#close').onclick=closePanel;
$('#modal').onclick=e=>{if(e.target===$('#modal')&&!$('#noteForm')){
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
}};
const iconNames={threads:'Threads',steam:'Steam','skull-crossbones':'The Pirate Bay',envelope:'Gmail',tiktok:'TikTok',soundcloud:'SoundCloud',paypal:'PayPal',github:'GitHub',youtube:'YouTube','google-drive':'Google Drive','x-twitter':'X (Twitter)',linkedin:'LinkedIn',whatsapp:'WhatsApp'};
// Keep the original hit areas stable while the tiles slide into their preview slots.
const strip=$('#links');
let drag=null,suppressClick=false;
function moveShortcut(from,to){
 const order=links.slice();
 order.splice(to,0,order.splice(from,1)[0]);
 save('links',order);links=order;shortcuts();notify(t('Shortcut order saved','Järjestys tallennettu'));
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
function editShortcut(e){
 const anchor=e.target.closest('.shortcut a');
 if(!anchor||drag?.ghost)return;
 e.preventDefault();
 edit([...strip.children].indexOf(anchor.parentElement));
}
strip.addEventListener('contextmenu',editShortcut);
strip.addEventListener('keydown',e=>{if(e.key==='F2')editShortcut(e)});
function shortcuts(){
 finishDrag();
 strip.innerHTML=links.map(([name,href,icon])=>'<div class="shortcut"><a draggable="false" aria-keyshortcuts="F2 Alt+ArrowLeft Alt+ArrowRight" href="'+esc(href)+'" data-tip="'+esc(name)+'" data-hint="'+t('Right-click to edit','Muokkaa hiiren oikealla painikkeella')+'"><span>'+svg(icon==='auto'?autoIcon(href):icon,24)+'</span><label>'+esc(name)+'</label></a></div>').join('')+
 '<div class="shortcut"><button id="add" data-tip="'+t('Add or Manage Shortcuts','Lisää tai hallitse pikakuvakkeita')+'"><span>'+svg('plus',20)+'</span>'+t('Add','Lisää')+'</button></div>';
 $('#add').onclick=()=>edit(links.length);
}
const transferKey='legitti-new-tab';
function selectionForm(data,restoring){
 const fields=[];
 if(data.settings)fields.push(['settings',t('Settings','Asetukset'),[data.settings.name,data.settings.city?.name,data.settings.engine].filter(Boolean).join(' · ')]);
 if(data.links)fields.push(['links',t('Shortcuts (','Pikakuvakkeet (')+data.links.length+')',data.links.length?data.links.slice(0,4).map(l=>l[0]).join(', ')+(data.links.length>4?'…':''):t('Empty list','Tyhjä luettelo')]);
 for(const [key,title] of [['notes',t('Notes','Muistiinpanot')],['tasks',t('Legacy Checklists','Vanhat muistilistat')]]){
  if(data[key])fields.push([key,title+' ('+data[key].length+')',t('Includes order and pins','Sisältää järjestyksen ja kiinnitykset')]);
 }
 if(data.feeds)fields.push(['feeds','RSS ('+data.feeds.list.length+')',data.feeds.list.map(f=>new URL(f.address).hostname).join(', ')]);
 const action=restoring?t('Import','Tuo'):t('Export','Vie');
 panel(action+t(' Backup',' varmuuskopio'),'<p>'+(restoring?t('Selected items will replace your current data. Only import files you trust.','Valitut tiedot korvataan. Tuo vain luotettavia tiedostoja.'):t('Choose what to save in a local JSON file. Settings include your name and weather locations.','Valitse JSON-tiedostoon tallennettavat tiedot. Asetukset sisältävät nimen ja sijainnit.'))+'</p>'+
 (restoring?'':'<label class="row"><b>'+t('Select All','Valitse kaikki')+'</b><input type="checkbox" id="allExport"></label>')+
 fields.map(([id,label,detail])=>'<label class="row backupChoice"><span>'+label+'<small>'+esc(detail)+'</small></span><input type="checkbox" '+(restoring||!['notes','tasks','feeds'].includes(id)?'checked':'')+' value="'+id+'"></label>').join('')+
 '<p>'+t('Backups are unencrypted. Feed URLs can contain private keys.','Varmuuskopio on salaamaton. Syöteosoitteet voivat sisältää avaimia.')+'</p><p id="transferStatus" role="status"></p><div class="row"><button id="cancelTransfer">'+t("Back","Takaisin")+'</button><button class="gold" id="transfer">'+action+'</button></div>');
 $('#cancelTransfer').onclick=settings;
 if(!restoring){
  const all=$('#allExport'),boxes=[...document.querySelectorAll('.backupChoice input')];
  all.onchange=()=>boxes.forEach(b=>b.checked=all.checked);
  for(const b of boxes)b.onchange=()=>all.checked=boxes.every(b=>b.checked);
 }
 const status=$('#transferStatus');
 $('#transfer').onclick=()=>{
  const keys=Array.from(document.querySelectorAll('.backupChoice input:checked'),el=>el.value);
  if(!keys.length){status.textContent=t('Select at least one item.','Valitse ainakin yksi kohde.');return}
  if(!restoring){
   const file={app:transferKey,version:1};
   for(const k of keys)file[k]=data[k];
   const a=document.createElement('a');
   a.download='Legitti-Tab-'+new Date().toISOString().slice(0,10)+'.json';
   a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   notify(t('Backup download started','Varmuuskopion lataus alkoi'));
   return;
  }
  const changed=[];
  try{
   function write(key,value){
    const old=localStorage.getItem(key);
    if(value===null)localStorage.removeItem(key);else save(key,value);
    changed.push([key,old]);
   }
   for(const k of keys){
    if(k==='tasks'){write('notes',[...taskNotes(data.tasks),...read('notes',[])]);continue}
    if(k!=='feeds'){write(k==='settings'?'prefs':k,data[k]);continue}
    const {list,rotate}=data.feeds;
    const addresses=list.map(f=>f.address);
    for(const old of subscriptions())if(!addresses.includes(old)){
     write('feedName:'+old,null);write('feed:'+old,null);
    }
    for(const f of list)write('feedName:'+f.address,f.name||null);
    write('newsPrefs',data.feeds.options);write('rss',addresses);write('rotateNews',rotate);
   }
  }catch{
   for(const [key,old] of changed.reverse())old===null?localStorage.removeItem(key):localStorage.setItem(key,old);
   status.textContent=t('Not enough browser storage. Nothing was imported.','Tallennustila ei riitä. Tietoja ei tuotu.');return;
  }
  if(keys.includes('links'))links=data.links;
  if(keys.includes('settings'))prefs=data.settings;
  if(keys.includes('notes'))drawPins();
  render();updateReminders();settings();
  notify(t('Backup imported','Varmuuskopio tuotu'));
 };
}
function validateBackup(data){
 if(data?.app!==transferKey||data.version!==1||(!data.links&&!data.settings&&!data.tasks&&!data.notes&&!data.feeds))throw Error();
 const clean={};
 if('feeds' in data){
  const {rotate,list}=data.feeds;
  if(typeof rotate!=='boolean'||!Array.isArray(list))throw Error();
  const seen=new Set();
  clean.feeds={rotate,list:list.map(({name,address})=>{
   if(typeof name!=='string'||name.length>48||typeof address!=='string'||!/^https?:\/\//i.test(address)||url(address)!==address||seen.has(address))throw Error();
   seen.add(address);return {name,address};
  })};
  clean.feeds.options=newsPrefs(data.feeds.options??{},clean.feeds.list.map(f=>f.address));
 }
 if('settings' in data){
  const {name,city,weather,shortcuts,quote,unit,engine,theme:originalTheme,hiddenEngines=[],clock,motion=true,seconds=false,lang='en',source='auto'}=data.settings;
  const theme=migrateTheme(originalTheme);
  if(!Array.isArray(hiddenEngines)||hiddenEngines.includes(engine)||hiddenEngines.some(k=>typeof k!=='string'||!Object.hasOwn(engines,k)))throw Error();
  const {latitude,longitude,name:cityName}=city||{};
  if(typeof name!=='string'||name.length>28||(city!==null&&(typeof cityName!=='string'||!cityName.trim()||cityName.length>256||
     !Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180))||
      !['en','fi'].includes(lang)||!Object.hasOwn(sources,source)||![weather,shortcuts,quote,motion,seconds].every(flag=>typeof flag==='boolean')||
     !Object.keys(engines).includes(engine)||!Object.hasOwn(options.theme,theme)||
     !['24 h','12 h'].includes(clock)||!['°C','°F'].includes(unit))throw Error();
  if(data.settings.cities!==undefined&&!Array.isArray(data.settings.cities))throw Error();
  const weatherInfo=data.settings.weatherInfo??true;
  if(typeof weatherInfo!=='boolean')throw Error();
  const visibility={};
  for(const key of ['showClock','showSearch','showPins']){
   visibility[key]=data.settings[key]??true;
   if(typeof visibility[key]!=='boolean')throw Error();
  }
  const highQuality=data.settings.highQuality??false;
  if(typeof highQuality!=='boolean')throw Error();
  const scale=data.settings.scale??100;
  if(!Number.isInteger(scale)||scale<80||scale>150)throw Error();
  clean.settings={clockY:Number.isFinite(data.settings.clockY)?limitPosition(data.settings.clockY):.5,highQuality,scale,...visibility,inlineNotes:data.settings.inlineNotes===true,weatherInfo,cities:savedCities(data.settings),sections:sectionOrder(data.settings.sections??[]),hiddenEngines:[...new Set(hiddenEngines)],engineOrder:orderedEngines(data.settings.engineOrder??[]),name,motion,seconds,lang,source,city:city===null?null:{name:cityName,latitude,longitude},weather,shortcuts,quote,unit,engine,theme,clock};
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
 for(const key of ['tasks','notes']){
  if(!(key in data))continue;
  if(!Array.isArray(data[key]))throw Error();
  clean[key]=data[key].map(item=>{
   if(typeof item?.text!=='string'||!item.text.trim()||typeof (item.pin??false)!=='boolean')throw Error();
   const copy={id:crypto.randomUUID(),text:item.text,pin:!!item.pin};
   if(key==='tasks'){
    if(typeof (item.done??false)!=='boolean')throw Error();
    copy.done=!!item.done;
   }else{
    if(typeof (item.title??'')!=='string')throw Error();
    copy.title=item.title||'';copy.collapsed=item.collapsed===true;
    if(item.position){
     const {x,y}=item.position;
     if(![x,y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw Error();
     copy.position={x,y};
     const {width,height}=item.position;
     if(width!=null||height!=null){
      if(![width,height].every(v=>Number.isFinite(v)&&v>0&&v<=32768))throw Error();
      Object.assign(copy.position,{width,height});
     }
    }
   }
   return copy;
  });
 }
 return clean;
}
function setupTransfer(){
 const file=$('#backupFile'),status=$('#backupStatus');
 $('#export').onclick=()=>selectionForm({settings:prefs,links,notes:read('notes',[]),feeds:{options:newsPrefs(),rotate:read('rotateNews',false),list:subscriptions().map(address=>({address,name:read('feedName:'+address,'')}))}},false);
 $('#import').onclick=()=>{file.value='';file.click()};
 file.onchange=async()=>{
  const chosen=file.files[0];if(!chosen)return;
  try{
   if(chosen.size>33554432)throw Error();
   const data=validateBackup(JSON.parse(await chosen.text()));
   if(file.isConnected&&$('#modal').open)selectionForm(data,true);
  }catch{
   status.textContent=t('Choose a valid Legitti Tab JSON backup under 32 MB. Nothing changed.','Valitse alle 32 Mt:n JSON-varmuuskopio. Tietoja ei muutettu.');
   notify(status.textContent,true);
  }
 };
}
$('#settings').onclick=settings;
async function request(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(11000),credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)throw Error('Weather service unavailable');
 return r.json();
}
function cityKey(c){return c.latitude+','+c.longitude}
function savedCities(settings=prefs){
 const cities=new Map();
 for(const c of [...(settings.cities||[]),settings.city]){
  if(!c)continue;
  if(typeof c.name!=='string'||!c.name.trim()||c.name.length>256||!Number.isFinite(c.latitude)||Math.abs(c.latitude)>90||!Number.isFinite(c.longitude)||Math.abs(c.longitude)>180)throw Error();
  cities.set(cityKey(c),{name:c.name,latitude:c.latitude,longitude:c.longitude});
 }
 return [...cities.values()];
}
function selectCity(city){
 prefs.city=city;prefs.cities=savedCities();
 choose('city',city);closePanel();notify(t('Location saved','Sijainti tallennettu'));
}
function places(){
 panel(t('Weather Locations','Sääpaikkakunnat'),'<form id="lookup"><input placeholder="'+t("City or Town","Paikkakunta")+'" aria-label="'+t("City Or Town","Paikkakunta")+'" id="town" required minlength="2"><button class="gold" aria-label="'+t("Find City","Hae")+'">'+svg('magnifying-glass')+'</button></form><div id="results"></div><div id="cities"></div><p><a href="https://open-meteo.com/">Open-Meteo</a> · GeoNames</p>');
 const cities=savedCities();
 if(cities.length)$('#cities').innerHTML='<h3>'+t('Saved Locations','Tallennetut sijainnit')+'</h3>';
 for(const city of cities){
  const row=document.createElement('div'),active=prefs.city&&cityKey(city)===cityKey(prefs.city);
  row.innerHTML='<button class="result" aria-pressed="'+!!active+'">'+svg(active?'check':'location-dot',15)+'<span>'+esc(city.name)+'<small>'+city.latitude.toFixed(4)+', '+city.longitude.toFixed(4)+'</small></span></button>'+rowButton('trash',esc(t('Remove ','Poista ')+city.name));
  row.firstChild.onclick=()=>selectCity(city);
  row.lastChild.onclick=()=>{
   prefs.cities=cities.filter(c=>cityKey(c)!==cityKey(city));
   choose('city',active?prefs.cities[0]||null:prefs.city);places();
  };
  $('#cities').append(row);
 }
 $('#town').focus();
 $('#lookup').onsubmit=async e=>{
  e.preventDefault();const results=$('#results'),q=$('#town').value.trim();
  results.textContent=t('Searching…','Haetaan…');
  try{
   const data=await request('https://geocoding-api.open-meteo.com/v1/search?count=7&language='+t('en','fi')+'&name='+encodeURIComponent(q));
   if($('#town')?.value.trim()!==q)return;
   results.textContent=data.results?.length?'':t('No results. Try a nearby city.','Ei tuloksia. Kokeile lähikaupunkia.');
   for(const {name,admin1,admin2,admin3,admin4,country,latitude,longitude} of data.results||[]){
    const b=document.createElement('button');b.className='result';
    const local=admin4||admin3||admin2;
    const label=[...new Set([name,local].filter(Boolean))].join(' · ');
    const region=[...new Set([admin2,admin1,country].filter(x=>x&&x!==local&&x!==name))].join(', ');
    b.innerHTML='<b>'+esc(label)+'</b><small>'+esc(region)+' · '+latitude.toFixed(4)+', '+longitude.toFixed(4)+'</small>';
    b.onclick=()=>selectCity({name,latitude,longitude});results.append(b);
   }
  }catch{results.textContent=t('City search is unavailable. Please try again.','Haku epäonnistui. Yritä uudelleen.')}
 };
}
function condition(code,day){
 if(code===0)return [day?'Sunny':'Clear',day?'sun':'moon'];
 if(code<3)return ['Partly cloudy',day?'part':'night'];
 if(code===3)return ['Cloudy','cloud'];
 if(code===45||code===48)return ['Fog','fog'];
 if(code===68||code===69)return ['Sleet','snow',code===68?1:2];
 if(code>=95)return ['Thunderstorm','storm'];
 if(code>=71&&code<=77||code===85||code===86)return ['Snow','snow',[75,86].includes(code)?3:2];
 if(code>=51&&code<=82)return [code<60?'Drizzle':'Rain','rain',[55,65,82].includes(code)?3:[51,61,80].includes(code)?1:2];
 return ['Unknown','unknown'];
}
function temp(t){if(!Number.isFinite(t))return '—';return Math.round(prefs.unit==='°F'?t*1.8+32:t)+'°'}
function migrateTheme(theme){
 return theme==='Graphite'?'Aurora':theme==='BlackFX'?'Black':theme;
}
function uiScale(){return (prefs.scale??100)/100}
function applyScale(){
 document.documentElement.style.setProperty('--ui',uiScale());
 fit();
}
let deferredRender=false;
function render(){
 if(document.hidden){deferredRender=true;return}
 deferredRender=false;
 applyScale();
 if(prefs.theme!==migrateTheme(prefs.theme)){prefs.theme=migrateTheme(prefs.theme);save('prefs',prefs)}
 if(!$('#engines').hidden)engineList($('#engines'));
 layout();localize();tick();scheduleClock();shortcuts();drawPins();showNews();

 $('#engine').innerHTML=svg(engines[prefs.engine][0],23)+svg('chevron-down',10);
 $('#engine').dataset.tip=prefs.engine+t(' · Change Search Engine',' · Vaihda hakukone');
 $('#quote').hidden=!prefs.quote;$('#links').hidden=!prefs.shortcuts;lastChart=null;weather();
}
// Shrink only when the natural layout cannot fit the available height.
const dashboard=$('#dashboard');
function fit(){
 const main=$('main'),dock=$('body>header').getBoundingClientRect();
 const contentBottom=main.offsetTop+main.offsetHeight-parseFloat(getComputedStyle(main).paddingBottom);
 const aboveDock=Math.max(1,dock.top-10)/(uiScale()*Math.max(1,contentBottom));
 const scale=Math.min(1,aboveDock,innerHeight/(uiScale()*Math.max(1,dashboard.offsetHeight)));
 dashboard.style.transform=scale===1?'none':'scale('+scale+')';
}
new ResizeObserver(fit).observe(dashboard);
let resizing;
window.onresize=()=>{fit();clearTimeout(resizing);resizing=setTimeout(()=>wallpaper(activeSky),120)};
window.addEventListener('storage',e=>{
 if(e.key==='links'){links=read('links',[]);shortcuts()}
 if(e.key==='prefs'){prefs=read('prefs',defaults);render()}
});
function scheduleWeather(){
 clearTimeout(weatherTimer);
 if(!document.hidden)weatherTimer=setTimeout(()=>{
  if(prefs.weather&&prefs.city)weather();
  else if(prefs.theme!=='Black')wallpaper(null);
  scheduleWeather();
 },30000);
}
document.addEventListener('visibilitychange',()=>{
 scheduleClock();scheduleWeather();
 if(!document.hidden){if(deferredRender)render();else{tick();weather()}}
});
scheduleWeather();

// Chromium can select text inside form controls even with user-select disabled.
document.addEventListener('selectionchange',()=>{
 const field=document.activeElement;
 if(!field?.matches('input,textarea')||field.closest('#noteForm,.editingPin'))return;
 if(field.selectionStart!==field.selectionEnd){
  const caret=field.selectionDirection==='backward'?field.selectionStart:field.selectionEnd;
  field.setSelectionRange(caret,caret);
 }
});

// Modal dialogs enter the top layer and can start their own selection.
$('#modal').addEventListener('selectstart',e=>{
 const target=e.target.nodeType===Node.TEXT_NODE?e.target.parentElement:e.target;
 if(!target.closest('#feedAddress span,.articleText,.noteBody,.noteActions b,#noteForm input,#noteForm textarea'))e.preventDefault();
});
