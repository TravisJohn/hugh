(() => {
  'use strict';
  const KEY='mathlab-backprop-stories-v1';
  const blank=()=>({story:0,view:'story',answers:{},notation:{},note:'',rating:'',review:false});
  let state=blank(),storageAvailable=true;
  try { const saved=JSON.parse(localStorage.getItem(KEY)); if(saved&&typeof saved==='object') state={...state,...saved}; }catch{storageAvailable=false;}
  if(!Number.isInteger(state.story)||state.story<0||state.story>=STORIES.length)state.story=0;
  if(!['story','question','problem','reflection'].includes(state.view))state.view='story';
  if(!state.answers||typeof state.answers!=='object')state.answers={};
  if(!state.notation||typeof state.notation!=='object')state.notation={};
  const app=document.getElementById('app');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageAvailable=false;}document.getElementById('storage-note').textContent=storageAvailable?'Your place and notes stay in this browser.':'Saving is unavailable. You can still read and explore.';};
  const button=(label,action,cls='quiet',extra='')=>`<button type="button" class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
  function navigation(){return `<details class="navigation"><summary>Choose a chapter</summary>${STORIES.map((s,i)=>button(`${i+1}. ${s.name}`,'chapter','',`data-index="${i}" aria-current="${state.story===i}"`)).join('')}${button('Review the experiment','reflection')}</details>`;}
  function actions(previous,next,nextAction){return `<div class="actions">${button(previous,'back')}${button(next,nextAction,'primary')}</div>`;}
  function render(focus=true){
    const s=STORIES[state.story];
    if(state.view==='reflection'){renderReflection(focus);return;}
    const tabs=[['story','The story'],['question','The question'],['problem','The problem']];
    let html=`<p class="eyebrow">Chapter ${state.story+1} of 3 · ${s.name}</p><nav class="stages" aria-label="Chapter views">${tabs.map(([v,l])=>`<button type="button" class="stage" data-action="view" data-view="${v}" ${v===state.view?'aria-current="step"':''}>${l}</button>`).join('')}</nav>`;
    if(state.view==='story'){
      html+=`<h1 tabindex="-1">${s.title}</h1><div class="prose">${s.story.map(p=>`<p>${p}</p>`).join('')}</div><p class="closing">${s.closing}</p>`;
      html+=actions(state.story===0?'About this experiment':'Previous chapter','Find the question','question');
    }else if(state.view==='question'){
      const answer=state.answers[state.story], selected=Number.isInteger(answer)&&answer>=0&&answer<s.choices.length;
      html+=`<h1 tabindex="-1">${s.question}</h1><p class="prose">${s.context}</p><p class="small optional" id="choice-help">Try an answer, or continue to the problem statement. There is no score.</p><div class="choices" role="group" aria-label="Try the question" aria-describedby="choice-help">${s.choices.map((c,i)=>`<label class="choice"><input type="radio" name="answer" value="${i}" ${selected&&answer===i?'checked':''}><span>${c[0]}</span></label>`).join('')}</div><div id="answer-feedback" aria-live="polite">${selected?feedback(s,answer):''}</div>`;
      html+=actions('Back to the story','See the problem statement','problem');
    }else{
      html+=`<h1 tabindex="-1">The problem, in plain language.</h1>${[['What we know',s.given],['What we need to find',s.find],['The rule we will use',s.rule]].map(([l,p])=>`<section class="problem-section"><p class="label">${l}</p><p>${p}</p></section>`).join('')}`;
      html+=`<details class="detail"><summary>Work through the numbers</summary><p>${s.worked}</p><p>${s.why}</p></details><details class="detail" id="notation"><summary>Meet the notation, one piece at a time</summary><div id="notation-content">${notation(s)}</div></details><p class="bridge">${s.bridge}</p>`;
      html+=actions('Back to the question',state.story===2?'Reflect on this experiment':'Continue the story',state.story===2?'reflection':'next');
    }
    html+=navigation();app.innerHTML=html;save();if(focus)app.querySelector('h1')?.focus({preventScroll:true});
  }
  function feedback(s,i){return `<div class="feedback ${i===s.correct?'':'wrong'}"><p>${s.choices[i][1]}</p></div>`;}
  function notation(s){const i=Math.min(Math.max(Number(state.notation[state.story])||0,0),s.notation.length-1),n=s.notation[i];return `<div class="notation"><span class="progress-note">Piece ${i+1} of ${s.notation.length}</span><div class="math" aria-label="${esc(n[1].replace('Read: ',''))}">${esc(n[0])}</div><p class="read">${esc(n[1])}</p><p>${esc(n[2])}</p><div class="notation-controls">${button('Previous piece','symbol-back','',i===0?'disabled':'')}${button(i===s.notation.length-1?'Read from the start':'Next piece',i===s.notation.length-1?'symbol-start':'symbol-next')}</div></div>`;}
  function renderReflection(focus){
    app.innerHTML=`<p class="eyebrow">A moment to reflect</p><h1 tabindex="-1">Did the question make the maths easier to approach?</h1><p class="prose">You started with a wrong prediction. You found a measure of its error, followed a parameter’s influence, and connected local rates of change.</p><div class="definition"><strong>Backpropagation</strong> works backwards through a model’s calculations to compute derivatives of the loss with respect to its parameters.</div><p class="ending-note">We used one path in a deliberately small, linear model. Larger networks can have nonlinear functions and branching paths. This is a first encounter with the idea, rather than proof that you can yet calculate gradients independently.</p><form id="reflection-form"><label for="note">What feels clearer, or still feels uncomfortable?</label><textarea id="note" placeholder="For example: I understand why we work backwards, but the derivative notation still feels unfamiliar.">${esc(state.note)}</textarea><fieldset style="border:0;padding:0;margin:25px 0 0"><legend>Did the story give you a reason to care about the problem? <span class="small">Optional</span></legend><div class="review-options">${['Yes','Somewhat','Not yet'].map(r=>`<label><input type="radio" name="rating" value="${r}" ${state.rating===r?'checked':''}> ${r}</label>`).join('')}</div></fieldset><button class="primary" type="submit">Save my reflection</button><p class="save-status" id="save-status" role="status">${state.review?'Saved in this browser.':''}</p></form><p class="review-note">For this playtest, notice whether the story helps you state the problem in your own words. Enjoyment and familiarity alone do not establish mathematical understanding.</p><div class="actions">${button('Return to the last problem','last-problem')}${button('Read the story again','read-again')}</div>${navigation()}`;save();if(focus)app.querySelector('h1')?.focus({preventScroll:true});
  }
  app.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');if(!b)return;
    const action=b.dataset.action;
    if(action.startsWith('symbol-')){let i=Number(state.notation[state.story])||0;state.notation[state.story]=action==='symbol-start'?0:Math.min(3,Math.max(0,i+(action==='symbol-next'?1:-1)));save();document.getElementById('notation-content').innerHTML=notation(STORIES[state.story]);document.querySelector('.notation .math').setAttribute('tabindex','-1');document.querySelector('.notation .math').focus({preventScroll:true});return;}
    if(action==='view')state.view=b.dataset.view;
    if(action==='question'||action==='problem')state.view=action;
    if(action==='next'){state.story=Math.min(2,state.story+1);state.view='story';}
    if(action==='chapter'){state.story=Number(b.dataset.index);state.view='story';}
    if(action==='reflection')state.view='reflection';
    if(action==='last-problem'){state.story=2;state.view='problem';}
    if(action==='read-again'){state.story=0;state.view='story';}
    if(action==='back'){
      if(state.view==='question')state.view='story';
      else if(state.view==='problem')state.view='question';
      else if(state.story>0){state.story--;state.view='problem';}
      else {showAbout();return;}
    }
    render();window.scrollTo({top:0,behavior:'instant'});
  });
  app.addEventListener('change',e=>{
    if(e.target.name==='answer'){const i=Number(e.target.value);state.answers[state.story]=i;save();document.getElementById('answer-feedback').innerHTML=feedback(STORIES[state.story],i);}
    if(e.target.name==='rating'){state.rating=e.target.value;state.review=false;save();document.getElementById('save-status').textContent='';}
  });
  app.addEventListener('input',e=>{if(e.target.id==='note'){state.note=e.target.value;state.review=false;save();document.getElementById('save-status').textContent='';}});
  app.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='reflection-form'){state.review=true;save();document.getElementById('save-status').textContent=storageAvailable?'Saved in this browser. Nothing was sent.':'Saving is unavailable in this browser.';}});
  function showAbout(){app.innerHTML=`<p class="eyebrow">About this experiment</p><h1 tabindex="-1">A reason before a formula.</h1><p class="prose">This is a text-only experiment about the question behind backpropagation. Three short chapters use the same fictional delivery model.</p><p class="prose">Each chapter separates the situation, the question and the problem statement. You can read without answering. Numbers and notation are optional reveals.</p><p class="prose">The model has two adjustable multipliers. That is deliberately more structure than this simple linear prediction needs: it lets us follow an influence through several calculations before considering a larger network.</p><div class="actions">${button('Return to the story','read-again','primary')}</div>`;app.querySelector('h1').focus({preventScroll:true});}
  render(false);
})();
