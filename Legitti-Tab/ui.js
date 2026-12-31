'use strict';
const t=(en,fi)=>prefs.lang==='fi'?fi:en;
const sources={auto:'Open-Meteo',foreca:'Foreca',fmi:'FMI',ecmwf:'ECMWF IFS',dwd:'DWD ICON',noaa:'NOAA GFS'};
const models={ecmwf:'ecmwf_ifs025',dwd:'icon_seamless',noaa:'gfs_seamless'};
const brands={
 'threads.net':'threads','threads.com':'threads','thepiratebay.se':'skull-crossbones','thepiratebay.com':'skull-crossbones','steamcommunity.com':'steam','steampowered.com':'steam','youtube.com':'youtube','youtu.be':'youtube','mail.google.com':'envelope','gmail.com':'envelope','drive.google.com':'google-drive','google.com':'google','github.com':'github','reddit.com':'reddit','spotify.com':'spotify','discord.com':'discord','discord.gg':'discord','x.com':'x-twitter','twitter.com':'x-twitter','brave.com':'brave','instagram.com':'instagram','facebook.com':'facebook','fb.com':'facebook','linkedin.com':'linkedin','twitch.tv':'twitch','whatsapp.com':'whatsapp','microsoft.com':'microsoft','pinterest.com':'pinterest','tiktok.com':'tiktok','soundcloud.com':'soundcloud','apple.com':'apple','amazon.com':'amazon','stackoverflow.com':'stack-overflow','dropbox.com':'dropbox','paypal.com':'paypal','mastodon.social':'mastodon','bsky.app':'bluesky','telegram.org':'telegram','t.me':'telegram','slack.com':'slack','thepiratebay.org':'skull-crossbones'
};
const generic={auto:'Automatic|Automaattinen',link:'Link|Linkki',globe:'Globe|Maapallo',house:'Home|Koti',star:'Star|Tähti',heart:'Heart|Sydän',bookmark:'Bookmark|Kirjanmerkki',envelope:'Email|Sähköposti',book:'Book|Kirja',briefcase:'Work|Työ',folder:'Folder|Kansio',film:'Movies|Elokuvat',gamepad:'Games|Pelit',music:'Music|Musiikki',headphones:'Audio|Ääni','cart-shopping':'Shopping|Ostokset',code:'Code|Koodi',camera:'Camera|Kamera','graduation-cap':'Study|Opiskelu',palette:'Art|Taide',newspaper:'News|Uutiset',laptop:'Computer|Tietokone',bolt:'Lightning|Salama',wallet:'Wallet|Lompakko',plane:'Travel|Matkat',map:'Map|Kartta','mug-hot':'Coffee|Kahvi','calendar-days':'Calendar|Kalenteri',cloud:'Cloud|Pilvi',shield:'Shield|Kilpi',compass:'Compass|Kompassi',bell:'Bell|Kello',message:'Chat|Keskustelu',wrench:'Tools|Työkalut',rss:'RSS|RSS'};
const shortcutIcons=[...Object.keys(generic),...Object.values(brands)];
const iconTitle=k=>t(...generic[k].split('|'));
function autoIcon(address){
 if(!address)return 'link';
 const host=new URL(address).hostname;
 return brands[Object.keys(brands).find(k=>host===k||host.endsWith('.'+k))]||'globe';
}
let toastTimer;
function notify(msg,error=false,undo){
 const box=$('#toast');
 clearTimeout(toastTimer);
 ($('#modal').open?$('#modal'):document.body).append(box);
 box.innerHTML=svg(error?'triangle-exclamation':'circle-check',17)+'<span>'+esc(msg)+'</span>';
 if(undo){
  const btn=document.createElement('button');btn.textContent=t('Undo','Kumoa');
  btn.onclick=()=>{box.hidden=true;undo()};box.append(btn);
 }
 box.hidden=false;
 if(!reduced.matches)box.animate([{opacity:0,translate:'0 -8px'},{opacity:1,translate:'0 0'}],180);
 toastTimer=setTimeout(()=>box.hidden=true,undo?5500:error?4000:2300);
}
function rowButton(id,label){return '<button type="button" aria-label="'+label+'" data-tip="'+label+'">'+svg(id,15)+'</button>'}
function grab(){return '<button type="button" class="grip" aria-label="'+t('Reorder','Järjestä')+'" data-tip="'+t('Drag or use Alt + Up/Down','Vedä tai paina Alt + ylös/alas')+'">'+svg('grip-vertical',14)+'</button>'}
function sortable(list,move,selector='.grip'){
 const rows=()=>Array.from(list.querySelectorAll(':scope > [data-key]'));
 list.onkeydown=e=>{
  if(!e.altKey||!e.target.closest(selector)||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const row=e.target.closest('[data-key]'),i=rows().indexOf(row),next=rows()[i+(e.key==='ArrowDown'?1:-1)];
  if(next){move(row.dataset.key,next.dataset.key);rows().find(x=>x.dataset.key===row.dataset.key)?.querySelector(selector).focus()}
 };
 list.onpointerdown=e=>{
  const handle=e.target.closest(selector);if(!handle||e.button!==0)return;
  const row=handle.closest('[data-key]'),start=rows().indexOf(row);
  let target,frame,y;
  function tick(){
   const rect=list.getBoundingClientRect();
   if(y<rect.top+25)list.scrollTop-=6;
   if(y>rect.bottom-25)list.scrollTop+=6;
   const items=rows();
   const next=items.find(r=>r.getBoundingClientRect().bottom>=y)||items.at(-1);
   if(target!==next){
    target?.classList.remove('before','after');target=next;
    if(target&&target!==row)target.classList.add(items.indexOf(target)<start?'before':'after');
   }
   frame=requestAnimationFrame(tick);
  }
  function stop(commit){
   cancelAnimationFrame(frame);row.classList.remove('moving');target?.classList.remove('before','after');
   handle.onpointerup=handle.onpointermove=handle.onlostpointercapture=null;
   if(commit&&target&&target!==row)move(row.dataset.key,target.dataset.key);
  }
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove=ev=>{
   if(!frame&&Math.abs(ev.clientY-e.clientY)<5)return;
   y=ev.clientY;if(!frame){row.classList.add('moving');tick()}
  };
  handle.onpointerup=ev=>{
   if(frame){
    y=ev.clientY;cancelAnimationFrame(frame);tick();
    const suppress=click=>{click.preventDefault();click.stopImmediatePropagation()};
    document.addEventListener('click',suppress,{once:true,capture:true});
    setTimeout(()=>document.removeEventListener('click',suppress,true),0);
   }
   stop(true);
  };handle.onlostpointercapture=()=>stop(false);
 };
}
function linked(text){
 const re=/(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/gi;
 let html='',pos=0;
 for(const m of text.matchAll(re)){
  const value=m[0].replace(/[.,;:!?)}\]]+$/,''),target=url(value);
  if(!target)continue;
  html+=esc(text.slice(pos,m.index))+'<a href="'+esc(target)+'" target="_blank" rel="noopener noreferrer">'+esc(value)+'</a>';pos=m.index+value.length;
 }
 return html+esc(text.slice(pos));
}
function swatches(container,text){
 const re=/#(?:[a-f0-9]{8}|[a-f0-9]{6}|[a-f0-9]{4}|[a-f0-9]{3})\b|\b(?:rgba?|hsla?)\([^()]{1,70}\)/gi;
 const colors=[...new Set(text.match(re)||[])];
 if(/^[a-f\d]{6}$/i.test(text.trim()))colors.push('#'+text.trim());
 container.replaceChildren();
 for(const value of colors.slice(0,20)){
  if(!CSS.supports('color',value)||/var\(|url\(/i.test(value))continue;
  const button=document.createElement('button');button.type='button';button.className='swatch';
  button.innerHTML='<i></i>'+esc(value)+svg('copy',12);button.querySelector('i').style.backgroundColor=value;
  button.onclick=()=>copyText(value);container.append(button);
 }
}
async function copyText(value){
 try{await navigator.clipboard.writeText(value);notify(t('Copied to clipboard','Kopioitu leikepöydälle'))}
 catch{
  const area=document.createElement('textarea');area.value=value;$('#content').append(area);area.select();
  if(document.execCommand('copy')){area.remove();notify(t('Copied','Kopioitu'))}
  else notify(t('Press Ctrl+C or Command+C to copy','Kopioi painamalla Ctrl+C tai Command+C'),true);
 }
}
function edit(i){
 const [name='',href='',saved='auto']=links[i]||[];
 const icon=Object.hasOwn(generic,saved)?saved:'auto';
 panel(name?t('Edit Shortcut','Muokkaa pikakuvaketta'):t('Add Shortcut','Lisää pikakuvake'),'<form id="edit"><label>'+t('Website','Verkkosivu')+'<input autocomplete="off" required id="address" placeholder="example.com" value="'+esc(href)+'"></label><div class="feedback" id="detected"></div><label>'+t('Name','Nimi')+'<input id="name" placeholder=" " maxlength="24" value="'+esc(name)+'"></label>'+
 select('symbol',t('Icon','Kuvake'),Object.keys(generic),icon)+'<div class="row"><button type="button" id="delete">'+(name?t('Delete','Poista'):t('Cancel','Peruuta'))+'</button><button class="gold">'+t('Save','Tallenna')+'</button></div></form>');
 const input=$('#address'),label=$('#name'),symbol=$('#symbol');
 for(const field of [input,label]){
  const wrap=document.createElement('span'),clear=document.createElement('button');
  wrap.className='shortcutField';field.replaceWith(wrap);wrap.append(field,clear);
  clear.type='button';clear.innerHTML=svg('fa-close',13);
  clear.setAttribute('aria-label',field===input?t('Clear Website','Tyhjennä osoite'):t('Clear Name','Tyhjennä nimi'));
  clear.onclick=()=>{field.value='';field.dispatchEvent(new Event('input'));field.focus()};
 }
 let custom=!!name;
 function check(){
  const raw=input.value.trim(),target=url(raw),detected=autoIcon(target);
  const host=target?new URL(target).hostname.replace(/^www\./,''):'';
  const fallback=host.split('.')[0];
  const title=target?(iconNames[detected]||fallback.charAt(0).toUpperCase()+fallback.slice(1)):'';
  if(!custom)label.value=title.slice(0,24);
  input.setAttribute('aria-invalid',!!raw&&!target);
  $('#detected').innerHTML=svg(symbol.value==='auto'?detected:symbol.value,22)+'<span>'+esc(host|| (raw?t('Check the website address','Tarkista verkko-osoite'):t('Paste a URL to detect the icon','Tunnista kuvake liittämällä osoite')) )+'</span>'+(target?svg('check',14):'');
  return target;
 }
 input.oninput=symbol.onchange=check;label.oninput=()=>custom=!!label.value.trim();
 function finish(message){save('links',links);shortcuts();closePanel();notify(message)}
 $('#delete').onclick=()=>{if(!name)return closePanel();links.splice(i,1);finish(t('Shortcut deleted','Pikakuvake poistettu'))};
 $('#edit').onsubmit=e=>{
  e.preventDefault();const target=check();
  if(!target){input.focus();notify(t('Enter a valid website','Anna kelvollinen osoite'),true);return}
  links[i]=[label.value.trim()||new URL(target).hostname,target,symbol.value];finish(t('Shortcut saved','Pikakuvake tallennettu'));
 };
 if(!name&&links.length){
  const manage=document.createElement('button');
  manage.id='manageLinks';manage.innerHTML=svg('sliders',14)+t('Manage Shortcuts','Hallitse pikakuvakkeita');
  manage.onclick=()=>{
   panel(t('Manage Shortcuts','Hallitse pikakuvakkeita'),'<div id="manageList" class="collection">'+links.map(([label,href,key])=>
    '<button class="result">'+svg(key==='auto'?autoIcon(href):key,20)+'<span>'+esc(label)+'<small>'+esc(new URL(href).hostname)+'</small></span>'+svg('pen',14)+'</button>').join('')+'</div>');
   [...$('#manageList').children].forEach((btn,index)=>btn.onclick=()=>edit(index));
  };
  $('#edit').after(manage);
 }
 check();input.focus();
}
const exampleFeed='https://rss.legitti.com/';
function xmlDocument(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error();
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror'))throw Error();
 return doc;
}
function entryDates(node){
 // Only the entry's own metadata counts, regardless of XML prefix or field order.
 let date,updated;
 for(const field of node.children){
  const name=field.localName.toLowerCase();
  const edit=['updated','modified','datemodified','lastmodified','lastbuilddate'].includes(name);
  if(!edit&&!['pubdate','published','date','issued','datepublished'].includes(name))continue;
  const stamp=Date.parse(field.textContent.trim());
  if(!Number.isFinite(stamp))continue;
  if(edit)updated=Math.max(updated??stamp,stamp);
  else if(date===undefined||name==='pubdate'||name==='published')date=stamp;
 }
 if(updated!==undefined&&(date===undefined||updated>date))return {date:date??updated,updated};
 return {date};
}
function entries(xml,base){
 const doc=xmlDocument(xml);
 const items=[...doc.querySelectorAll('item,entry')];
 if(!items.length&&!doc.querySelector('channel,feed'))throw Error();
 return items.slice(0,40).map(node=>{
  const link=node.querySelector('link[rel=alternate],link:not([rel])');
  const raw=link?.getAttribute('href')||link?.textContent?.trim()||node.querySelector('guid')?.textContent?.trim();
  if(!raw)return null;
  try{
   const href=url(new URL(raw,base).href);
   const title=node.querySelector('title')?.textContent.trim()||href;
   const body=[...node.children].filter(el=>['encoded','description','summary','content'].includes(el.localName))
    .map(el=>el.textContent.trim()).sort((a,b)=>b.length-a.length)[0]||'';
   return href?{title,href,body:body.slice(0,20000),...entryDates(node)}:null;
  }catch{return null}
 }).filter(Boolean);
}
async function fetchXML(address){
 const r=await fetch(address,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
 if(!r.ok||Number(r.headers.get('content-length'))>5000000)throw Error();
 const text=await r.text();if(text.length>5000000)throw Error();
 return text;
}
async function originAccess(address,ask){
 if(!globalThis.chrome?.permissions)return true;
 const access={origins:[new URL(address).origin+'/*']};
 return ask?chrome.permissions.request(access):chrome.permissions.contains(access);
}
const options={
 theme:{Gold:'Kulta',Aurora:'Revontulet',City:'Kaupunki',Black:'Musta'},
 clock:{'24 h':'24 h','12 h':'12 h'},unit:{'°C':'°C','°F':'°F'}
};
function select(id,label,opts,value){
 return '<label class="row">'+label+'<select id="'+id+'">'+opts.map(o=>{
  let text=o;
  if(id==='symbol')text=iconTitle(o);
  if(id==='set-lang')text=o==='fi'?'Suomi':'English';
  if(id==='set-source')text=o==='fmi'?t('FMI · Finland','Ilmantieteenlaitos'):sources[o];
  if(id==='set-theme')text=t(o,options.theme[o]);
  return '<option value="'+esc(o)+'" '+(o===value?'selected':'')+'>'+esc(text)+'</option>';
 }).join('')+'</select></label>';
}
function settings(){
 const fields={lang:[t('Language','Kieli'),['en','fi']],clock:[t('Time Format','Aikamuoto'),Object.keys(options.clock)],unit:[t('Temperature','Lämpötila'),Object.keys(options.unit)],source:[t('Weather Source','Säälähde'),Object.keys(sources)]};
 const toggles={weather:t('Weather','Sää'),weatherInfo:t('Show Weather Details','Näytä säätiedot')};
 const field=k=>select('set-'+k,...fields[k],prefs[k]??fields[k][1][0]);
 const toggle=k=>'<label class="row">'+toggles[k]+'<input type="checkbox" id="set-'+k+'" '+((prefs[k]??true)?'checked':'')+'></label>';
 panel(t('Settings','Asetukset'),'<div id="preferences">'+field('lang')+field('clock')+
 '<details><summary>'+svg('magnifying-glass',16)+t('Search Engines','Hakukoneet')+'<small id="activeEngine"></small></summary><p>'+t('Drag to reorder. Use the switches to show or hide engines.','Järjestä vetämällä. Näytä tai piilota hakukoneita kytkimillä.')+'</p><div id="engineList"></div></details>'+
 '<details><summary>'+svg('cloud',16)+t('Weather','Sää')+'</summary>'+toggle('weather')+toggle('weatherInfo')+'<button id="city" class="result on">'+svg('location-dot')+esc(prefs.city?.name||t('Choose Location','Valitse sijainti'))+svg('chevron-down',12)+'</button>'+field('unit')+field('source')+
 '<form id="foreca" hidden><input type="password" autocomplete="off" aria-label="Foreca API" required><button class="gold">'+t('Save','Tallenna')+'</button><button type="button" id="forgetKey">'+svg('trash',15)+'</button></form><p id="keyInfo" hidden><a href="https://business.foreca.com/weather-api/free-weather-api" target="_blank" rel="noopener">Foreca API ↗</a> · '+t('Key saved locally only','Avain tallennetaan vain laitteelle')+'</p><p>'+t('Open-Meteo supplies solar times and missing forecast data. FMI is regional.','Open-Meteo täydentää puuttuvat tiedot ja auringon ajat. Ilmantieteenlaitoksen tiedot ovat alueellisia.')+'</p><p class="weatherCredit"><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · <a href="https://en.ilmatieteenlaitos.fi/open-data" target="_blank" rel="noopener">'+t('FMI','Ilmantieteenlaitos')+'</a> · GeoNames</p></details>'+
 '<details class="transferBox"><summary>'+svg('upload',16)+t('Backup & Restore','Varmuuskopiointi ja palautus')+'</summary><div class="transferActions"><button id="export">'+svg('upload',14)+t('Export','Vie')+'</button><button id="import">'+svg('download',14)+t('Import','Tuo')+'</button></div><input hidden type="file" id="backupFile" accept=".json,application/json"><p id="backupStatus" role="status"></p></details>'+
 '<div id="appInfo"><a href="https://legitti.com/" target="_blank" rel="noopener" class="brand"><img src="icon.png" alt=""><span>New Tab <b>by Legitti</b><small>v'+installedVersion+'</small></span></a>'+
 '<a class="project" target="_blank" rel="noopener noreferrer" href="https://github.com/Legitti/New-Tab-by-Legitti" aria-label="GitHub" data-tip="GitHub">'+svg('github',20)+'</a></div>'+
 '<div id="updateRow"><button id="checkRelease">'+svg('rotate-right',15)+t('Check for Updates','Tarkista päivitykset')+'</button><span id="releaseState" role="status"></span></div></div><button class="gold" id="done">'+t('Save','Tallenna')+'</button>');
 $('#checkRelease').onclick=()=>checkRelease(true);releaseStatus();
 engineList($('#engineList'));setupTransfer();
 const foreca=$('#foreca'),token=foreca.querySelector('input');
 function showKey(on){
  $('#keyInfo').hidden=foreca.hidden=!on;
  const saved=!!localStorage.getItem('forecaToken');
  token.placeholder=saved?t('Key saved · Replace','Avain tallennettu · Vaihda'):t('Foreca API key','Foreca API-avain');
  $('#forgetKey').hidden=!saved;
  $('#forgetKey').setAttribute('aria-label',t('Remove Key','Poista avain'));
 }
 showKey(prefs.source==='foreca');
 $('#forgetKey').onclick=()=>{
  localStorage.removeItem('forecaToken');token.value='';showKey(false);
  $('#set-source').value='auto';choose('source','auto');
 };
 foreca.onsubmit=async e=>{
  e.preventDefault();
  const key=token.value.trim().replace(/^Bearer +/i,'');
  if(!key||!await originAccess(forecaOrigin,true).catch(()=>false))return notify(t('Check key and access','Tarkista avain ja käyttöoikeus'),true);
  localStorage.setItem('forecaToken',key);token.value='';showKey(true);
  localStorage.removeItem('forecast');seq++;loading='';
  choose('source','foreca');notify(t('Foreca key saved','Foreca-avain tallennettu'));
 };
 $('#city').onclick=places;$('#done').onclick=()=>{closePanel();notify(t('Settings saved','Asetukset tallennettu'))};
 document.querySelectorAll('dialog [id^="set-"]').forEach(el=>el.onchange=async()=>{
  const key=el.id.slice(4),value=el.type==='checkbox'?el.checked:el.value;
  if(key==='source'){
   showKey(value==='foreca');
   if(value==='foreca'){
    if(!localStorage.getItem('forecaToken')){token.focus();return}
    if(!await originAccess(forecaOrigin,true).catch(()=>false)){el.value=prefs.source;showKey(false);return}
   }
  }
  if(key==='source'&&value==='fmi'&&!await originAccess(fmiHost,true).catch(()=>false)){
   el.value=prefs.source||'auto';notify(t('FMI needs permission to load forecasts','Säätietojen haku vaatii luvan'),true);return;
  }
  choose(key,value);if(key==='lang')settings();
 });
}
function localize(){
 releaseStatus();
 $('#clock time').setAttribute('aria-label',t('Set Timer or Alarm','Aseta ajastin tai herätys'));
 $('#clock h1').dataset.tip=t('Edit Name','Muokkaa nimeä');
 document.documentElement.lang=prefs.lang||'en';
 document.title=t('New Tab','Uusi välilehti');
 for(const [id,text] of Object.entries({appearance:t('Appearance','Ulkoasu'),notes:t('Notes','Muistiinpanot'),settings:t('Settings','Asetukset'),close:t('Close','Sulje'),quote:t('Next Quote','Seuraava ajatus'),engine:t('Choose Search Engine','Valitse hakukone'),rss:t('RSS Feeds','RSS-syötteet')})){
  const el=$('#'+id);el.dataset.tip=text;el.setAttribute('aria-label',text);
  if(['notes','appearance'].includes(id))el.querySelector('span').textContent=text;
 }
 $('#query').placeholder=t('Search the web or enter a URL','Hae verkosta tai kirjoita osoite');
 $('#query').setAttribute('aria-label',$('#query').placeholder);
 $('#search .gold').setAttribute('aria-label',t('Search','Hae'));
 $('#links').setAttribute('aria-label',t('Shortcuts','Pikakuvakkeet'));
 $('#weather').setAttribute('aria-label',t('Weather','Sää'));
}
