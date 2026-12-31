// One player lives outside the lesson dialog, so navigation never interrupts it.
let musicState='idle';
const musicLabels={idle:'Play study music',loading:'Cancel music loading',playing:'Pause study music',paused:'Resume study music'};
export function musicButton(){
 const label=musicLabels[musicState];
 return `<button type="button" class="round music" title="${label} · Hold for options" aria-label="${label}" data-state="${musicState}" data-music="toggle">
 <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
 <g class="note"><path d="M9 17V6l12-3v12M9 10l12-3"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/></g>
 <g class="bars" stroke-width="3"><path d="M6 6v12"/><path d="M12 3v18"/><path d="M18 6v12"/></g>
 <path class="spinner" d="M12 3a9 9 0 1 1-9 9"/></svg></button>`;
}
export function setupMusic(){
 document.querySelector('#libraryMusic').innerHTML=musicButton();
 const audio=document.querySelector('#studyAudio');
 const panel=document.querySelector('#musicHelp');
 const pick=document.querySelector('#pickAudio');
 const bundled=audio.src;
 let localUrl,request=0;
 function update(state){
  musicState=state;
  for(const button of document.querySelectorAll('[data-music]')){
   button.dataset.state=state;
   button.setAttribute('aria-label',musicLabels[state]);
   button.title=musicLabels[state]+' · Hold for options';
  }
 }
 function options(message){
  document.querySelector('#musicMessage').textContent=message;
  if(!panel.open)panel.showModal();
 }
 document.addEventListener('contextmenu',event=>{
  if(!event.target.closest('[data-music]'))return;
  event.preventDefault();
  options('Tap the music button to play or pause. Your music loops across lessons.');
 });
 function failed(){
  if(musicState==='idle'||musicState==='paused')return;
  ++request;
  update('idle');
  options('Music could not start. Try again or choose an audio file on this device.');
 }
 audio.onplaying=()=>{if(!audio.paused)update('playing')};
 audio.onwaiting=()=>{if(!audio.paused)update('loading')};
 audio.onpause=()=>{if(audio.paused&&musicState!=='idle')update('paused')};
 audio.onerror=failed;
 function play(){
  const current=++request;
  update('loading');
  if(audio.error)audio.load();
  // Call synchronously during the tap so mobile browsers permit playback.
  audio.play().then(()=>{
   if(current===request&&!audio.paused)update('playing');
  }).catch(()=>{if(current===request)failed()});
 }
 function switchTrack(file){
  panel.close();
  audio.pause();
  if(localUrl)URL.revokeObjectURL(localUrl);
  localUrl=file?URL.createObjectURL(file):null;
  audio.src=localUrl||bundled;
  audio.volume=file ? 0.2 : 1;
  pick.value='';
  play();
 }
 document.querySelector('#retryMusic').onclick=()=>switchTrack(null);
 pick.onchange=()=>{if(pick.files[0])switchTrack(pick.files[0])};
 return ()=>{
  if(musicState==='playing'||musicState==='loading'){
   ++request;
   audio.pause();
   update('paused');
  }else play();
 };
}
