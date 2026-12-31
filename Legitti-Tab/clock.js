'use strict';
function interactive(el,action){
 el.tabIndex=0;
 el.setAttribute('role','button');
 el.onclick=action;
 el.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}
 };
}
interactive($('#clock h1'),()=>{
 panel(t('Your Name','Nimesi'),'<form id="rename"><input maxlength="28" autocomplete="off" placeholder="'+t('Optional','Valinnainen')+'"><button class="gold">'+t('Save','Tallenna')+'</button></form>');
 const field=$('#rename input');
 field.value=prefs.name;field.focus();
 $('#rename').onsubmit=e=>{e.preventDefault();choose('name',field.value.trim());closePanel()};
});
const clockFace=$('#clock time');
const onlyClock=()=>document.body.classList.contains('clockOnly');
const limitPosition=y=>Math.max(0,Math.min(1,y));
let clockDrag=null;
function positionClock(y=prefs.clockY??.5,commit=false){
 const value=limitPosition(y);
 $('#dashboard').style.setProperty('--clock-y',value*100+'%');
 if(commit){
  prefs.clockY=value;
  save('prefs',{...read('prefs',prefs),clockY:value});
 }
}
const clockGroup=$('#clock');
// Show a keyboard cue only when navigating controls, never for a mode shortcut.
document.addEventListener('keydown',e=>clockGroup.classList.toggle('tabFocus',e.key==='Tab'),true);
document.addEventListener('pointerdown',()=>clockGroup.classList.remove('tabFocus'),true);
let modeAnimations=[];
function toggleClockVisibility(){
 if(!onlyClock()||clockDrag||$('#modal').open)return;
 const hidden=clockGroup.classList.toggle('clockHidden');
 clockGroup.inert=hidden;
}
$('#dashboard').addEventListener('click',e=>{
 if(e.target.closest('time,#clockAlerts,button,a,input,textarea'))return;
 toggleClockVisibility();
});
function toggleClockMode(){
 menu(false);
 clockDrag=null;
 for(const animation of modeAnimations)animation.cancel();
 clockGroup.classList.remove('clockHidden');
 clockGroup.inert=false;
 save('clockOnly',document.body.classList.toggle('clockOnly'));
 positionClock();tick();scheduleClock();fit();
 const surfaces=[$('#dashboard'),$('body>header'),$('#placedPins')];
 modeAnimations=reduced.matches?[]:surfaces.filter(el=>el.offsetWidth).map(el=>
  el.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'}));
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||$('#modal').open||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return;
 const key=e.key.toLowerCase();
 if(key==='l'||(key==='escape'&&onlyClock())){
  e.preventDefault();if(!e.repeat)toggleClockMode();
 }else if(onlyClock()&&key==='h'){
  e.preventDefault();if(!e.repeat)toggleClockVisibility();
 }else if(onlyClock()&&!clockGroup.inert&&['arrowup','arrowdown','home'].includes(key)){
  e.preventDefault();
  positionClock(key==='home'?.5:(prefs.clockY??.5)+(key==='arrowup'?-.025:.025),true);
 }
});
interactive(clockFace,openClock);
clockFace.addEventListener('pointerdown',e=>{
 if(!onlyClock()||!e.isPrimary||e.button!==0)return;
 const room=innerHeight-$('main').getBoundingClientRect().height;
 clockDrag={id:e.pointerId,start:e.clientY,y:prefs.clockY??.5,room:Math.max(1,room)};
 clockFace.setPointerCapture(e.pointerId);
});
clockFace.addEventListener('pointermove',e=>{
 if(clockDrag?.id!==e.pointerId)return;
 const delta=e.clientY-clockDrag.start;
 if(!clockDrag.moved&&Math.abs(delta)<5)return;
 clockDrag.moved=true;
 positionClock(clockDrag.y+delta/clockDrag.room);
});
clockFace.addEventListener('pointerup',e=>{
 if(clockDrag?.id!==e.pointerId)return;
 if(clockDrag.moved){
  positionClock(clockDrag.y+(e.clientY-clockDrag.start)/clockDrag.room,true);
  // A drag also produces a click. Leave simple taps free to open reminders.
  const suppress=event=>event.stopImmediatePropagation();
  clockFace.addEventListener('click',suppress,{once:true,capture:true});
  setTimeout(()=>clockFace.removeEventListener('click',suppress,true),0);
 }
 clockDrag=null;
});
clockFace.addEventListener('lostpointercapture',()=>{
 if(clockDrag){clockDrag=null;positionClock()}
});
const reminderNames=['timer','alarm'];
const clockAlerts=document.createElement('div');
clockAlerts.id='clockAlerts';
clockAlerts.hidden=true;
clockAlerts.innerHTML=reminderNames.map(kind=>'<button hidden data-kind="'+kind+'">'+reminderIcon(kind)+'<span></span></button>').join('');
clockFace.after(clockAlerts);
clockAlerts.onclick=openClock;
function reminderIcon(kind){
 return svg(kind==='timer'?'stopwatch':'bell',18);
}
function reminderTitle(kind){
 return kind==='timer'?t('Timer','Ajastin'):t('Alarm','Herätys');
}
function openClock(){
 panel(t('Timer & Alarm','Ajastin ja herätys'),reminderNames.map(kind=>{
  const field=kind==='timer'?'<input type="number" min="1" max="1440" value="10" aria-label="'+t('Minutes','Minuutit')+'" required> min':'<input type="time" required>';
  return '<section class="reminder"><h3>'+reminderIcon(kind)+reminderTitle(kind)+'</h3><form id="'+kind+'">'+field+'<button class="gold">'+t('Set','Aseta')+'</button></form><div class="row" hidden><output></output><button>'+t('Cancel','Peruuta')+'</button></div></section>';
 }).join('')+'<p>'+t('One-time alerts use your device time. Keep your browser running for notifications.','Kertahälytykset käyttävät laitteen aikaa. Pidä selain käynnissä ilmoituksia varten.')+'</p>');
 for(const kind of reminderNames){
  const form=$('#'+kind),field=form.querySelector('input');
  if(kind==='alarm')field.value='07:00';
  form.onsubmit=async e=>{
   e.preventDefault();
   const allowed=await chrome.permissions.request({permissions:['notifications']}).catch(()=>false);
   const now=new Date();
   let when=now.getTime()+field.valueAsNumber*60000;
   if(kind==='alarm'){
    const date=new Date(now),[h,m]=field.value.split(':').map(Number);
    date.setHours(h,m,0,0);
    if(date<=now)date.setDate(date.getDate()+1);
    when=date.getTime();
   }
   await chrome.storage.local.set({[kind]:{when,lang:prefs.lang}});
   await chrome.alarms.create(kind,{when});
   updateReminders();
   notify(allowed?t('Alert set','Hälytys asetettu'):t('Notifications off. Keep this tab open.','Ilmoitukset pois. Pidä välilehti auki.'));
  };
  form.nextElementSibling.querySelector('button').onclick=async()=>{
   await chrome.alarms.clear(kind);await chrome.storage.local.remove(kind);updateReminders();
  };
 }
 updateReminders();
}
let reminderTick,reminderRevision=0;
async function updateReminders(){
 const revision=++reminderRevision;
 const saved=await chrome.storage.local.get(reminderNames);
 if(revision!==reminderRevision)return;
 clearTimeout(reminderTick);
 function paint(){
  const now=Date.now();
  let active=false;
  for(const kind of reminderNames){
   const when=saved[kind]?.when;
   const badge=clockAlerts.querySelector('[data-kind="'+kind+'"]');
   const form=$('#'+kind);
   badge.hidden=!(when>now);
   if(form){
    form.hidden=!badge.hidden;
    form.nextElementSibling.hidden=badge.hidden;
   }
   if(badge.hidden)continue;
   active=true;
   const sec=Math.ceil((when-now)/1000);
   const value=kind==='timer'?[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(pad).join(':'):
    new Date(when).toLocaleTimeString(prefs.lang,{hour:'2-digit',minute:'2-digit',hour12:prefs.clock==='12 h'});
   const label=reminderTitle(kind)+' · '+value;
   if(badge.lastElementChild.textContent!==value)badge.lastElementChild.textContent=value;
   badge.setAttribute('aria-label',label);
   if(form)form.nextElementSibling.querySelector('output').textContent=kind==='timer'?value:
    new Date(when).toLocaleString(prefs.lang,{weekday:'short',hour:'2-digit',minute:'2-digit',hour12:prefs.clock==='12 h'});
  }
  clockAlerts.hidden=!active;
  if(!document.hidden&&saved.timer?.when>now)
   reminderTick=setTimeout(paint,(saved.timer.when-now)%1000+15);
 }
 paint();
}
chrome.storage.onChanged.addListener(changes=>{
 if(changes.timer||changes.alarm)updateReminders();
 if(changes.lastRing?.newValue)notify(changes.lastRing.newValue);
});
document.addEventListener('visibilitychange',updateReminders);
window.addEventListener('storage',e=>{if(e.key==='prefs')positionClock()});
updateReminders();
