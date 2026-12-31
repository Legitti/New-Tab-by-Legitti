'use strict';
if(localStorage.getItem('rss')===null){
 localStorage.setItem('rss',JSON.stringify([exampleFeed]));
 if(localStorage.getItem('rotateNews')===null)localStorage.setItem('rotateNews','true');
}
function subscriptions(){
 const saved=read('rss',[]);
 return Array.isArray(saved)?saved:saved?[saved]:[];
}
function feedName(address){
 return read('feedName:'+address,'')||new URL(address).hostname;
}
const feedIcons=new Map([
 ['rss',['RSS','RSS']],['newspaper',['News','Uutiset']],['pen',['Blog','Blogi']],
 ['globe',['World','Maailma']],['laptop',['Technology','Teknologia']],['briefcase',['Business','Talous']],
 ['gamepad',['Games','Pelit']],['film',['Movies','Elokuvat']],['music',['Music','Musiikki']],
 ['headphones',['Podcasts','Podcastit']],['cloud',['Weather','Sää']],['star',['Favorites','Suosikit']]
]);
const feedAges=new Map([
 [0,['All Time','Kaikki']],[1,['24 Hours','24 tuntia']],[3,['3 Days','3 päivää']],
 [7,['1 Week','1 viikko']],[14,['2 Weeks','2 viikkoa']],[30,['1 Month','1 kuukausi']],
 [90,['3 Months','3 kuukautta']]
]);
function withinAge(item,days){
 if(!days)return true;
 const stamp=item.updated??item.date;
 return Number.isFinite(stamp)&&stamp>=Date.now()-days*86400000;
}
const intervals=[5,10,15,30,60,180,360];
function newsPrefs(raw=read('newsPrefs',{}),addresses=subscriptions()){
 // Earlier backups shared timestamps and hidden URLs across subscriptions.
 const result={};
 for(const address of addresses){
  const entry=raw[address]??{times:raw.times,hidden:raw.hidden,visible:!raw.muted?.includes(address)};
  const {times=false,visible=true,minutes=10,hidden=[]}=entry;
  if(typeof times!=='boolean'||typeof visible!=='boolean'||!intervals.includes(minutes)||
     !Array.isArray(hidden)||hidden.some(x=>typeof x!=='string'||url(x)!==x))throw Error();
  const icon=feedIcons.has(entry.icon)?entry.icon:'rss';
  result[address]={times,visible,minutes,hidden,icon,days:feedAges.has(entry.days)?entry.days:0};
 }
 return result;
}
function newsSetting(address,key,value){
 const options=newsPrefs();
 if(!options[address])return;
 options[address][key]=value;save('newsPrefs',options);
 showNews(false);
}
function storyTime(date){
 if(!Number.isFinite(date))return '';
 const mins=Math.floor((Date.now()-date)/60000);
 if(mins<1)return t('just now','juuri nyt');
 const hours=Math.floor(mins/60),days=Math.floor(hours/24);
 if(days)return days+t(days===1?' day ago':' days ago',' pv sitten');
 if(hours)return hours+t(hours===1?' hour ago':' hours ago',' t sitten');
 return mins+t(mins===1?' min ago':' mins ago',' min sitten');
}
function relativeStamp(date,updated){
 const edited=Number.isFinite(updated);
 if(edited)date=updated;
 const prefix=edited?t('Updated ','Päivitetty '):'';

 return prefix+'<span data-published="'+date+'">'+storyTime(date)+'</span>';
}
function updateStamps(){
 for(const el of document.querySelectorAll('span[data-published]')){
  const label=storyTime(Number(el.dataset.published));
  if(el.textContent!==label)el.textContent=label;
 }
}
function newsSwitch(id,label,on){
 return '<label class="row">'+label+'<input type="checkbox" class="'+id+'" '+(on?'checked':'')+'></label>';
}
function readerTime(date,times,updated){
 return times?relativeStamp(date,updated):'';
}
function feedControls(active){
 const {times,visible,minutes,icon,days}=newsPrefs()[active];
 const duration=m=>m<60?m+' min':m/60+t(' h',' t');
 $('.sources').insertAdjacentHTML('afterend','<div id="feedOptions">'+
  '<div id="feedIcons" role="group" aria-label="'+t('Feed Icon','Syötteen kuvake')+'">'+
  [...feedIcons].map(([key,labels])=>rowButton(key,t(...labels)).replace('<button','<button data-icon="'+key+'" aria-pressed="'+(key===icon)+'"')).join('')+'</div>'+
  newsSwitch('showFeed',t('Show on Dashboard','Näytä etusivulla'),visible)+
  newsSwitch('newsTimes',t('Show Relative Times','Näytä suhteelliset ajat'),times)+
  '<label class="row">'+t('Article Age','Artikkelien ikä')+'<select id="feedAge">'+
  [...feedAges].map(([n,label])=>'<option value="'+n+'" '+(n===days?'selected':'')+'>'+t(...label)+'</option>').join('')+'</select></label>'+
  '<label class="row">'+t('Refresh Interval','Päivitysväli')+'<select id="feedInterval">'+
  intervals.map(m=>'<option value="'+m+'" '+(m===minutes?'selected':'')+'>'+duration(m)+'</option>').join('')+'</select></label></div>');
 $('#feedIcons').onclick=e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const key=button.dataset.icon;
  newsSetting(active,'icon',key);
  for(const b of $('#feedIcons').children)b.setAttribute('aria-pressed',String(b===button));
  $('.sources [aria-pressed=true] svg').outerHTML=svg(key,14);
 };
 $('.showFeed').onchange=e=>{
  newsSetting(active,'visible',e.target.checked);
  if(e.target.checked)showNews();
 };
 $('.newsTimes').onchange=e=>{
  newsSetting(active,'times',e.target.checked);
  updateStamps();
  for(const stamp of document.querySelectorAll('.post small'))stamp.innerHTML=readerTime(Number(stamp.dataset.date),e.target.checked,Number(stamp.dataset.updated));
 };
}
function dashboardFeeds(options=newsPrefs()){
 return Object.keys(options).filter(address=>options[address].visible);
}
function due(address,options=newsPrefs()){
 return Date.now()-(cachedFeed(address)?.saved||0)>=options[address].minutes*60000;
}
let tickerTimer,headlineIndex=0,tickerExpiry=Infinity;
const inProgress=new Map();
function cachedFeed(address){
 const old=read('headlines',null);
 return read('feed:'+address,old?.url===address?old:null);
}
// Iltalehti live stories retain their original pubDate in RSS. Only query
// article metadata on the already permitted origin, without tracking parameters.
async function iltalehtiDates(address,items,cache){
 const origin=new URL(address).origin;
 if(origin!=='https://www.iltalehti.fi')return;
 const candidates=[];
 for(const item of items){
  if(item.updated||!Number.isFinite(item.date))continue;
  const link=new URL(item.href);
  if(link.origin!==origin||!/^\/[\w-]+\/a\/[a-f0-9-]{36}$/i.test(link.pathname))continue;
  const previous=cache?.items.find(old=>old.href===item.href)?.updated;
  if(previous>item.date)item.updated=previous;
  if(!withinAge({date:item.date},1)||/IL seuraa|liveseuranta/i.test(item.title))
   candidates.push({item,url:origin+link.pathname});
 }
 await Promise.allSettled(candidates.slice(0,3).map(async({item,url})=>{
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(4500)});
  if(!response.ok||Number(response.headers.get('content-length'))>3000000)return;
  const html=await response.text();
  if(html.length>3000000)return;
  // Inspect only the metadata tag. Never load the page's subresources.
  const tag=html.match(/<meta\b[^>]*\bitemprop=["']dateModified["'][^>]*>/i)?.[0];
  const stamp=Date.parse(tag?.match(/\bcontent=["']([^"']+)["']/i)?.[1]);
  if(stamp>(item.updated??item.date)&&stamp<=Date.now()+60000)item.updated=stamp;
 }));
}
function getFeed(address,force=false){
 if(inProgress.has(address))return inProgress.get(address);
 const job=(async()=>{
  const cache=cachedFeed(address);
  if(!force&&cache&&!due(address))return cache.items;
  if(address!==exampleFeed&&!await originAccess(address,false))throw Error();
  const items=entries(await fetchXML(address),address);
  await iltalehtiDates(address,items,cache);
  if(subscriptions().includes(address)){
   try{save('feed:'+address,{saved:Date.now(),items})}
   catch{
    // Keep headlines working even when there is no room for article bodies.
    try{save('feed:'+address,{saved:Date.now(),items:items.map(({body,...item})=>item)})}catch{}
   }
  }
  return items;
 })().finally(()=>inProgress.delete(address));
 inProgress.set(address,job);return job;
}
function stories(){
 const options=newsPrefs();
 const groups=dashboardFeeds(options).map(address=>{
  const hidden=new Set(options[address].hidden);
  return (cachedFeed(address)?.items||[]).filter(item=>!hidden.has(item.href)&&withinAge(item,options[address].days))
   .map(item=>({...item,address,source:feedName(address),days:options[address].days,icon:options[address].icon,times:options[address].times}));
 });
 const all=new Map();
 for(let i=0;i<40;i++)for(const g of groups)if(g[i])all.set(g[i].href,g[i]);
 return [...all.values()];
}
function showNews(refresh=true){
 scheduleFeeds();
 tickerExpiry=Infinity;
 const box=$('#ticker');clearInterval(tickerTimer);
 if(document.hidden)return;
 box.hidden=true;
 const sources=dashboardFeeds();
 if(!read('rotateNews',false)||!sources.length)return;
 if(refresh){
  const options=newsPrefs(),pending=sources.filter(u=>due(u,options));
  if(pending.length)Promise.allSettled(pending.map(u=>getFeed(u))).then(()=>showNews(false));
 }
 const items=stories();
 if(!items.length)return;
 for(const item of items)if(item.days)tickerExpiry=Math.min(tickerExpiry,(item.updated??item.date)+item.days*86400000);
 box.hidden=false;
 box.innerHTML=rowButton('rss',t('RSS Feeds','RSS-syötteet'))+'<a target="_blank" rel="noopener noreferrer"></a>'+rowButton('rotate-right',t('Refresh Feed','Päivitä syöte'))+rowButton('chevron-left',t('Previous','Edellinen'))+rowButton('chevron-right',t('Next','Seuraava'));
 const [open,refreshFeed,prev,next]=box.querySelectorAll('button'),link=box.querySelector('a');
 function restart(){
  clearInterval(tickerTimer);
  if(items.length>1)tickerTimer=setInterval(()=>{
   if(!document.hidden&&!$('#modal').open)rotate(1);
  },10000);
 }
 function rotate(step){
  restart();
  headlineIndex=(headlineIndex+step+items.length)%items.length;
  const item=items[headlineIndex];
  open.innerHTML=svg(item.icon,16);
  link.href=item.href;
  link.innerHTML='<small>'+esc(item.source)+(item.times&&Number.isFinite(item.date)?' · '+relativeStamp(item.date,item.updated):'')+'</small><span>'+esc(item.title)+'</span>';
  if(!reduced.matches&&step)link.animate([{opacity:.1,translate:'0 4px'},{opacity:1,translate:'none'}],280);
 }
 const readButton=document.createElement('button');
 readButton.innerHTML=svg('newspaper',16);
 readButton.setAttribute('aria-label',t('Read Here','Lue tässä'));
 readButton.onclick=()=>articleReader(items[headlineIndex]);
 refreshFeed.before(readButton);
 open.onclick=()=>feeds(items[headlineIndex].address);
 refreshFeed.onclick=async()=>{
  const {address}=items[headlineIndex];
  refreshFeed.disabled=true;refreshFeed.classList.add('spin');
  try{
   await getFeed(address,true);
   headlineIndex=Math.max(0,stories().findIndex(item=>item.address===address));
   notify(t('Feed updated','Syöte päivitetty'));
  }catch{notify(t('Could not update feed','Syötteen päivitys epäonnistui'),true)}
  finally{showNews(false)}
 };
 prev.onclick=()=>rotate(-1);next.onclick=()=>rotate(1);
 let accumulated=0,lastWheel=-Infinity;
 box.onwheel=e=>{
  if(items.length<2||e.ctrlKey)return;
  const delta=Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(!delta)return;
  e.preventDefault();
  const now=performance.now();
  if(now-lastWheel<120&&Math.sign(delta)===Math.sign(accumulated))return;
  if(now-lastWheel>400||Math.sign(delta)!==Math.sign(accumulated))accumulated=0;
  accumulated+=delta*(e.deltaMode===1?20:e.deltaMode===2?100:1);
  if(Math.abs(accumulated)>=32){
   rotate(Math.sign(delta));lastWheel=now;accumulated=Math.sign(delta);
  }
 };
 prev.hidden=next.hidden=items.length<2;rotate(0);
 // Let the browser open the current article before changing its href.
 link.onclick=()=>setTimeout(()=>{if(link.isConnected)rotate(1)},0);
 link.onauxclick=e=>{if(e.button===1)link.onclick()};
}
function refreshDue(){
 if(document.hidden)return;
 updateStamps();
 const options=newsPrefs(),reader=$('#modal[open] #feed');
 if(reader?.expiry<Date.now())reader.refilter();
 if(tickerExpiry<Date.now())showNews(false);
 if(reader&&options[reader.dataset.address]&&due(reader.dataset.address,options))reader.refresh();
 if(read('rotateNews',false)&&dashboardFeeds(options).some(u=>due(u,options)))showNews();
}
let feedTimer;
function scheduleFeeds(){
 clearInterval(feedTimer);
 if(!document.hidden&&subscriptions().length)feedTimer=setInterval(refreshDue,30000);
}
document.addEventListener('visibilitychange',()=>{
 scheduleFeeds();
 if(document.hidden)clearInterval(tickerTimer);
 else{showNews(false);refreshDue()}
});
window.addEventListener('storage',e=>{
 if(['rss','rotateNews','newsPrefs'].includes(e.key))showNews();
 if(e.key?.startsWith('feed:')||e.key?.startsWith('feedName:'))showNews(false);
});
function feeds(active=''){
 const list=subscriptions();
 panel(t('RSS Feeds','RSS-syötteet'),'<div id="feed"><form id="connect"><input type="url" required id="feedUrl" aria-label="RSS / Atom" placeholder="https://…" value="'+(list.length?'':exampleFeed)+'"><button class="gold">'+svg('plus',14)+t('Add','Lisää')+'</button></form><div class="sources"></div><div class="row" id="feedBar"><button id="renameFeed">'+svg('pen',14)+t('Edit','Muokkaa')+'</button><button id="manageFeed">'+svg('trash',14)+t('Remove','Poista')+'</button><button id="refreshFeed">'+svg('rotate-right',14)+t('Refresh','Päivitä')+'</button></div><form id="renameForm" hidden><div id="feedAddress"><small>'+t('Feed URL','Syötteen osoite')+'</small><span></span><button type="button" id="copyFeed" aria-label="'+t('Copy URL','Kopioi osoite')+'">'+svg('copy',15)+'</button></div><input id="feedName"  maxlength="48" aria-label="'+t('Feed Name','Syötteen nimi')+'"><button type="button" id="cancelRename">'+svg('fa-close',16)+'</button><button class="gold">'+t('Save','Tallenna')+'</button></form><div id="news" class="collection"></div></div>');

 const box=$('#feed'),news=$('#news'),btn=$('#refreshFeed');
 $('#connect').onsubmit=async e=>{
  e.preventDefault();
  const address=url($('#feedUrl').value.trim().replace(/^http:\/\/blog\.legitti\.com\//i,'https://blog.legitti.com/'));
  if(!address)return notify(t('Check the feed address','Tarkista osoite'),true);
  try{
   if(address!==exampleFeed&&!await originAccess(address,true))throw Error();
   const current=subscriptions();
   if(!current.includes(address)){
    save('rss',[...current,address]);
    if(!current.length&&localStorage.getItem('rotateNews')===null)save('rotateNews',true);
   }
   if(box.isConnected)feeds(address);
   showNews();
  }catch{notify(t('Feed access denied','Syötteen käyttö estetty'),true)}
 };
 if(!list.length){
  $('#feedBar').hidden=true;
  news.textContent=t('Add an RSS or Atom URL and allow access to its site.','Lisää RSS- tai Atom-osoite ja salli pääsy sivustolle.');return;
 }
 if(!list.includes(active))active=list[0];
 const sourceOptions=newsPrefs();
 for(const address of list){
  const b=document.createElement('button'),u=new URL(address);
  b.textContent=read('feedName:'+address,'')||u.hostname+(list.filter(x=>new URL(x).hostname===u.hostname).length>1?u.pathname+u.search:'');
  b.insertAdjacentHTML('afterbegin',svg(sourceOptions[address].icon,14));
  b.dataset.tip=address;b.setAttribute('aria-pressed',address===active);b.onclick=()=>feeds(address);$('.sources').append(b);
 }
 bindSources(list,active);
 feedControls(active);
 box.dataset.address=active;box.refresh=()=>{if(!btn.disabled)load()};
 let loaded=[];
 $('#feedAge').onchange=e=>{
  newsSetting(active,'days',Number(e.target.value));
  draw(loaded);
 };
 $('#feedInterval').onchange=e=>{
  newsSetting(active,'minutes',Number(e.target.value));
  if(due(active))box.refresh();
 };
 const rename=$('#renameForm'),name=$('#feedName');
 $('#feedAddress span').textContent=active;
 $('#copyFeed').onclick=()=>copyText(active);
 name.placeholder=new URL(active).hostname;
 $('#cancelRename').setAttribute('aria-label',t('Cancel','Peruuta'));
 function editing(on){
  rename.hidden=!on;$('#feedBar').hidden=on;
  if(on){name.value=read('feedName:'+active,'');name.focus();name.select()}
 }
 $('#renameFeed').onclick=()=>editing(true);
 $('#cancelRename').onclick=()=>editing(false);
 rename.onsubmit=e=>{
  e.preventDefault();
  if(!subscriptions().includes(active))return feeds();
  const value=name.value.trim(),key='feedName:'+active;
  if(value)save(key,value);else localStorage.removeItem(key);
  feeds(active);showNews(false);notify(t('Feed name saved','Syötteen nimi tallennettu'));
 };
 $('#manageFeed').onclick=()=>{
  const rest=subscriptions().filter(x=>x!==active),origin=new URL(active).origin;
  save('rss',rest);save('newsPrefs',newsPrefs());localStorage.removeItem('feedName:'+active);localStorage.removeItem('feed:'+active);localStorage.removeItem('headlines');
  if(globalThis.chrome?.permissions&&!rest.some(x=>new URL(x).origin===origin)&&![new URL(fmiHost).origin,'https://api.open-meteo.com','https://geocoding-api.open-meteo.com'].includes(origin))
   chrome.permissions.remove({origins:[origin+'/*']}).catch(()=>{});
  feeds();showNews(false);
 };
 function draw(items){
  const options=newsPrefs()[active],hidden=new Set(options.hidden);
  loaded=items;
  const filtered=items.filter(item=>withinAge(item,options.days));
  box.expiry=options.days?Math.min(...filtered.map(item=>(item.updated??item.date)+options.days*86400000)):Infinity;
  box.refilter=()=>draw(loaded);
  news.innerHTML=filtered.map(({href,title,date,updated})=>{
   const stamp=Number.isFinite(date)?'<small data-date="'+date+'"'+(Number.isFinite(updated)?' data-updated="'+updated+'"':'')+'>'+readerTime(date,options.times,updated)+'</small>':'';
   const label=t('Show on Dashboard','Näytä etusivulla');
   return '<div class="story"><a class="post" target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+stamp+esc(title)+svg('up-right-from-square',12)+'</a>'+
    '<button class="readHere" aria-label="'+t('Read Here','Lue tässä')+'">'+svg('newspaper',16)+'</button><input type="checkbox" data-tip="'+label+'" aria-label="'+label+' · '+esc(title)+'" '+(hidden.has(href)?'':'checked')+'></div>';
  }).join('')||'<p>'+(options.days?t('No articles in this period.','Ei artikkeleita tältä ajalta.'):t('No entries yet.','Ei vielä julkaisuja.'))+'</p>';
  news.querySelectorAll('.readHere').forEach((b,i)=>b.onclick=()=>articleReader(filtered[i],active));
  news.onchange=e=>{
   const href=e.target.closest('.story').querySelector('a').href;
   const current=new Set(newsPrefs()[active].hidden);
   if(e.target.checked)current.delete(href);else current.add(href);
   newsSetting(active,'hidden',[...current]);
  };
 }
 async function load(force=false){
  btn.disabled=true;btn.classList.add('spin');
  try{
   const items=await getFeed(active,force);if(!box.isConnected||!subscriptions().includes(active))return;draw(items);showNews(false);
   if(force&&box.isConnected)notify(t('Feed updated','Syöte päivitetty'));
  }catch{
   const cache=cachedFeed(active);
   if(cache)draw(cache.items);
   if(box.isConnected){
    $('#feedUrl').value=active;
    news.insertAdjacentHTML('afterbegin','<p>'+t('Could not update. Check the URL or add again to grant access.','Päivitys epäonnistui. Tarkista osoite tai myönnä lupa lisäämällä syöte uudelleen.')+'</p>');
   }
  }finally{btn.classList.remove('spin');btn.disabled=false}
 }
 btn.onclick=()=>load(true);load();
}

function bindSources(list,active){
 const box=$('.sources');
 const move=(from,to)=>{
  if(from===to||to<0||to>=list.length)return;
  list.splice(to,0,list.splice(from,1)[0]);
  save('rss',list);headlineIndex=0;showNews(false);feeds(active);
  $('.sources').children[to].focus();
 };
 [...box.children].forEach((button,index)=>{
  button.draggable=true;
  button.ondragstart=e=>{
   e.dataTransfer.setData('application/x-feed-index',String(index));
   e.dataTransfer.effectAllowed='move';
  };
  button.ondragover=e=>{
   if(!e.dataTransfer.types.includes('application/x-feed-index'))return;
   e.preventDefault();button.classList.add('dropFeed');
  };
  button.ondragleave=()=>button.classList.remove('dropFeed');
  button.ondrop=e=>{
   e.preventDefault();button.classList.remove('dropFeed');
   const from=e.dataTransfer.getData('application/x-feed-index');
   if(from!==''&&list[+from])move(+from,index);
  };
  button.onkeydown=e=>{
   if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();move(index,index+(e.key==='ArrowRight'?1:-1));
   }
  };
 });
}

// Parse into an inert template. Only plain text ever enters the visible page.
function articleText(html,page=false){
 const template=document.createElement('template');
 template.innerHTML=html;
 const root=template.content;
 root.querySelectorAll('script,style,svg,noscript,nav,footer,aside,form,iframe,template,button').forEach(el=>el.remove());
 const body=page?(root.querySelector('[itemprop="articleBody"],article')||root.querySelector('main')||root):root;
 body.querySelectorAll('p,br,li,div,h1,h2,h3,h4,blockquote').forEach(el=>el.after('\n'));
 return body.textContent.split('\n').map(s=>s.trim()).filter(Boolean).join('\n\n').slice(0,100000);
}
function articleReader(item,source){
 panel(t('Reader','Lukutila'),'<article id="reader"><small></small><h3></h3><div class="articleText" tabindex="0"></div><div class="row"><button id="loadStory"></button><a target="_blank" rel="noopener noreferrer"></a></div></article>');
 const reader=$('#reader'),text=$('.articleText'),button=$('#loadStory'),link=reader.querySelector('a');
 reader.querySelector('small').textContent=new URL(item.href).hostname;
 reader.querySelector('h3').textContent=item.title;
 link.href=item.href;link.textContent=t('Open Original ↗','Avaa alkuperäinen ↗');
 if(source){
  const back=document.createElement('button');
  back.textContent=t('‹ Feeds','‹ Syötteet');back.onclick=()=>feeds(source);
  reader.prepend(back);
 }
 text.textContent=articleText(item.body||'')||t('No text in this feed. Load the article from its publisher.','Syötteessä ei ole tekstiä. Lataa artikkeli julkaisijalta.');
 button.textContent=t('Load Full Article','Lataa koko artikkeli');
 button.onclick=async()=>{
  button.disabled=true;
  try{
   if(!await originAccess(item.href,true))throw Error();
   const full=articleText(await fetchXML(item.href),true);
   if(!full||full.length<articleText(item.body||'').length)throw Error();
   text.textContent=full;button.hidden=true;text.scrollTop=0;
  }catch{if(reader.isConnected)notify(t('Article unavailable. Try Open Original.','Artikkelia ei saatu. Avaa alkuperäinen.'),true)}
  finally{button.disabled=false}
 };
}
