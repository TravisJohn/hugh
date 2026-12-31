(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {loss,gradient,next,direction,change} = MathLabMath;
  const STORAGE = 'mathlab-gradient-v1';
  const initial = () => ({stage:0,x:3.6,rate:0.15,steps:0,history:[3.6],prediction:null,ready:false,feedback:'',observation:'One rule: each step looks at the slope here, then moves in the opposite direction.',complete:false,sandbox:false,reflection:{}});
  let s = initial(), busy = false, frame = 0, dragging = false, domain = 5;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE));
    if (saved && Number.isFinite(saved.x) && Math.abs(saved.x)<=10000 && saved.rate>=0.02 && saved.rate<=1.2 && Number.isInteger(saved.stage) && saved.stage>=0 && saved.stage<=3 && Number.isInteger(saved.steps) && saved.steps>=0 && saved.steps<=50 && Array.isArray(saved.history) && saved.history.length<=51 && saved.history.every(Number.isFinite)) s={...s,...saved};
  } catch {}
  const save = () => { try { localStorage.setItem(STORAGE, JSON.stringify(s)); } catch {} };
  const fmt = (n,places=2) => Math.abs(n)>9999 ? n.toExponential(2) : (Math.abs(n)<0.5*10**-places?0:n).toFixed(places);
  const stages=['Feel the slope','Try a bigger step','Find your rhythm','Reflect'];
  const svgNS='http://www.w3.org/2000/svg';
  function element(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;}
  function plotX(x){return 403+x/domain*345;}
  function plotY(x){return 325-loss(x)/(domain*domain*1.12)*300;}
  function draw(x=s.x){
    domain=Math.max(5,...s.history.map(v=>Math.abs(v)*1.14),Math.abs(x)*1.14);
    const grid=$('grid'); grid.replaceChildren();
    for(let i=0;i<=4;i++){
      const y=325-i*75;
      grid.append(element('line',{x1:58,y1:y,x2:748,y2:y,stroke:'#263b4b','stroke-width':1,'stroke-dasharray':i?'3 6':'0'}));
      const t=element('text',{x:45,y:y+4,fill:'#718b9d','font-size':12,'text-anchor':'end'});t.textContent=fmt(i/4*domain*domain*1.12,0);grid.append(t);
    }
    for(let i=-2;i<=2;i++){
      const x=403+i*172.5;grid.append(element('line',{x1:x,y1:25,x2:x,y2:325,stroke:'#213442','stroke-width':1,'stroke-dasharray':'3 6'}));
      if(i){const t=element('text',{x,y:347,fill:'#718b9d','font-size':12,'text-anchor':'middle'});t.textContent=fmt(i*domain/2,domain===5?1:0);grid.append(t);}
    }
    let d='';for(let i=0;i<=200;i++){const v=-domain+2*domain*i/200;d+=`${i?'L':'M'}${plotX(v).toFixed(2)},${plotY(v).toFixed(2)} `;}
    $('curve').setAttribute('d',d);$('curve-fill').setAttribute('d',`${d}L748,325 L58,325 Z`);
    const trail=$('trail');trail.replaceChildren();
    s.history.forEach((v,i)=>{
      if(i){trail.append(element('line',{x1:plotX(s.history[i-1]),y1:plotY(s.history[i-1]),x2:plotX(v),y2:plotY(v),stroke:'#ffb781','stroke-width':1.3,opacity:.25,'stroke-dasharray':'4 5'}));}
      trail.append(element('circle',{cx:plotX(v),cy:plotY(v),r:3.5,fill:'#ffb781',opacity:.25+.4*(i+1)/s.history.length}));
    });
    const px=plotX(x),py=plotY(x);
    for(const id of ['orb','orb-glow']){$(id).setAttribute('cx',px);$(id).setAttribute('cy',py);}
    $('drop-line').setAttribute('x1',px);$('drop-line').setAttribute('x2',px);$('drop-line').setAttribute('y1',py);$('drop-line').setAttribute('y2',325);
    const delta=domain*.16;
    const tangentY=v=>325-(loss(x)+gradient(x)*(v-x))/(domain*domain*1.12)*300;
    for(const [k,v] of Object.entries({x1:plotX(x-delta),x2:plotX(x+delta),y1:tangentY(x-delta),y2:tangentY(x+delta)}))$('tangent').setAttribute(k,v);
    $('tangent').style.display=$('show-slope').checked?'':'none';
    $('point-label').setAttribute('transform',`translate(${Math.max(60,Math.min(654,px-46))},${Math.max(5,py-47)})`);
    $('graph').setAttribute('aria-label',`Loss curve L(x) = x squared. Model at x ${fmt(s.x)}, loss ${fmt(loss(s.x),3)}. ${s.steps} steps taken.`);
  }
  function metrics(){
    $('loss-value').textContent=fmt(loss(s.x),3);$('position-value').textContent=fmt(s.x);$('step-value').textContent=s.steps;
    $('position').value=String(Math.max(-5,Math.min(5,s.x)));$('position-output').textContent=fmt(s.x);
    $('rate').value=s.rate;$('rate-value').textContent=fmt(s.rate);
    document.querySelectorAll('[data-rate]').forEach(b=>b.classList.toggle('active',Number(b.dataset.rate)===s.rate));
    const locked=s.stage>=2&&!s.sandbox;
    $('position').disabled=locked||busy;
    $('position-help').textContent=s.stage===3&&!s.sandbox?'Your final run. Finish the reflection to explore again.':locked?'Starting position is fixed for this challenge. Reset to try again.':'Moving the point starts a fresh experiment.';
    $('graph-hint').textContent=s.stage===3&&!s.sandbox?'Your successful run, one step at a time.':locked?'Challenge: let the steps do the moving.':'Drag the point to explore a different starting place';
    $('calculation').textContent=`Your next step: ${fmt(s.x)} − ${fmt(s.rate)} × ${fmt(gradient(s.x))} = ${fmt(next(s.x,s.rate))}`;
    $('stage-feedback').textContent=s.feedback;
    $('observation').querySelector('p').textContent=s.observation;
    $('continue').hidden=!(s.ready&&!s.sandbox) || (s.stage===3&&!s.complete);
    $('continue').textContent=['Explore the learning rate','Try the challenge','Reflect on your discovery','Keep experimenting'][s.stage];
    const needsPrediction=s.stage<2&&!s.ready&&!s.prediction;
    const finishedChallenge=locked&&(s.ready||s.steps>=8);
    const limit=Math.abs(next(s.x,s.rate))>10000||s.steps>=50;
    $('step').disabled=busy||needsPrediction||finishedChallenge||limit;
    $('rate').disabled=busy;
    document.querySelectorAll('[data-rate]').forEach(b=>b.disabled=busy);
    $('step-hint').textContent=needsPrediction?'Choose a prediction to unlock your first step.':finishedChallenge?(s.ready?'Target reached. Your discovery is ready.':'Eight steps used. Reset to try a new rate.'):limit?'Experiment limit reached. Reset to start again.':'Take one step. Notice what changes.';
    const badge=$('state-badge');badge.className='state-badge';
    if(loss(s.x)<.02){badge.textContent='In the target zone';badge.classList.add('success');}
    else if(s.steps>0){const c=change(s.history[s.history.length-2]??s.x,s.x);badge.textContent=c==='lower'?'Getting closer':c==='higher'?'Moving away':'Bouncing in place';badge.classList.add(c==='lower'?'success':'warn');}
    else{badge.textContent='Ready to explore';}
    const challengeCount=$('challenge-count');if(challengeCount)challengeCount.textContent=`${s.steps} / 8 steps`;
  }
  function options(items){
    const wrap=document.createElement('div');wrap.className='choices';
    for(const [value,label]of items){
      const button=document.createElement('button');button.className='choice';button.type='button';button.setAttribute('aria-pressed',String(s.prediction===value));button.classList.toggle('selected',s.prediction===value);
      const radio=document.createElement('span');radio.className='radio';radio.setAttribute('aria-hidden','true');button.append(radio,document.createTextNode(label));
      button.addEventListener('click',()=>{if(busy)return;s.prediction=value;wrap.querySelectorAll('button').forEach(b=>{const active=b===button;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});metrics();save();});wrap.append(button);
    }return wrap;
  }
  function lesson(){
    $('progress').replaceChildren();stages.forEach((label,i)=>{const li=document.createElement('li');li.className=i<s.stage||s.complete?'done':i===s.stage?'active':'';if(i===s.stage)li.setAttribute('aria-current','step');li.innerHTML=`<span class="stage-dot">${i<s.stage||s.complete?'✓':i+1}</span><span>${label}</span>`;$('progress').append(li);});
    $('stage-count').textContent=`${s.stage+1} of 4`;
    document.querySelector('.lesson-panel').classList.toggle('reflect',s.stage===3&&!s.sandbox);
    const area=$('prompt-area');area.replaceChildren();
    if(s.sandbox){
      $('stage-kicker').textContent='THE PLAYGROUND IS YOURS';$('lesson-title').textContent='What else can you discover?';$('lesson-copy').textContent='Try α = 0.50 for a one-step landing. Try α = 1.00 for a never-ending bounce. Does starting on the other side change the rule?';
      const p=document.createElement('p');p.className='challenge-card';p.textContent='Your reflection is saved on this device. Keep changing one thing at a time and see what happens.';area.append(p);
    }else if(s.stage===0){
      $('stage-kicker').textContent='FIRST, A HUNCH';$('lesson-title').textContent='Which way is downhill?';$('lesson-copy').textContent='The orange point is your model. Its height is how wrong it is: the loss. Lower is better. Move the point if you like, then make a prediction.';
      const q=document.createElement('p');q.className='question-label';q.textContent='Which way will the next step move?';area.append(q,options([['left','To the left'],['right','To the right'],['stay','Stay where it is']]));
    }else if(s.stage===1){
      $('stage-kicker').textContent='CHANGE ONE THING';$('lesson-title').textContent='Can a step be too big?';$('lesson-copy').textContent='We reset the point and turned the learning rate up to 1.10. It still moves downhill at first. But where will it land? Try a step, then experiment with other rates.';
      const q=document.createElement('p');q.className='question-label';q.textContent='After the next step, the loss will be…';area.append(q,options([['lower','Lower than before'],['higher','Higher than before'],['same','Exactly the same']]));
    }else if(s.stage===2){
      $('stage-kicker').textContent='YOUR TURN';$('lesson-title').textContent='Find your rhythm.';$('lesson-copy').textContent='Bring the loss below 0.02 in 8 steps or fewer. Choose your learning rate, then use Step. You can adjust it between steps. Each reset gives you a fresh attempt.';
      area.innerHTML='<div class="challenge-card"><strong>A small enough loss. A big enough step.</strong><br>Start at x = 3.60. Aim for loss &lt; 0.02.<div class="challenge-count" id="challenge-count"></div></div>';
    }else{reflection(area);}
    metrics();draw();
  }
  function reflection(area){
    $('stage-kicker').textContent=s.complete?'DISCOVERY, MADE':'CONNECT THE DOTS';$('lesson-title').textContent=s.complete?'You found your way down.':'What made it click?';$('lesson-copy').textContent=s.complete?'A model can improve by reading the slope, moving against it, and repeating. The learning rate decides how big each move is.':'You guided a model toward less error. One quick reflection helps us see whether the experiment worked for you.';
    if(s.complete){area.innerHTML='<div class="completion-icon" aria-hidden="true">✓</div><p class="saved-message">Reflection saved on this device.</p><p class="reflection-question">Next time you hear “training a model”, picture this: small updates that reduce the error, one slope at a time.</p>';return;}
    const form=document.createElement('form');form.innerHTML='<p class="reflection-question">Why can a very large learning rate make things worse?</p><div id="reflection-concept"></div><p id="concept-feedback" class="saved-message" aria-live="polite"></p><label class="reflection-label">Did moving the point help you understand?</label><div id="understanding" class="reflection-options" role="group" aria-label="Did the interaction help?"></div><label class="reflection-label">Would you explore another idea like this?</label><div id="curiosity" class="reflection-options" role="group" aria-label="Would you explore more?"></div><label class="reflection-label" for="reflection-note">What clicked, or felt confusing? <span class="muted">(optional)</span></label><textarea id="reflection-note" maxlength="600" placeholder="I noticed that…"></textarea><button class="primary reflection-submit" type="submit">Save my reflection</button><p id="reflection-validation" class="saved-message" aria-live="polite"></p>';
    area.append(form);
    const concept=[['overshoot','It can jump past the bottom and land higher.'],['slope','It makes the valley steeper.'],['always','A bigger move always reduces the error.']];
    for(const[value,label]of concept){const b=document.createElement('button');b.type='button';b.className='choice';b.style.marginBottom='8px';b.textContent=label;b.setAttribute('aria-pressed',String(s.reflection.concept===value));b.classList.toggle('selected',s.reflection.concept===value);b.onclick=()=>{s.reflection.concept=value;form.querySelectorAll('#reflection-concept button').forEach(other=>{other.classList.toggle('selected',other===b);other.setAttribute('aria-pressed',String(other===b));});$('concept-feedback').textContent=value==='overshoot'?'Exactly. The update can cross the valley and land even farther from the minimum.':'The valley stays the same. Watch a bold step: it can cross the bottom and land higher on the other side.';save();};$('reflection-concept').append(b);}
    for(const[group,items]of [['understanding',['It clicked','Partly','Still fuzzy']],['curiosity',['Yes, I’m curious','Maybe','Not yet']]]){
      for(const label of items){const b=document.createElement('button');b.type='button';b.textContent=label;b.classList.toggle('selected',s.reflection[group]===label);b.setAttribute('aria-pressed',String(s.reflection[group]===label));b.onclick=()=>{s.reflection[group]=label;$(group).querySelectorAll('button').forEach(other=>{other.classList.toggle('selected',other===b);other.setAttribute('aria-pressed',String(other===b));});save();};$(group).append(b);}
    }
    $('reflection-note').value=s.reflection.note||'';$('reflection-note').oninput=e=>{s.reflection.note=e.target.value;save();};
    form.onsubmit=e=>{e.preventDefault();if(!s.reflection.concept||!s.reflection.understanding||!s.reflection.curiosity){$('reflection-validation').textContent='Choose an answer for each of the three questions. There are no grades here.';return;}s.complete=true;s.ready=true;s.feedback='';save();lesson();$('lesson-title').setAttribute('tabindex','-1');$('lesson-title').focus();};
  }
  function experimentReset(x=3.6){
    cancelAnimationFrame(frame);busy=false;s.x=x;s.steps=0;s.history=[x];s.prediction=null;s.ready=false;s.feedback='';
    s.observation=s.stage===2?'Find a rate that reaches loss < 0.02 in at most 8 steps. Each step is a fresh update.':'A fresh starting place. The curve stays the same; your next move depends on the slope here.';
    lesson();save();
  }
  function movePoint(x){if(busy||(s.stage>=2&&!s.sandbox))return;experimentReset(Math.round(Math.max(-5,Math.min(5,x))*100)/100);}
  function step(){
    if($('step').disabled)return;
    const before=s.x,after=next(before,s.rate),oldLoss=loss(before),newLoss=loss(after),result=change(before,after);
    if(!Number.isFinite(after)||Math.abs(after)>10000)return;
    const first=!s.ready;
    if(s.stage===0&&first){const actual=direction(before);s.feedback=`${s.prediction===actual?'Your prediction matched.':'A useful surprise.'} ${actual==='stay'?'At the bottom the slope is zero, so the point stays put.':`The point moved ${actual}, against the slope at its starting place. It uses the local slope, not a view of the whole valley.`}`;s.ready=true;}
    if(s.stage===1&&first){s.feedback=`${s.prediction===result?'Your prediction matched.':'A useful surprise.'} ${result==='higher'?'The step crossed the bottom and landed higher. A downhill direction does not guarantee a better landing.':result==='same'?'The point landed at the same height. At α = 1, this valley makes it bounce between equal heights.':'The loss went down. Try Bold (α = 1.10) from a nonzero position to see an overshoot that makes it worse.'}`;s.ready=true;}
    s.x=after;s.steps++;s.history.push(after);
    if(Math.abs(before)<1e-9)s.observation='You are at the minimum. The slope is zero, so multiplying it by any learning rate still gives no movement.';
    else if(result==='higher')s.observation=`Too far! Loss rose from ${fmt(oldLoss,3)} to ${fmt(newLoss,3)}. The point moved against the slope, but the step carried it past the bottom.`;
    else if(result==='same')s.observation=`Same height, opposite side. At this rate, the point will keep bouncing without getting closer.`;
    else if(before*after<0)s.observation=`Across the bottom, but closer: loss fell from ${fmt(oldLoss,3)} to ${fmt(newLoss,3)}. Crossing the minimum can still improve the model.`;
    else s.observation=`Loss fell from ${fmt(oldLoss,3)} to ${fmt(newLoss,3)}. ${Math.abs(after)<.0001?'A landing at the minimum.':'As the slope gets flatter, the next move gets smaller.'}`;
    if(s.stage===2&&!s.sandbox){
      if(newLoss<.02&&s.steps<=8){s.ready=true;s.feedback=`You found it in ${s.steps} ${s.steps===1?'step':'steps'}! Loss is ${fmt(newLoss,4)}. The point followed the slope; you chose the size of the move.`;}
      else if(s.steps>=8){s.feedback='Eight steps used. Try resetting with a rate nearer 0.30–0.50. Tiny rates move slowly; rates above 1 move away in this valley.';}
    }
    save();busy=true;metrics();
    const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:500;
    function animate(now){const t=duration?Math.min(1,(now-start)/duration):1;const ease=1-(1-t)**3;draw(before+(after-before)*ease);if(t<1)frame=requestAnimationFrame(animate);else{busy=false;metrics();draw();}}
    frame=requestAnimationFrame(animate);
  }
  $('step').onclick=step;
  $('reset').onclick=()=>experimentReset();
  $('restart').onclick=()=>{cancelAnimationFrame(frame);busy=false;s=initial();save();lesson();$('lesson-title').setAttribute('tabindex','-1');$('lesson-title').focus();};
  $('continue').onclick=()=>{
    if(!s.ready)return;
    if(s.stage===3){s.sandbox=true;s.rate=.3;experimentReset();}
    else if(s.stage===2){s.stage=3;s.ready=false;s.feedback='';s.observation='You reached the target. This trail is your model learning: each update used the slope to reduce its error.';save();lesson();}
    else{s.stage++;s.rate=s.stage===1?1.1:.15;experimentReset();}
    $('lesson-title').setAttribute('tabindex','-1');$('lesson-title').focus();
  };
  function setRate(value){if(busy)return;s.rate=Number(value);metrics();save();}
  $('rate').oninput=e=>setRate(e.target.value);
  document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>setRate(b.dataset.rate));
  $('position').oninput=e=>movePoint(Number(e.target.value));
  $('show-slope').onchange=()=>draw();
  function xFromEvent(e){const matrix=$('graph').getScreenCTM();if(!matrix)return s.x;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return(p.x-403)/345*domain;}
  $('graph').addEventListener('pointerdown',e=>{if(busy||(s.stage>=2&&!s.sandbox)||e.button!==0)return;dragging=true;$('graph').setPointerCapture(e.pointerId);movePoint(xFromEvent(e));});
  $('graph').addEventListener('pointermove',e=>{if(dragging)movePoint(xFromEvent(e));});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])$('graph').addEventListener(name,()=>{dragging=false;});
  lesson();
})();
