'use strict';
async function ring(name){
 const data=(await chrome.storage.local.get(name))[name];
 if(!data||data.when>Date.now()+1000)return;
 const fi=data.lang==='fi';
 const message=name==='timer'?(fi?'Aika loppui':'Timer finished'):(fi?'Herätys':'Alarm');
 await chrome.storage.local.remove(name);
 await chrome.storage.local.set({lastRing:message});
 await chrome.storage.local.remove('lastRing');
 if(await chrome.permissions.contains({permissions:['notifications']})){
  await chrome.notifications.create(name,{type:'basic',title:'New Tab by Legitti',message,iconUrl:'icon.png',requireInteraction:true});
 }
}
chrome.alarms.onAlarm.addListener(({name})=>ring(name));
async function restore(){
 const saved=await chrome.storage.local.get(['alarm','timer']);
 for(const [name,{when}] of Object.entries(saved)){
  if(when<=Date.now())await ring(name);
  else await chrome.alarms.create(name,{when});
 }
}
chrome.runtime.onStartup.addListener(restore);
chrome.runtime.onInstalled.addListener(restore);
