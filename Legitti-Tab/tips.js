'use strict';
(()=>{
 const tip=document.createElement('div');
 tip.id='tooltip';tip.setAttribute('role','tooltip');
 const title=document.createElement('strong'),hint=document.createElement('small');
 tip.append(title,hint);tip.popover='manual';document.body.append(tip);
 let active,timer;
 function hide(){
  clearTimeout(timer);active=null;if(tip.matches(':popover-open'))tip.hidePopover();
 }
 function queue(el){
  if(el===active)return;
  hide();
  if(!el)return;
  active=el;
  timer=setTimeout(()=>{
   if(!el.isConnected||(!el.matches(':hover')&&!el.matches(':focus-visible')))return hide();
   const label=el.dataset.tip||el.getAttribute('aria-label');
   if(!label)return hide();
   title.textContent=label;hint.textContent=el.dataset.hint||'';
   tip.showPopover();
   const box=el.getBoundingClientRect(),r=tip.getBoundingClientRect();
   const x=Math.max(8,Math.min(innerWidth-r.width-8,box.left+(box.width-r.width)/2));
   const y=box.top>r.height+16?box.top-r.height-9:box.bottom+9;
   tip.style.left=x/uiScale()+'px';
   tip.style.top=Math.min(y,innerHeight-r.height-8)/uiScale()+'px';
  },430);
 }
 const target=el=>el?.closest?.('#feed,#ticker,#rss')?null:el?.closest?.('[data-tip],button[aria-label]');
 document.addEventListener('pointerover',e=>{if(!e.buttons&&e.pointerType!=='touch')queue(target(e.target))});
 document.addEventListener('pointerout',e=>{if(target(e.relatedTarget)!==active)hide()});
 document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))queue(target(e.target))});
 for(const event of ['focusout','pointerdown','keydown','scroll','close','resize','blur'])window.addEventListener(event,hide,true);
})();
