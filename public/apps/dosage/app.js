import {hero,cover,scene} from './art.js';
import {topics,topic,groups} from './topics.js';
import {startArticle,startChoices} from './activities.js';
import {setupMusic,musicButton} from './music.js';

const $=s=>document.querySelector(s);
const icons={
 moon:'<path d="M20.8 14a9.2 9.2 0 0 1-10.9-11A9.2 9.2 0 1 0 20.8 14Z"/><path d="M17.5 3.5v5M15 6h5"/>',
 sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 1.5v2.2m0 16.6v2.2M1.5 12h2.2m16.6 0h2.2M4.6 4.6l1.6 1.6m11.6 11.6 1.6 1.6M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
 quiz:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3h.01"/>',
 article:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 scenario:'<path d="M4 4h16q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 1-2ZM8 9h9m-9 4h6"/>',
 Library:'<path d="M4 4v16m5-16v16M14 5l6 14"/>',
 Saved:'<path d="M6 3h12q1 0 1 1v17l-7-4.5L5 21V4q0-1 1-1Z"/>',
 History:'<path d="M3 11a9 9 0 1 1 2.3 7M3 5v6h6m3-4v5l3 2"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
 grid:[3,14].map(x=>[3,14].map(y=>`<rect x="${x}" y="${y}" width="7" height="7" rx="1.5"/>`).join('')).join(''),
 list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 slides:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M2 7v10M22 7v10"/>',
 star:'<path d="M10 2q1 9 9 10-8 1-9 10-1-9-9-10Q9 11 10 2Z" fill="currentColor"/><path d="M19 2v6m-3-3h6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',up:'<path d="m5 15 7-7 7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',play:'<path d="M6 4v16l14-8Z"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
};
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[name]}</svg>`;
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('dosage.'+key))??def}catch{return def}};
const write=(key,val)=>{try{localStorage.setItem('dosage.'+key,JSON.stringify(val))}catch{}};
const deviceTheme=matchMedia('(prefers-color-scheme: dark)');
let themePreference=read('theme',null);
function themeButton(){
 const dark=document.documentElement.dataset.theme==='dark';
 const action=dark?'Switch to light theme':'Switch to dark theme';
 return `<button type="button" class="round themeSwitch" data-theme-switch="toggle" title="${action}" aria-label="${action}">${icon(dark?'sun':'moon',21)}</button>`;
}
function applyTheme(){
 const dark=themePreference==='dark'||(themePreference!=='light'&&deviceTheme.matches);
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('meta[name="theme-color"]').setAttribute('content',dark?'#121521':'#fdfbf7');
 $('#libraryTheme').innerHTML=themeButton();
 const inLesson=$('#readerTheme');
 if(inLesson)inLesson.innerHTML=themeButton();
}
deviceTheme.onchange=applyTheme;
applyTheme();
const saved=read('saved',[]), progress=read('progress',{});
const reader=$('#reader'), query=$('#query'), find=$('#find'), feature=$('#feature');
let page='Library', category=groups[0], layout=read('layout','grid'), toastTimer;
let reading=null,index=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(msg){
 clearTimeout(toastTimer);
 $('#toast').textContent=msg;
 $('#toast').classList.add('show');
 toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1500);
}
const saveButton=id=>`<button class="save round" data-save="${id}" aria-pressed="${saved.includes(id)}" aria-label="Save ${topic(id).title}">${icon('Saved',19)}</button>`;
const formatNames={all:'All formats',quiz:'Quiz',article:'One-pager',scenario:'Scenario',slides:'Slides'};
let format='all';
function meta(t){
 const type=t.format||'slides';
 const title=t.format?formatNames[type]:t.slides.length+' slides';
 const minutes=t.minutes??(t.slides.length>5?2:1);
 return `<span class="meta">${icon(type,16)} ${title} <i></i> ${icon('time',16)} ${minutes} min</span>`;
}
function setFormat(value){
 format=value;
 $('#format').value=value;
 $('#formatLabel').textContent=formatNames[value];
}
$('#format').onchange=e=>{setFormat(e.target.value);renderTopics()};
function action(t){
 const p=progress[t.id];
 return p?.done?'Review':p?.index?'Continue':'Start learning';
}
// Before badges, progress was the only evidence that a topic had been opened.
function viewsFor(id){
 const record=progress[id];
 return record?.views ?? (record ? 1 : 0);
}
function viewBadge(id){
 const count=viewsFor(id);
 if(!count)return '';
 const label=count===1?'Viewed once':count===2?'Viewed twice':'Viewed more than twice';
 const mark=count>2?'2+':icon('check',15)+(count===2?icon('check',15):'');
 return `<span class="viewBadge" role="img" aria-label="${label}" title="${label}">${mark}</span>`;
}
function card(t){
 const record=progress[t.id];
 return `<article style="--tint:${t.color}">
 <button class="card" data-read="${t.id}"><span class="art${t.mark?' plot':''}">${cover(t.id)}</span>
 <span class="caption"><span class="topicLine"><span class="category">${t.group}</span>${viewBadge(t.id)}</span><strong>${t.title}</strong>${meta(t)}</span>
 ${record?`<span class="track" style="width:${record.done?100:100*(record.ratio??((record.index+1)/t.slides.length))}%"></span>`:''}
 </button>${saveButton(t.id)}</article>`;
}
function render(){
 $('nav').innerHTML=['Library','Saved','History'].map(n=>`<button data-go="${n}" ${page===n?'aria-current="page"':''}>${icon(n,21)}${n}</button>`).join('');
 $('.layout').innerHTML=['grid','list'].map(n=>`<button data-layout="${n}" aria-label="${n} view" aria-pressed="${layout===n}">${icon(n,18)}</button>`).join('');
 $('h1').textContent=!find.hidden?'Search results':page==='Library'?'Explore topics':page==='Saved'?'Saved topics':'History';
 const rag=topic('rag');
 if(page==='Library'&&find.hidden)feature.innerHTML=`<button class="hero" data-read="rag">
 <span class="intro"><span class="eyebrow">${icon('star',17)} Featured topic ${viewBadge(rag.id)}</span>
 <strong>Building RAG</strong><span class="sub">How AI finds the right information before it answers.</span>
 <span class="start"><span class="cta">${action(rag)} ${icon('arrow')}</span>${meta(rag)}</span></span>
 <span class="hero-art">${hero()}</span></button>`;
 $('.filters').hidden=page!=='Library'&&find.hidden;
 $('.filters').innerHTML=groups.map(n=>`<button data-filter="${n}" aria-pressed="${category===n}">${n}</button>`).join('');
 renderTopics();
}
function renderTopics(){
 feature.hidden=page!=='Library'||!find.hidden||format!=='all'||category!==groups[0];
 const term=query.value.trim().toLowerCase();
 let list=topics.filter(t=>(category===groups[0]||t.group===category)&&
   (format==='all'||format===(t.format||'slides'))&&
   [t.title,t.group,formatNames[t.format||'slides'],t.keywords,t.mark,t.caption,t.answer,...(t.slides||[]).flat()].join(' ').toLowerCase().includes(term));
 if(find.hidden&&page==='Saved')list=list.filter(t=>saved.includes(t.id));
 if(find.hidden&&page==='History')list=list.filter(t=>progress[t.id]).sort((a,b)=>progress[b.id].time-progress[a.id].time);
 $('#topics').className=layout;
 const empty=!find.hidden||format!=='all'||category!==groups[0]?'No matches. Try another subject or format.':page==='Saved'?'Tap a bookmark to save a topic here.':'Open a topic to start your history.';
 $('#topics').innerHTML=list.map(card).join('')||`<div class="empty"><img src="/apps/dosage/dose.svg" alt="" width="56"><p>${empty}</p><button class="cta" data-go="Library">Browse library</button></div>`;
}
function navigate(to){
 page=to; query.value=''; category=groups[0]; find.hidden=true; setFormat('all');render();
 $('.filters').scrollLeft=0;
 window.scrollTo(0,0);
}
function toggleSave(id){
 const was=saved.includes(id);
 if(was)saved.splice(saved.indexOf(id),1);else saved.unshift(id);
 write('saved',saved);
 document.querySelectorAll('[data-save="'+id+'"]').forEach(el=>el.setAttribute('aria-pressed',String(!was)));
 if(!reader.open){
  if(page==='Saved'&&find.hidden)renderTopics();
  toast(was?'Removed from saved':'Topic saved');
 }
}
function pause(){
 reader.classList.toggle('paused',paused);
 $('#pause').innerHTML=icon(paused?'play':'pause',17);
 $('#pause').setAttribute('aria-label',paused?'Play animations':'Pause animations');
}
function showSlide(n){
 index=n;
 const last=index===reading.slides.length-1;
 reader.querySelectorAll('.slide').forEach((s,k)=>s.classList.toggle('current',k===index));
 reader.querySelectorAll('.meter span').forEach((s,k)=>s.classList.toggle('filled',k<=index));
 $('#count').textContent=(index+1)+' / '+reading.slides.length;
 $('#prev').disabled=!index;
 $('#next').innerHTML=last?'Finish '+icon('check'):(!index?'Swipe up':'Next')+icon('up');
 recordProgress(reading.id,{index,done:!!progress[reading.id]?.done});
}
function recordProgress(id,state){
 progress[id]={...state,views:progress[id].views,time:Date.now()};
 write('progress',progress);
}
function openTopic(t,restoring){
 const previous=progress[t.id];
 const views=viewsFor(t.id);
 progress[t.id]={...previous,views:restoring&&views ? views : views+1};
 reading=t;
 reader.setAttribute('aria-label',t.title);
 const header=`<div class="readerTop"><button id="back" class="round" aria-label="Close lesson">${icon('close',23)}</button>
 <strong>${t.title}</strong><span id="readerTheme">${themeButton()}</span>${musicButton()}${t.format||t.mark?'':'<button class="round" id="pause"></button>'}${saveButton(t.id)}</div>`;
 if(t.format){
  reader.innerHTML=header+`<progress id="activityMeter" max="1" value="0" aria-label="Activity progress"></progress>
   <div id="activity" class="${t.format}" tabindex="0"></div><div id="activityFooter" class="readerBottom"></div>`;
  reader.showModal();
  $('#back').onclick=exit;
  const startActivity=t.format==='article'?startArticle:startChoices;
  startActivity(t,previous,state=>recordProgress(t.id,state),exit);
  return;
 }
 const start=progress[t.id]?.done?0:Math.min(progress[t.id]?.index||0,t.slides.length-1);
 reader.innerHTML=header+`<div class="meter">${t.slides.map(()=>'<span></span>').join('')}</div>
 <div id="feed" tabindex="0" aria-label="Swipe up for the next idea">
 ${t.slides.map(([title,text],i)=>`<section class="slide${t.mark?' interview':''}">
 <div class="slideInner"><div class="scene" style="--tint:${[t.color,'#ded8ff','#c7efde','#ffe9a8','#cbe7ff','#ffdfc6'][i]}">${scene(t.id,i)}</div>
 <div class="kicker"><img src="/apps/dosage/dose.svg" alt="">${t.group} <span>·</span> Idea ${i+1}</div><h2>${title}</h2><p>${text}</p>
 ${t.answer&&i===2?`<details class="modelAnswer"><summary>Reveal sample answer</summary>${t.answer}</details>`:''}
 ${t.id==='rag'&&i===5?'<details><summary>Check the example policy</summary>Store handbook · Returns<br>“Return unworn shoes within 30 days.”</details>':''}</div></section>`).join('')}</div>
 <div class="readerBottom"><button class="round" id="prev" aria-label="Previous idea">${icon('down')}</button><span id="count" aria-live="polite"></span><button id="next" class="cta"></button></div>`;
 if(!t.mark)pause();
 reader.showModal();
 const feed=$('#feed');
 showSlide(start);
 feed.scrollTop=feed.clientHeight*start;
 feed.onscroll=()=>{
  if(!reading||!feed.clientHeight)return;
  const n=Math.max(0,Math.min(t.slides.length-1,Math.round(feed.scrollTop/feed.clientHeight)));
  if(n!==index)showSlide(n);
 };
 $('#back').onclick=exit;
 if(!t.mark)$('#pause').onclick=()=>{paused=!paused;pause()};
 $('#next').onclick=()=>move(1);
 $('#prev').onclick=()=>move(-1);
}
function move(step){
 if(index+step===reading.slides.length){
  progress[reading.id].done=true; write('progress',progress); exit(); return;
 }
 const feed=$('#feed');
 feed.scrollTo({top:feed.clientHeight*(index+step),behavior:paused?'instant':'smooth'});
}
function exit(){history.back()}
reader.oncancel=e=>{e.preventDefault();exit()};
reader.onkeydown=e=>{
 if(reading?.format)return;
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){
  e.preventDefault();
  if(!e.repeat)move(e.key.endsWith('Down')?1:-1);
 }
};
function route(restoring=false){
 const t=topic(location.hash.slice(1));
 if(t){
  if(!reader.open||reading?.id!==t.id)openTopic(t,restoring);
  return;
 }
 if(reader.open){
  const done=progress[reading.id].done;
  reading=null; reader.close(); render();
  if(done)toast('Lesson complete');
 }
}
window.onpopstate=()=>route();
document.addEventListener('click',e=>{
 const el=e.target.closest('button');
 if(!el)return;
 const d=el.dataset;
 if(d.themeSwitch){
  themePreference=document.documentElement.dataset.theme==='dark'?'light':'dark';
  write('theme',themePreference);
  const holder=el.parentElement;
  applyTheme();
  holder?.querySelector('button')?.focus({preventScroll:true});
 }
 if(d.music)toggleMusic();
 if(d.go)navigate(d.go);
 if(d.filter){category=d.filter;$('.filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));renderTopics()}
 if(d.layout){layout=d.layout;write('layout',layout);render()}
 if(d.save)toggleSave(d.save);
 if(d.read){history.pushState({},'', '#'+d.read);route()}
});
const toggleMusic=setupMusic();
$('#search').innerHTML=icon('search',23);
$('#search').onclick=()=>{
 find.hidden=false;category=groups[0];setFormat('all');render();window.scrollTo(0,0);query.focus();
};
$('#cancel').onclick=()=>navigate(page);
query.oninput=renderTopics;
query.onkeydown=e=>{if(e.key==='Escape')navigate(page)};
render();
if(topic(location.hash.slice(1))){
 const hash=location.hash;
 history.replaceState({},'',location.href.split('#')[0]);
 history.pushState({},'',hash);
 route(performance.getEntriesByType('navigation')[0]?.type==='reload');
}
if(location.hostname==='127.0.0.1'){
 fetch('/phone.json').then(r=>r.json()).then(({phone,grid})=>{
  if(!phone)return;
  const btn=$('#phone');
  btn.hidden=false;btn.insertAdjacentHTML('afterbegin',icon('phone',18));
  btn.onclick=()=>{
   const dialog=$('#connect');
   const code=grid?`<svg class="qr" viewBox="-4 -4 ${grid.length+8} ${grid.length+8}" shape-rendering="crispEdges">${grid.map((row,y)=>row.map((v,x)=>v?`<rect x="${x}" y="${y}" width="1" height="1"/>`:'').join('')).join('')}</svg>`:'';
   dialog.innerHTML=`<form method="dialog"><button class="round" aria-label="Close">${icon('close')}</button></form><h2>Open on phone</h2><p>Connect to the same Wi-Fi, then ${code?'scan the code or ':''}open the address below.</p>${code}<a href="${phone}">${phone}</a>`;
   dialog.showModal();
  };
 }).catch(()=>{});
}
