'use strict';
// Store each legacy note before removing it from its task. A retry is safe.
function migrateNotes(){
 if(!tasks.some(t=>t.note))return;
 const existing=read('notes',[]);
 try{
  tasks.forEach((t,i)=>{
   const id='task-'+i;
   if(t.note&&!existing.some(n=>n.id===id))existing.push({id,title:t.text,text:t.note});
  });
  save('notes',existing);
  const cleaned=tasks.map(({note,...task})=>task);
  save('tasks',cleaned);
  tasks=cleaned;
 }catch{
  // Keep the original tasks available if the profile has run out of space.
  $('#notes').dataset.tip=t('Storage full. Free space and reload to move task notes.','Tallennustila täynnä. Vapauta tilaa ja lataa sivu uudelleen.');
 }
}
migrateNotes();

function reorder(items,a,b){
 const start=items.findIndex(n=>n.id===a),end=items.findIndex(n=>n.id===b);
 if(start<0||end<0)return;
 items.splice(end,0,items.splice(start,1)[0]);
}
function notesPanel(showTasks,html,editingId){
 panel(t('Notes','Muistiinpanot'),html);
 const heading=$('#modal h2');
 heading.innerHTML='<span class="notesTabs"><button id="notesTab" aria-pressed="'+!showTasks+'">'+svg('note-sticky',15)+t('Notes','Muistiinpanot')+'</button>'+
  '<button id="tasksTab" aria-pressed="'+showTasks+'">'+svg('list-check',15)+t('Tasks','Tehtävät')+'<small id="taskCount"></small></button></span>';
 count();
 if(showTasks)$('#notesTab').onclick=()=>{
  const text=$('#taskText').value;
  openNotes();
  $('#tasksTab').onclick=()=>{
   const index=tasks.findIndex(task=>task.id===editingId);
   todo(index);$('#taskText').value=text;
  };
 };
 else $('#tasksTab').onclick=()=>todo();
}
function openNotes(){
 notesPanel(false,'<div class="noteTools"><button id="quickPaste">'+svg('paste',16)+t('Paste','Liitä')+'</button><button class="gold" id="compose">'+svg('plus',14)+t('New Note','Uusi muistiinpano')+'</button></div><div class="collection" id="savedNotes"></div>');
 const list=$('#savedNotes');
 $('#compose').onclick=()=>compose();
 $('#quickPaste').onclick=()=>compose(null,true);
 function refresh(){
  drawPins();const notes=read('notes',[]);
  list.replaceChildren();
  if(!notes.length)list.innerHTML='<p>'+t('Save a link, color or snippet here. Your notes stay on this device.','Tallenna linkki, väri tai teksti. Muistiinpanot säilyvät tällä laitteella.')+'</p>';
  for(const item of notes){
   const card=document.createElement('article');card.className='noteCard';card.dataset.key=item.id;
   card.innerHTML='<div class="noteActions">'+grab()+'<b>'+linked(item.title||'')+'</b>'+rowButton('thumbtack',item.pin?t('Unpin','Irrota'):t('Pin to Dashboard','Kiinnitä etusivulle'))+rowButton('copy',t('Copy','Kopioi'))+rowButton('pen',t('Edit','Muokkaa'))+rowButton('trash',t('Delete','Poista'))+'</div><div class="noteBody">'+noteMarkup(item.text)+'</div><div class="chips"></div>';
   const [,pin,copy,edit,remove]=card.querySelectorAll('button');
   pin.classList.toggle('on',!!item.pin);pin.onclick=()=>{togglePin(item.id);refresh()};
   copy.onclick=()=>copyText(noteClipboard(item.text));edit.onclick=()=>compose(item);
   swatches(card.querySelector('.chips'),item.text);
   remove.onclick=()=>{
    const now=read('notes',[]),i=now.findIndex(n=>n.id===item.id);
    if(i<0)return;
    const deleted=now.splice(i,1)[0];save('notes',now);refresh();
    notify(t('Note deleted','Muistiinpano poistettu'),false,()=>{
     const updated=read('notes',[]);updated.splice(i,0,deleted);save('notes',updated);refresh();
    });
   };
   list.append(card);
  }
 }
 sortable(list,(a,b)=>{
  const items=read('notes',[]);reorder(items,a,b);save('notes',items);refresh();
  notify(t('Note order saved','Järjestys tallennettu'));
 });
 list.onrefresh=refresh;refresh();
}
function noteBullets(text){
 return text.replace(/^([ \t]*)[-*•][ \t]+/gm,'$1• ');
}
function noteClipboard(text){
 return noteBullets(text).replace(/^([ \t]*)•[ \t]*/gm,'$1-');
}
function noteMarkup(text){
 return linked(noteBullets(text)).replace(/^([ \t]*)• /gm,'$1<span class="noteBullet" aria-hidden="true"></span>');
}
function bindList(input,listButton,finish){
 function line(){
  const start=input.value.slice(0,input.selectionStart).lastIndexOf('\n')+1;
  const end=input.value.indexOf('\n',input.selectionEnd);
  const text=input.value.slice(start,end<0?undefined:end);
  const prefix=text.match(/^[ \t]*[-•*] /)?.[0];
  return {start,text,prefix};
 }
 const sync=()=>listButton.setAttribute('aria-pressed',String(!!line().prefix));
 input.addEventListener('selectionchange',sync);
 input.addEventListener('input',sync);
 function insert(value,start,end){
  input.focus();input.setSelectionRange(start,end);
  if(!document.execCommand('insertText',false,value)){
   input.setRangeText(value,start,end,'end');
   input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  sync();
 }
 listButton.onclick=()=>{
  const {start,prefix}=line(),from=input.selectionStart,to=input.selectionEnd;
  const lines=input.value.slice(start,to).split('\n');
  const changed=lines.map(str=>prefix?str.replace(/^([ \t]*)[-•*] /,'$1'):str.replace(/^(?![ \t]*[-•*] )/,'• ')).join('\n');
  if(from===to){
   insert(prefix?'':'• ',start,start+(prefix?.length||0));
   const caret=Math.max(start,from+(prefix?-prefix.length:2));
   input.setSelectionRange(caret,caret);
  }else insert(changed,start,to);
  sync();
 };
 input.onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  if(e.ctrlKey||e.metaKey){e.preventDefault();e.stopPropagation();finish();return}
  const {start,prefix,text}=line();
  if(!prefix||e.shiftKey||input.selectionStart<start+prefix.length)return;
  e.preventDefault();
  if(text.trim()===prefix.trim())insert('',start,start+text.length);
  else insert('\n'+prefix.replace(/[-*]/,'•'),input.selectionStart,input.selectionEnd);
 };
 sync();
 return sync;
}
function compose(item=null,paste=false){
 panel(item?t('Edit Note','Muokkaa muistiinpanoa'):t('New Note','Uusi muistiinpano'),
 '<form id="noteForm"><div class="noteHeading"><input id="noteTitle"  maxlength="160" placeholder="'+t('Title (optional)','Otsikko (valinnainen)')+'"><button type="button" id="listMode" aria-pressed="false">'+svg('list-check',15)+t('List','Lista')+'</button></div><textarea id="noteText"  spellcheck="false" rows="7" placeholder="'+t('Type or paste text here…','Kirjoita tai liitä tekstiä…')+'" required></textarea><div class="chips"></div><small id="saveState" role="status"></small><div class="row"><button id="pasteNote" type="button">'+svg('paste',15)+t('Paste','Liitä')+'</button><button type="button" id="cancelNote">'+t('Back','Takaisin')+'</button><button class="gold">'+svg('check',14)+t('Save','Tallenna')+'</button></div></form>');
 const input=$('#noteText'),title=$('#noteTitle'),form=$('#noteForm');
 title.value=item?.title||'';input.value=noteBullets(item?.text||'');
 const resize=()=>{
  const top=input.scrollTop;
  input.style.height='0px';
  input.style.height=Math.max(175,input.scrollHeight+2)+'px';
  input.scrollTop=top;
 };
 input.oninput=()=>{swatches(form.querySelector('.chips'),input.value);resize()};input.oninput();
 let width=input.clientWidth;
 const observer=new ResizeObserver(()=>{if(!input.isConnected)return observer.disconnect();if(width!==input.clientWidth){width=input.clientWidth;resize()}});
 observer.observe(input);
 $('#cancelNote').onclick=()=>{if(!input.value.trim()||saveEdit())openNotes()};
 $('#pasteNote').onclick=async()=>{
  input.focus();
  try{
   const text=await navigator.clipboard.readText();
   if(!input.isConnected||!$('#modal').open)return;
   if(!text)return notify(t('Clipboard is empty','Leikepöytä on tyhjä'),true);
   input.setRangeText(text,input.selectionStart,input.selectionEnd,'end');input.oninput();saveEdit();
  }catch{notify(t('Paste with Ctrl+V or Command+V','Liitä painamalla Ctrl+V tai Command+V'),true)}
 };
 const sync=bindList(input,$('#listMode'),()=>form.requestSubmit());
 const status=$('#saveState');
 let lastText=input.value,lastTitle=title.value;
 function saveEdit(){
  if(!input.value.trim()){
   status.textContent=t('Enter text to save','Kirjoita tekstiä tallentaaksesi');
   return false;
  }
  if(item&&input.value===lastText&&title.value===lastTitle)return true;
  const items=read('notes',[]),i=items.findIndex(n=>n.id===item?.id);
  const same=i>=0&&items[i].text===item.text&&items[i].title===item.title;
  const next={...(same?items[i]:{id:crypto.randomUUID(),pin:false}),text:input.value,title:title.value.trim()};
  if(same)items[i]=next;else items.unshift(next);
  try{save('notes',items)}catch{
   status.textContent=t('Storage full · Not saved','Tallennustila täynnä · Ei tallennettu');return false;
  }
  item=next;lastText=input.value;lastTitle=title.value;
  status.textContent=t('Saved','Tallennettu');
  if(next.pin)drawPins();
  return true;
 }
 input.addEventListener('input',saveEdit);
 title.addEventListener('input',saveEdit);
 form.onsubmit=e=>{
  e.preventDefault();if(!saveEdit())return;
  openNotes();notify(t('Note saved','Muistiinpano tallennettu'));
 };
 input.focus();input.setSelectionRange(input.value.length,input.value.length);input.scrollTop=input.scrollHeight;sync();if(paste)$('#pasteNote').click();
}
function todo(index=-1){
 if(tasks.some(x=>!x.id)){tasks.forEach(x=>x.id??=crypto.randomUUID());save('tasks',tasks)}
 notesPanel(true,'<form id="newTask"><div class="taskEntry"><input id="taskText" required maxlength="500" placeholder="'+t('Add a task…','Lisää tehtävä…')+'" autocomplete="off"><button class="gold" aria-label="'+t('Save','Tallenna')+'">'+svg(index<0?'plus':'check')+'</button></div></form><div class="collection" id="list"></div>',tasks[index]?.id);
 const input=$('#taskText'),list=$('#list'),editing=tasks[index];
 function update(){save('tasks',tasks);count();todo()}
 if(editing)input.value=editing.text;
 $('#newTask').onsubmit=e=>{
  e.preventDefault();const text=input.value.trim();if(!text)return;
  const entry=tasks.find(x=>x.id===editing?.id);
  if(entry)entry.text=text;else tasks.push({text,id:crypto.randomUUID()});
  update();notify(t('Task saved','Tehtävä tallennettu'));
 };
 if(!tasks.length)list.innerHTML='<p>'+t('Your tasks stay on this device.','Tehtävät säilyvät tällä laitteella.')+'</p>';
 tasks.forEach(({text,id,done,pin},i)=>{
  const row=document.createElement('div');row.dataset.key=id;row.className='row task'+(done?' done':'');
  row.innerHTML=grab()+'<input aria-label="'+t('Complete Task','Merkitse tehdyksi')+'" type="checkbox" '+(done?'checked':'')+'><div class="taskCopy"><span>'+linked(text)+'</span></div>'+rowButton('pen',t('Edit','Muokkaa'))+rowButton('thumbtack',pin?t('Unpin','Irrota'):t('Pin','Kiinnitä'))+rowButton('trash',t('Delete','Poista'));
  const [,edit,pinner,remove]=row.querySelectorAll('button');
  row.querySelector('input').onchange=()=>{tasks[i].done=!done;update()};
  edit.onclick=()=>todo(i);pinner.classList.toggle('on',!!pin);
  pinner.onclick=()=>{const task=tasks.splice(i,1)[0];task.pin=!pin;tasks.splice(pin?tasks.length:0,0,task);update()};
  remove.onclick=()=>{const removed=tasks.splice(i,1)[0];update();notify(t('Task deleted','Tehtävä poistettu'),false,()=>{tasks.splice(i,0,removed);update()})};
  list.append(row);
 });
 sortable(list,(a,b)=>{reorder(tasks,a,b);update();notify(t('Task order saved','Järjestys tallennettu'))});
 input.focus();
}
$('#notes').onclick=openNotes;

