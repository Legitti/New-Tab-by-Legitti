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
  $('#notes').title='Storage full. Free space and reload to move task notes.';
 }
}
migrateNotes();

function openNotes(){
 panel('Notes','<form id="noteForm"><textarea id="noteText" rows="4" placeholder="Type or paste text here…" aria-label="Note text" required></textarea>'+
  '<div class="row"><button id="pasteNote" type="button">'+svg('paste',15)+'Paste</button><button type="button" id="cancelNote" hidden>Cancel</button><button class="gold" title="Ctrl or Command + Enter">'+svg('plus',14)+'Save Note</button></div></form>'+
  '<div id="noteStatus" role="status"></div><div id="savedNotes"></div>');
 const input=$('#noteText'),form=$('#noteForm'),status=$('#noteStatus'),list=$('#savedNotes');
 let editing=null;
 const message=text=>status.textContent=text;
 function reset(){
  editing=null;input.value='';$('#cancelNote').hidden=true;
  form.querySelector('.gold').innerHTML=svg('plus',14)+'Save Note';
  input.focus();
 }
 function storeNotes(items){
  try{save('notes',items)}catch{message('Storage full. Free up space before saving.');return false}
  refresh();return true;
 }
 function refresh(){
  const notes=read('notes',[]);
  list.replaceChildren();
  if(!notes.length)list.innerHTML='<p>Saved notes stay in this browser profile.</p>';
  for(const item of notes){
   const card=document.createElement('article');
   card.className='noteCard';
   card.innerHTML='<div class="noteActions"><b></b><button aria-label="Copy note" title="Copy">'+svg('copy',15)+'</button><button aria-label="Edit note" title="Edit">'+svg('pen',14)+'</button><button aria-label="Delete note" title="Delete">'+svg('trash',14)+'</button></div><div class="noteBody"></div>';
   card.querySelector('b').textContent=item.title||'';
   card.querySelector('.noteBody').textContent=item.text;
   const [copy,edit,remove]=card.querySelectorAll('button');
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(item.text);message('Copied to clipboard.')}
    catch{
     const range=document.createRange();range.selectNodeContents(card.querySelector('.noteBody'));
     const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
     message('Press Ctrl+C or Command+C to copy.');
    }
   };
   edit.onclick=()=>{
    if(input.value.trim()&&(!editing||editing.text!==input.value)){message('Save your current note first.');return}
    editing=item;input.value=item.text;
    $('#cancelNote').hidden=false;form.querySelector('.gold').innerHTML=svg('check',14)+'Update';
    message('');input.focus();$('#modal').scrollTop=0;
   };
   remove.onclick=()=>{
    const notes=read('notes',[]),i=notes.findIndex(n=>n.id===item.id);
    if(i<0||!storeNotes(notes.filter(n=>n.id!==item.id)))return;
    if(editing?.id===item.id)reset();
    message('Note deleted. ');
    const undo=document.createElement('button');undo.textContent='Undo';
    undo.onclick=()=>{
     const now=read('notes',[]);
     if(!now.some(n=>n.id===item.id))now.splice(i,0,notes[i]);
     if(storeNotes(now))message('Note restored.');
    };
    status.append(undo);
   };
   list.append(card);
  }
 }
 $('#cancelNote').onclick=()=>{reset();message('')};
 $('#pasteNote').onclick=async()=>{
  input.focus();
  try{
   const text=await navigator.clipboard.readText();
   if(!input.isConnected||!$('#modal').open)return;
   if(!text)return message('No text on the clipboard.');
   input.setRangeText(text,input.selectionStart,input.selectionEnd,'end');
   message('');
  }catch{message('Press Ctrl+V or Command+V to paste.')}
 };
 input.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();form.requestSubmit()}
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const text=input.value;if(!text.trim())return message('Enter some text first.');
  const notes=read('notes',[]);
  const i=editing?notes.findIndex(n=>n.id===editing.id):-1;
  if(i>=0&&notes[i].text===editing.text)notes.splice(i,1);
  else editing=null;
  notes.unshift({...editing,id:editing?.id||crypto.randomUUID(),text});
  if(storeNotes(notes)){message(editing?'Note updated.':'Note saved.');reset()}
 };
 list.onrefresh=refresh;
 refresh();input.focus();
}
$('#notes').onclick=openNotes;
window.addEventListener('storage',e=>{if(e.key==='notes'&&$('#modal').open)$('#savedNotes')?.onrefresh()});
