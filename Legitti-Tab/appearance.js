'use strict';
const sections=['clock','searchArea','links','stickies','weather','ticker','quote'];
function sectionOrder(value=prefs.sections){
 return [...new Set([...(Array.isArray(value)?value:[]),...sections])].filter(id=>sections.includes(id));
}
function layout(){
 const main=$('main');
 $('#clock').hidden=prefs.showClock===false;
 $('#searchArea').hidden=prefs.showSearch===false;
 $('#placedPins').hidden=prefs.showPins===false;
 main.classList.toggle('inlineNotes',!!prefs.inlineNotes);
 for(const [i,id] of sectionOrder().entries()){
  const node=document.getElementById(id);
  if(node!==main.children[i])main.insertBefore(node,main.children[i]);
 }
}
function appearance(){
 const names=[t('Clock','Kello'),t('Search','Haku'),t('Shortcuts','Pikakuvakkeet'),t('Pinned Notes','Kiinnitetyt muistiinpanot'),t('Weather','Sää'),t('RSS Headlines','RSS-otsikot'),t('Quotes','Sitaatit')];
 const icons=['fa-clock','magnifying-glass','link','thumbtack','cloud','rss','quote-left'];
 const themes=Object.keys(options.theme);
 panel(t('Appearance','Ulkoasu'),'<div id="looks"><div id="themes">'+themes.map(key=>
  '<button data-theme="'+key+'" aria-pressed="'+(prefs.theme===key)+'"><canvas width="480" height="210"></canvas><span>'+t(key,options.theme[key])+svg('check',13)+'</span></button>').join('')+
  '</div><label class="row">'+t('Wallpaper Motion','Taustan liike')+'<input type="checkbox" id="motion" '+(prefs.motion!==false?'checked':'')+'></label>'+
  '<label class="row" data-tip="'+t('Aurora always uses a high-resolution background. This setting improves other backgrounds and weather effects.','Revontulet-tausta on aina tarkka. Tämä asetus parantaa muita taustoja ja säätehosteita.')+'">'+t('High Quality Effects','Laadukkaat tehosteet')+'<input type="checkbox" id="highQuality" '+(prefs.highQuality?'checked':'')+'></label>'+
  '<label class="row">'+t('Show Seconds','Näytä sekunnit')+'<input type="checkbox" id="set-seconds" '+(prefs.seconds?'checked':'')+'></label>'+
  '<label class="scaleControl"><span>'+t('UI Scale','Käyttöliittymän koko')+'<output for="uiScale" id="scaleValue"></output></span><input id="uiScale" type="range" min="80" max="150" step="1" value="'+(prefs.scale??100)+'"></label>'+
  '<button id="resetScale">'+svg('rotate-right',13)+t('Reset to 100%','Palauta 100 %')+'</button>'+
  '<h3>'+t('Dashboard Order','Osioiden järjestys')+'</h3><div id="order"></div><button id="done" class="gold">'+t('Save','Tallenna')+'</button></div>');
 const slider=$('#uiScale'),dialog=$('#modal');
 function showScale(){
  $('#scaleValue').textContent=slider.value+'%';
  slider.setAttribute('aria-valuetext',slider.value+'%');
  slider.style.setProperty('--fill',(slider.valueAsNumber-80)/70*100+'%');
 }
 $('#resetScale').onclick=()=>{slider.value=100;slider.oninput()};
 showScale();
 // Keep the track still under the pointer while the dashboard scales.
 slider.onpointerdown=e=>{
  dialog.style.setProperty('--panelZoom',uiScale());
  slider.setPointerCapture(e.pointerId);
 };
 slider.onlostpointercapture=()=>dialog.style.removeProperty('--panelZoom');
 slider.oninput=()=>{
  prefs.scale=slider.valueAsNumber;showScale();applyScale();save('prefs',prefs);
 };
 $('#done').onclick=closePanel;
 $('#set-seconds').onchange=e=>{
  prefs.seconds=e.target.checked;save('prefs',prefs);tick();scheduleClock();
 };
 for(const key of ['motion','highQuality']){
  $('#'+key).onchange=e=>{prefs[key]=e.target.checked;save('prefs',prefs);wallpaper(activeSky)};
 }
 // A clear evening makes the palettes easy to compare even in heavy rain.
 const state=lighting(null,'',17*60+32);
 for(const button of document.querySelectorAll('[data-theme]')){
  const key=button.dataset.theme,c=button.querySelector('canvas');
  if(key==='Aurora')drawAurora(lighting(null,'',1380),c);
  else if(key==='City'){
   const ctx=c.getContext('2d');ctx.scale(c.width/360,c.height/175);drawTampere(ctx,state,138);
  }else if(key!=='Black')landscape(key,state,c);
  button.onclick=()=>{
   prefs.theme=key;save('prefs',prefs);wallpaper(activeSky);
   for(const b of $('#themes').children)b.setAttribute('aria-pressed',String(b===button));
  };
 }
 const list=$('#order');
 const flags={clock:'showClock',searchArea:'showSearch',stickies:'showPins',links:'shortcuts',quote:'quote',weather:'weather',ticker:'rotateNews'};
 function rows(){
  list.innerHTML=sectionOrder().map(id=>{
   const i=sections.indexOf(id),flag=flags[id],on=id==='ticker'?read('rotateNews',false):prefs[flag]!==false;
   return '<div class="sectionRow" data-key="'+id+'"><span class="sectionDrag" tabindex="0" data-tip="'+t('Drag or use Alt + Up/Down','Vedä tai paina Alt + ylös/alas')+'">'+svg(icons[i],15)+names[i]+'</span><input type="checkbox" aria-label="'+names[i]+'" '+(on?'checked':'')+'></div>';
  }).join('');
 }
 rows();
 list.onchange=e=>{
  const id=e.target.closest('[data-key]').dataset.key;
  if(id==='ticker'){
   save('rotateNews',e.target.checked);showNews();
   if(e.target.checked&&!subscriptions().length)notify(t('Add a feed in RSS to see headlines','Lisää syöte RSS-valikossa'));
  }else choose(flags[id],e.target.checked);
 };
 sortable(list,(a,b)=>{
  const order=sectionOrder(),from=order.indexOf(a),to=order.indexOf(b);
  order.splice(from,1);order.splice(to,0,a);
  if(a==='stickies'||b==='stickies')prefs.inlineNotes=true;
  prefs.sections=order;save('prefs',prefs);layout();rows();
 },'.sectionDrag');
}