window.addEventListener('storage',e=>{if(e.key==='notes')drawPins();if(e.key==='notes'&&$('#modal').open)$('#savedNotes')?.onrefresh()});
function togglePin(id){
 const list=read('notes',[]),item=list.find(n=>n.id===id);
 if(!item)return;
 item.pin=!item.pin;if(!item.pin)delete item.position;save('notes',list);drawPins();
 notify(item.pin?t('Pinned to dashboard','Kiinnitetty etusivulle'):t('Unpinned','Kiinnitys poistettu'));
}
function confirmPinDelete(note){
 panel(t('Delete Note?','Poistetaanko muistiinpano?'),
  '<div id="deletePin"><b>'+esc(note.title||t('Note','Muistiinpano'))+'</b><p>'+esc(note.text.slice(0,180))+'</p>'+
  '<p>'+t('This removes the note from the dashboard and Notes.','Muistiinpano poistetaan etusivulta ja muistiinpanoista.')+'</p>'+
  '<div class="row"><button id="keepPin">'+t('Cancel','Peruuta')+'</button><button class="gold" id="confirmDelete">'+svg('trash',14)+t('Delete','Poista')+'</button></div></div>');
 $('#keepPin').onclick=closePanel;
 $('#keepPin').focus();
 $('#confirmDelete').onclick=()=>{
  const items=read('notes',[]),i=items.findIndex(v=>v.id===note.id);
  if(i<0){closePanel();drawPins();return}
  if(items[i].title!==note.title||items[i].text!==note.text)return confirmPinDelete(items[i]);
  const [removed]=items.splice(i,1);
  save('notes',items);closePanel();drawPins();
  notify(t('Note deleted','Muistiinpano poistettu'),false,()=>{
   const current=read('notes',[]);
   if(!current.some(v=>v.id===removed.id)){
    current.splice(i,0,removed);save('notes',current);drawPins();
   }
  });
 };
}
function drawPins(){
 const area=$('#stickies'),pins=read('notes',[]).filter(n=>n.pin);
 const floating=$('#placedPins');
 area.hidden=prefs.showPins===false||!pins.some(n=>!n.position);area.replaceChildren();floating.replaceChildren();
 for(const n of pins){
  const card=document.createElement('article');
  card.innerHTML='<div>'+rowButton('thumbtack',t('Unpin','Irrota'))+'<button class="pinTitle">'+esc(n.title||t('Note','Muistiinpano'))+'</button>'+rowButton('pen',t('Edit Here','Muokkaa tässä'))+rowButton('copy',t('Copy','Kopioi'))+'</div><p>'+noteMarkup(n.text)+'</p>';
  const [unpin,edit,inline,copy]=card.querySelectorAll('button');
  const fold=document.createElement('button');
  fold.className='foldPin';fold.innerHTML=svg('chevron-down',13);
  function setFolded(collapsed){
   card.classList.toggle('folded',collapsed);
   fold.setAttribute('aria-expanded',String(!collapsed));
   fold.dataset.tip=collapsed?t('Expand Note','Laajenna muistiinpano'):t('Collapse Note','Pienennä muistiinpano');
   fold.setAttribute('aria-label',fold.dataset.tip);
  }
  fold.onclick=()=>{
   const items=read('notes',[]),item=items.find(v=>v.id===n.id);
   if(!item)return;
   item.collapsed=!item.collapsed;save('notes',items);setFolded(item.collapsed);
  };
  copy.insertAdjacentHTML('afterend',rowButton('trash',t('Delete Note','Poista muistiinpano')));
  const remove=copy.nextElementSibling;
  remove.className='deletePin';remove.onclick=()=>confirmPinDelete(n);
  remove.after(fold);setFolded(!!n.collapsed);
  unpin.onclick=()=>togglePin(n.id);edit.onclick=()=>compose(n);inline.onclick=()=>editPin(card,n);copy.onclick=()=>copyText(noteClipboard(n.text));
  const corner=document.createElement('span');
  corner.className='pinResize';corner.dataset.tip=t('Drag to resize','Muuta kokoa vetämällä');
  card.append(corner);card.tabIndex=0;
  card.setAttribute('aria-label',t('Pinned Note','Kiinnitetty muistiinpano')+' · '+(n.title||n.text.slice(0,40)));
  (n.position?floating:area).append(card);
  movePin(card,n);
 }
}
function editPin(card,note){
 card.onpointerdown=card.ondblclick=card.onkeydown=null;
 card.classList.remove('folded');card.classList.add('editingPin');
 card.innerHTML='<div><input maxlength="160" class="inlineTitle" aria-label="'+t('Title','Otsikko')+'" placeholder="'+t('Title','Otsikko')+'">'+rowButton('list-check',t('List','Lista'))+rowButton('check',t('Done','Valmis'))+'</div><textarea aria-label="'+t('Note','Muistiinpano')+'"></textarea>';
 const title=card.querySelector('input'),body=card.querySelector('textarea');
 title.value=note.title||'';body.value=noteBullets(note.text);
 let previous=note;
 function persist(){
  if(!body.value.trim()){body.setCustomValidity(t('Enter some text','Kirjoita tekstiä'));return false}
  body.setCustomValidity('');
  const items=read('notes',[]),i=items.findIndex(n=>n.id===previous.id);
  const same=i>=0&&items[i].text===previous.text&&items[i].title===previous.title;
  const next={...(same?items[i]:{id:crypto.randomUUID(),pin:true}),title:title.value.trim(),text:body.value};
  if(same)items[i]=next;else items.unshift(next);
  try{save('notes',items);previous=next;return true}
  catch{notify(t('Storage full · Not saved','Tallennustila täynnä · Ei tallennettu'),true);return false}
 }
 function done(){
  if(!body.value.trim()){body.reportValidity();return}
  drawPins();
 }
 title.oninput=body.oninput=persist;
 const [listButton,doneButton]=card.querySelectorAll('button');
 listButton.className='pinList';
 const sync=bindList(body,listButton,done);
 doneButton.onclick=done;
 card.onkeydown=e=>{
  if(e.key==='Escape'||(e.key==='Enter'&&(e.ctrlKey||e.metaKey||e.target===title))){
   e.preventDefault();done();return;
  }
 };
 body.focus();body.setSelectionRange(body.value.length,body.value.length);sync();
}
function movePin(card,note){
 const floating=$('#placedPins');
 function saveAt(position){
  const items=read('notes',[]),item=items.find(n=>n.id===note.id);
  if(!item)return;
  if(position)item.position=position;else delete item.position;
  save('notes',items);drawPins();
 }
 function place({x,y,width,height}){
  if(width){card.style.width=width+'px';card.style.height=height+'px'}
  card.style.left=(x*100)+'%';card.style.top=(y*100)+'%';
  card.style.transform='translate('+(-100*x)+'%,'+(-100*y)+'%)';
 }
 if(note.position)place(note.position);
 function update(box,dx,dy,resizing){
  const width=Math.min(Math.max(200,box.width+(resizing?dx:0)),innerWidth-(resizing?box.left:0));
  const height=card.classList.contains('folded')?box.height:Math.min(Math.max(96,box.height+(resizing?dy:0)),innerHeight-(resizing?box.top:0));
  const x=clamp((box.left+(resizing?0:dx))/Math.max(1,innerWidth-width));
  const y=clamp((box.top+(resizing?0:dy))/Math.max(1,innerHeight-height));
  const position={x,y,width:Math.round(width/uiScale()),height:Math.round(height/uiScale())};
  if(card.classList.contains('folded')){
   position.height=note.position?.height??180;
  }
  place(position);return position;
 }
 card.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  const box=card.getBoundingClientRect(),resizing=!!e.target.closest('.pinResize');
  let next;
  const listen=new AbortController(),opts={signal:listen.signal};
  function move(ev){
   if(ev.pointerId!==e.pointerId)return;
   const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY;
   if(!next){
    if(Math.hypot(dx,dy)<4)return;
    floating.append(card);card.classList.add('pinMoving');
    card.setPointerCapture(e.pointerId);
   }
   next=update(box,dx,dy,resizing);
  }
  function finish(ev){
   if(ev.pointerId!=null&&ev.pointerId!==e.pointerId)return;
   listen.abort();
   if(next){if(ev.type==='pointerup')saveAt(next);else drawPins()}
  }
  window.addEventListener('pointermove',move,opts);
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,finish,opts);
 };
 card.ondblclick=e=>{if(!e.target.closest('button,a'))saveAt(null)};
 card.onkeydown=e=>{
  if(e.target!==card)return;
  if(e.key==='Home'){e.preventDefault();saveAt(null);return}
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!delta)return;
  e.preventDefault();
  saveAt(update(card.getBoundingClientRect(),delta[0]*20,delta[1]*20,e.shiftKey));
  const index=read('notes',[]).filter(n=>n.pin&&n.position).findIndex(n=>n.id===note.id);
  floating.children[index]?.focus({preventScroll:true});
 };
}
render();
checkRelease();
