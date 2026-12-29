'use strict';
function subscriptions(){
 const saved=read('rss',[]);
 return Array.isArray(saved)?saved:saved?[saved]:[];
}
function feedName(address){
 return read('feedName:'+address,'')||new URL(address).hostname;
}
function newsOptions(){
 return '<label class="row">'+t('Rotating headlines','Vaihtuvat otsikot')+'<input type="checkbox" class="rotateNews" '+(read('rotateNews',false)?'checked':'')+'></label>';
}
function bindNews(){
 const check=$('.rotateNews');
 check.onchange=()=>{
  save('rotateNews',check.checked);showNews();
  if(check.checked&&!subscriptions().length)feeds();
 };
}
let tickerTimer,headlineIndex=0;
const inProgress=new Map();
function cachedFeed(address){
 const old=read('headlines',null);
 return read('feed:'+address,old?.url===address?old:null);
}
function getFeed(address,force=false){
 if(inProgress.has(address))return inProgress.get(address);
 const job=(async()=>{
  const cache=cachedFeed(address);
  if(!force&&cache&&Date.now()-cache.saved<600000)return cache.items;
  if(!await originAccess(address,false))throw Error();
  const items=entries(await fetchXML(address),address);
  if(subscriptions().includes(address)){
   try{save('feed:'+address,{saved:Date.now(),items})}catch{}
  }
  return items;
 })().finally(()=>inProgress.delete(address));
 inProgress.set(address,job);return job;
}
function stories(){
 const groups=subscriptions().map(address=>(cachedFeed(address)?.items||[]).map(item=>({...item,source:feedName(address)})));
 const all=new Map();
 for(let i=0;i<40;i++)for(const g of groups)if(g[i])all.set(g[i].href,g[i]);
 return [...all.values()];
}
function showNews(refresh=true){
 const box=$('#ticker');clearInterval(tickerTimer);
 box.hidden=true;
 if(!read('rotateNews',false)||!subscriptions().length)return;
 if(refresh)Promise.allSettled(subscriptions().map(u=>getFeed(u))).then(()=>showNews(false));
 const items=stories();
 if(!items.length)return;
 box.hidden=false;
 box.innerHTML=rowButton('rss',t('RSS feeds','RSS-syötteet'))+'<a target="_blank" rel="noopener noreferrer"></a>'+rowButton('chevron-left',t('Previous','Edellinen'))+rowButton('chevron-right',t('Next','Seuraava'));
 const [open,prev,next]=box.querySelectorAll('button'),link=box.querySelector('a');
 function rotate(step){
  headlineIndex=(headlineIndex+step+items.length)%items.length;
  const item=items[headlineIndex];
  link.href=item.href;link.title=item.title;
  link.innerHTML='<small>'+esc(item.source)+'</small><span>'+esc(item.title)+'</span>';
  if(!reduced.matches&&step)link.animate([{opacity:.1,translate:'0 4px'},{opacity:1,translate:'none'}],280);
 }
 open.onclick=()=>feeds();prev.onclick=()=>rotate(-1);next.onclick=()=>rotate(1);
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
 if(items.length>1)tickerTimer=setInterval(()=>{
  if(!document.hidden&&!box.matches(':hover,:focus-within')&&!$('#modal').open)rotate(1);
 },10000);
}
setInterval(()=>{if(!document.hidden&&read('rotateNews',false))showNews()},600000);
window.addEventListener('storage',e=>{
 if(['rss','rotateNews'].includes(e.key))showNews();
 if(e.key?.startsWith('feed:')||e.key?.startsWith('feedName:'))showNews(false);
});
function feeds(active=''){
 const list=subscriptions();
 panel(t('RSS Feeds','RSS-syötteet'),'<div id="feed">'+newsOptions()+'<form id="connect"><input type="url" required id="feedUrl" aria-label="RSS / Atom" placeholder="https://…" value="'+(list.length?'':exampleFeed)+'"><button class="gold">'+svg('plus',14)+t('Add','Lisää')+'</button></form><div class="sources"></div><div class="row" id="feedBar"><button id="renameFeed">'+svg('pen',14)+t('Rename','Nimeä uudelleen')+'</button><button id="manageFeed">'+svg('trash',14)+t('Remove','Poista')+'</button><button id="refreshFeed" title="'+t('Refresh','Päivitä')+'">'+svg('rotate-right')+'</button></div><form id="renameForm" hidden><input id="feedName" maxlength="48" aria-label="'+t('Feed name','Syötteen nimi')+'"><button type="button" id="cancelRename">'+svg('fa-close',16)+'</button><button class="gold">'+t('Save','Tallenna')+'</button></form><div id="news" class="collection"></div></div>');
 bindNews();
 const box=$('#feed'),news=$('#news'),btn=$('#refreshFeed');
 $('#connect').onsubmit=async e=>{
  e.preventDefault();
  const address=url($('#feedUrl').value.trim().replace(/^http:\/\/blog\.legitti\.com\//i,'https://blog.legitti.com/'));
  if(!address)return notify(t('Check the feed address','Tarkista osoite'),true);
  try{
   if(!await originAccess(address,true))throw Error();
   const current=subscriptions();
   if(!current.includes(address))save('rss',[...current,address]);
   if(box.isConnected)feeds(address);
   showNews();
  }catch{notify(t('Feed access denied','Syötteen käyttö estetty'),true)}
 };
 if(!list.length){
  $('#feedBar').hidden=true;
  news.textContent=t('Add an RSS or Atom URL and allow access to its site.','Lisää RSS- tai Atom-osoite ja salli pääsy sivustolle.');return;
 }
 if(!list.includes(active))active=list[0];
 for(const address of list){
  const b=document.createElement('button'),u=new URL(address);
  b.textContent=read('feedName:'+address,'')||u.hostname+(list.filter(x=>new URL(x).hostname===u.hostname).length>1?u.pathname+u.search:'');
  b.title=address;b.setAttribute('aria-pressed',address===active);b.onclick=()=>feeds(address);$('.sources').append(b);
 }
 const rename=$('#renameForm'),name=$('#feedName');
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
  save('rss',rest);localStorage.removeItem('feedName:'+active);localStorage.removeItem('feed:'+active);localStorage.removeItem('headlines');
  if(globalThis.chrome?.permissions&&!rest.some(x=>new URL(x).origin===origin)&&![new URL(fmiHost).origin,'https://api.open-meteo.com','https://geocoding-api.open-meteo.com'].includes(origin))
   chrome.permissions.remove({origins:[origin+'/*']}).catch(()=>{});
  feeds();showNews(false);
 };
 function draw(items){
  news.innerHTML=items.map(({href,title,date})=>'<a class="post" target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+(date?'<small>'+new Date(date).toLocaleDateString('fi-FI')+'</small>':'')+esc(title)+svg('up-right-from-square',12)+'</a>').join('')||'<p>'+t('No entries yet.','Ei vielä julkaisuja.')+'</p>';
 }
 async function load(force=false){
  btn.disabled=true;btn.classList.add('spin');
  try{
   const items=await getFeed(active,force);draw(items);showNews(false);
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
