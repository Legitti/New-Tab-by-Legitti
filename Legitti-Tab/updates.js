'use strict';
// Unpacked extensions must be updated by their owner in Chrome or Brave.
const installedVersion=globalThis.chrome?.runtime?.getManifest?.().version_name||'1.6.10';
const releaseRepo='Legitti/New-Tab-by-Legitti';
let checking=false;
function newerVersion(version){
 if(!/^\d+\.\d+\.\d+$/.test(version))return false;
 const local=installedVersion.split('-')[0].split('.').map(Number),remote=version.split('.').map(Number);
 for(let i=0;i<3;i++)if(remote[i]!==local[i])return remote[i]>local[i];
 return installedVersion.endsWith('-BETA');
}
function releaseStatus(manual=false){
 const result=read('releaseStatus',{}),alert=$('#updateAlert'),status=$('#releaseState');
 const available=newerVersion(result.version);
 alert.hidden=!available;
 if(available){
  alert.href='https://github.com/'+releaseRepo+'/releases/latest';
  alert.innerHTML=svg('download',16)+t('Update Available','Päivitys saatavilla')+' · v'+result.version;
 }
 if(!status)return;
 $('#checkRelease').disabled=checking;
 $('#checkRelease').classList.toggle('spin',checking);
 status.replaceChildren();
 if(checking)status.textContent=t('Checking…','Tarkistetaan…');
 else if(available){
  const link=document.createElement('a');
  link.href=alert.href;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=t('Get v','Lataa v')+result.version;status.append(link);
 }else if(result.error)status.textContent=t('Check Failed','Tarkistus epäonnistui');
 else if(manual||result.version)status.textContent=t('Up to Date','Ajan tasalla');
}
async function checkRelease(manual=false){
 const cached=read('releaseStatus',{});
 if(checking||(!manual&&Date.now()-cached.checked<86400000))return;
 checking=true;releaseStatus();
 try{
  const response=await fetch('https://api.github.com/repos/'+releaseRepo+'/releases/latest',{
   credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000),cache:'no-store'
  });
  if(!response.ok)throw Error();
  const release=await response.json();
  const match=/^v?(\d+\.\d+\.\d+)$/.exec(release.tag_name);
  if(!match||release.draft||release.prerelease)throw Error();
  save('releaseStatus',{checked:Date.now(),version:match[1]});
 }catch{
  try{save('releaseStatus',{...cached,checked:Date.now(),error:true})}catch{}
 }finally{checking=false;releaseStatus(manual)}
}
window.addEventListener('storage',e=>{if(e.key==='releaseStatus')releaseStatus()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRelease()});
setInterval(()=>{if(!document.hidden)checkRelease()},3600000);
