(() => {
 'use strict';
 const $=id=>document.getElementById(id),M=RegressionMath,KEY='mathlab-regression-v1';
 const fresh=()=>({stage:0,w:.5,rate:.02,steps:0,history:[.5],prediction:null,touched:false,ready:false,revealed:false,testW:null,answer:null,complete:false,sandbox:false,message:'Move the parameter and watch both views. The observed deliveries stay fixed; your predictions move.'});
 let s=fresh(),busy=false,frame=0;
 try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<=2&&Number.isFinite(v.w)&&Math.abs(v.w)<=30&&v.rate>=.001&&v.rate<=.08&&Number.isInteger(v.steps)&&v.steps>=0&&v.steps<=30&&Array.isArray(v.history)&&v.history.length<=31&&v.history.every(Number.isFinite))s={...s,...v};}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}};
 const f=(n,p=2)=>(Math.abs(n)<.5*10**-p?0:n).toFixed(p);
 const node=(tag,attrs={},text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;};
 function draw(w=s.w){
  const ymin=Math.min(0,M.predict(w,6.5)-2),ymax=Math.max(24,M.predict(w,6.5)+2),dx=x=>58+x/6.5*510,dy=y=>270-(y-ymin)/(ymax-ymin)*245;
  const grid=$('data-grid');grid.replaceChildren();
  for(let i=0;i<=4;i++){const y=270-i*245/4;grid.append(node('line',{x1:58,x2:568,y1:y,y2:y,stroke:'#294050','stroke-dasharray':'3 5'}),node('text',{x:46,y:y+4,fill:'#829faf','font-size':12,'text-anchor':'end'},f(ymin+(ymax-ymin)*i/4,0)));}
  for(let i=0;i<=6;i++){const x=dx(i);grid.append(node('line',{x1:x,x2:x,y1:25,y2:270,stroke:'#203542','stroke-dasharray':'3 5'}),node('text',{x,y:292,fill:'#829faf','font-size':12,'text-anchor':'middle'},i));}
  $('model-line').setAttribute('d',`M${dx(0)},${dy(5)} L${dx(6.5)},${dy(M.predict(w,6.5))}`);
  const dots=$('data-points'),errors=$('errors');dots.replaceChildren();errors.replaceChildren();
  M.training.forEach(([x,y])=>{const error=node('line',{x1:dx(x),x2:dx(x),y1:dy(y),y2:dy(M.predict(w,x)),stroke:'#b6a1ff','stroke-width':2,'stroke-dasharray':'4 4',opacity:.55});error.append(node('title',{},`At ${x} km: observed ${y} min; predicted ${f(M.predict(w,x))} min.`));if($('show-errors').checked)errors.append(error);const dot=node('circle',{cx:dx(x),cy:dy(y),r:5,fill:'#b6a1ff',stroke:'#d8ccff','stroke-width':1});dot.append(node('title',{},`${x} km delivery took ${y} minutes`));dots.append(dot);});
  const tests=$('test-points');tests.replaceChildren();
  if(s.revealed)M.holdout.forEach(([x,y])=>{const px=dx(x),py=dy(y);tests.append(node('path',{d:`M${px},${py-6} l6,6 l-6,6 l-6,-6 Z`,fill:'#85e5cf',stroke:'#b7f6e4','stroke-width':1.5}));if($('show-errors').checked)tests.append(node('line',{x1:px,x2:px,y1:py,y2:dy(M.predict(w,x)),stroke:'#85e5cf','stroke-dasharray':'3 4',opacity:.65}));});
  $('data-scale').textContent=ymax>40||ymin<0?'View rescaled':'';
  const lo=Math.min(0,...s.history,w),hi=Math.max(5.2,...s.history,w),pad=(hi-lo)*.03,a=lo-pad,b=hi+pad;
  const maxLoss=Math.max(M.mse(a),M.mse(b))*1.09,lx=v=>58+(v-a)/(b-a)*510,ly=v=>215-M.mse(v)/maxLoss*195;
  const lg=$('loss-grid');lg.replaceChildren();for(let i=0;i<=3;i++){const y=215-i*65;lg.append(node('line',{x1:58,x2:568,y1:y,y2:y,stroke:'#294050','stroke-dasharray':'3 5'}),node('text',{x:46,y:y+4,fill:'#829faf','font-size':12,'text-anchor':'end'},f(maxLoss*i/3,0)));}
  for(let i=0;i<=4;i++){const v=a+(b-a)*i/4,x=lx(v);lg.append(node('text',{x,y:237,fill:'#829faf','font-size':12,'text-anchor':'middle'},f(v,1)));}
  let d='';for(let i=0;i<=180;i++){const v=a+(b-a)*i/180;d+=`${i?'L':'M'}${f(lx(v))},${f(ly(v))} `;}$('valley').setAttribute('d',d);$('valley-fill').setAttribute('d',d+'L568,215 L58,215 Z');
  const trail=$('trail');trail.replaceChildren();s.history.forEach((v,i)=>{if(i)trail.append(node('line',{x1:lx(s.history[i-1]),y1:ly(s.history[i-1]),x2:lx(v),y2:ly(v),stroke:'#ffb781','stroke-dasharray':'3 5',opacity:.35}));trail.append(node('circle',{cx:lx(v),cy:ly(v),r:3,fill:'#ffb781',opacity:.4}));});
  for(const id of ['point','point-glow']){$(id).setAttribute('cx',lx(w));$(id).setAttribute('cy',ly(w));}
  for(const[k,v]of Object.entries({x1:lx(w),x2:lx(w),y1:ly(w),y2:215}))$('loss-drop').setAttribute(k,v);
  $('minimum').replaceChildren(node('circle',{cx:lx(M.optimum),cy:ly(M.optimum),r:3.5,fill:'#85e5cf'}));
  $('data-chart').setAttribute('aria-label',`Six observed deliveries. Model: predicted minutes = 5 + ${f(s.w)} times distance. At 3 km it predicts ${f(M.predict(s.w,3))} minutes; observed time is 12.`);
  $('loss-chart').setAttribute('aria-label',`Training loss is ${f(M.mse(s.w),3)} at parameter ${f(s.w)}. The curve is created by averaging this model's six squared prediction errors.`);
 }
 function update(){
  const frozen=s.stage===2&&!s.sandbox,manual=s.stage===0||s.sandbox;
  $('weight').min=Math.floor(Math.min(0,s.w));$('weight').max=Math.ceil(Math.max(5,s.w));$('weight').value=s.w;$('weight').disabled=!manual||busy;
  $('weight-number').textContent=f(s.w);$('rate').value=s.rate;$('rate-number').textContent=f(s.rate,3);$('rate').disabled=frozen||busy||s.stage===0;
  $('loss-number').textContent=f(M.mse(s.w),3);$('step-number').textContent=s.steps;
  $('model-equation').innerHTML=`predicted minutes = 5 + <strong>${f(s.w)}</strong> × km`;
  $('observation').textContent=s.message;
  const stopped=Math.abs(M.step(s.w,s.rate))>30||s.steps>=30;
  $('step').disabled=busy||s.stage===0||frozen||stopped||(s.stage===1&&(s.ready||s.steps>=10));
  $('step').textContent=s.stage===0?'Learning steps unlock next':frozen?'Model frozen for the check':s.stage===1&&s.ready?'Target reached':stopped?'Reset to keep experimenting':'Take a learning step';
  $('reset').disabled=busy||frozen;
  document.querySelectorAll('[data-rate]').forEach(btn=>{btn.disabled=busy||frozen||s.stage===0;btn.classList.toggle('active',Number(btn.dataset.rate)===s.rate);});
  const badge=$('status');badge.className='tag mint';
  if(M.mse(s.w)<.6)badge.textContent='Close to the best fit';
  else if(s.history.length>1&&M.mse(s.w)>M.mse(s.history[s.history.length-2])+1e-9){badge.textContent='Loss increased';badge.classList.add('warn');}
  else badge.textContent=s.steps?'Loss decreasing':'Ready to explore';
  $('one-error').textContent=`At 3 km: prediction ${f(M.predict(s.w,3))}, observation 12. Squared error = (${f(M.predict(s.w,3))} − 12)² = ${f((M.predict(s.w,3)-12)**2)}.`;
  $('next-update').textContent=`Next: ${f(s.w)} − ${f(s.rate,3)} × ${f(M.gradient(s.w))} = ${f(M.step(s.w,s.rate))}.`;
  $('test-results').hidden=!s.revealed;$('test-legend').hidden=!s.revealed;
  if(s.revealed){$('test-loss').textContent=f(M.mse(s.testW,M.holdout),3);$('test-rows').replaceChildren();M.holdout.forEach(([x,y])=>{const tr=document.createElement('tr');for(const t of [`${x} km`,`${f(y,1)} min`,`${f(M.predict(s.testW,x))} min`]){const td=document.createElement('td');td.textContent=t;tr.append(td);}$('test-rows').append(tr);});}
  const count=$('challenge-count');if(count)count.textContent=`${s.steps} / 10 steps · target loss < 0.60`;
  const nextButton=$('next');if(nextButton)nextButton.hidden=s.stage===0?!(s.prediction&&s.touched):s.stage===1?!s.ready:!s.complete;
 }
 function button(text,fn,css='primary'){const b=document.createElement('button');b.type='button';b.textContent=text;b.className=css;b.onclick=fn;return b;}
 function choices(items,selected,onSelect){const row=document.createElement('div');row.className='choice-row';for(const[value,label]of items){const b=button(label,()=>{onSelect(value);},'choice'+(value===selected?' selected':''));b.setAttribute('aria-pressed',String(value===selected));row.append(b);}return row;}
 function render(){
  $('progress').replaceChildren();['Fit by eye','Let the slope help','Check new examples'].forEach((label,i)=>{const li=document.createElement('li');li.className=s.complete||i<s.stage?'done':i===s.stage?'active':'';if(i===s.stage)li.setAttribute('aria-current','step');li.innerHTML=`<span>${s.complete||i<s.stage?'✓':i+1}</span>${label}`;$('progress').append(li);});
  const action=$('guide-action');action.replaceChildren();
  if(s.sandbox){$('guide-kicker').textContent='KEEP FOLLOWING YOUR CURIOSITY';$('guide-title').textContent='The best fit still makes mistakes.';$('guide-copy').textContent='Try a bold learning rate. Watch the line swing as the point jumps across the valley. The fixed model cannot pass through every observation.';action.innerHTML='<p class="question">The two green examples are known to you now.</p><p class="small-note">If you tune using them, they are no longer an independent test. A fresh test needs fresh examples. The table preserves your original check.</p>';}
  else if(s.stage===0){
   $('guide-kicker').textContent='FIRST, MAKE THE CONNECTION';$('guide-title').textContent='What does a parameter actually change?';$('guide-copy').textContent='Each purple dot is a delivery we observed. Adjust minutes per km below to fit the orange prediction line. Watch the vertical errors and the loss point change together.';
   const q=document.createElement('p');q.className='question';q.textContent='If minutes per km increases, the predictions at positive distances go…';action.append(q,choices([['up','Up'],['down','Down'],['same','Nowhere']],s.prediction,v=>{s.prediction=v;save();render();}));
   if(s.prediction){const p=document.createElement('p');p.className='feedback';p.textContent=s.touched?(s.prediction==='up'?'Yes. Increasing this parameter raises the predictions. Which setting leaves smaller errors?':'Increasing minutes per km raises the predictions. Move it back and forth and watch the orange line.'):'Move the parameter slider to test your hunch. Try to bring the training loss below 1.';action.append(p);}
   const b=button('Let the model improve itself',()=>{s.stage=1;s.w=.5;s.steps=0;s.history=[.5];s.ready=false;s.message='We reset to 0.50 minutes per km. The model will now use the slope of the training loss to choose its next update.';save();render();focusTitle();},'primary next');b.id='next';action.append(b);
  }else if(s.stage===1){
   $('guide-kicker').textContent='THE VALLEY NOW HAS A JOB';$('guide-title').textContent='Can the model find a better line?';$('guide-copy').textContent='We reset the line. Choose a learning rate, then take steps to get training loss below 0.60 in at most 10 steps. The model changes its own parameter using the slope.';
   const p=document.createElement('p');p.className='question';p.id='challenge-count';action.append(p);
   if(s.ready||s.steps>=10){const feedback=document.createElement('p');feedback.className='feedback';feedback.textContent=s.ready?`Found it in ${s.steps} steps. The line fits the training examples well. Now test whether that means it is “reality”.`:'Reset and try Balanced. This dataset makes the loss curve steeper, so it needs a smaller learning rate than the first lesson.';action.append(feedback);}
   const b=button('Check it against new examples',()=>{s.stage=2;s.ready=false;s.message='Your model is frozen. Predicting new observations is a different check from fitting the ones it already saw.';save();render();focusTitle();},'primary next');b.id='next';action.append(b);
  }else{
   $('guide-kicker').textContent='BEST FIT IS NOT THE SAME AS TRUTH';$('guide-title').textContent=s.complete?'A model learns from examples.':'Does the fitted line hold up?';$('guide-copy').textContent=s.complete?'Optimisation finds a parameter that minimises the chosen loss on the training data. New examples help check whether that fit is useful beyond training.':'We kept two deliveries out of training. Your parameter is frozen, so this check cannot quietly improve the model before you see the result.';
   if(!s.revealed)action.append(button('Reveal two new deliveries',()=>{s.revealed=true;s.testW=s.w;s.message='The green diamonds are new observations. Even a good training fit leaves gaps: observations vary, and this simple line cannot capture everything.';save();render();}));
   else{
    const q=document.createElement('p');q.className='question';q.textContent='Does the lowest training loss guarantee perfect predictions on new data?';action.append(q,choices([['no','No — it needs checking'],['yes','Yes — it found reality']],s.answer,v=>{s.answer=v;s.complete=true;save();render();}));
    if(s.answer){const p=document.createElement('p');p.className='feedback';p.textContent=s.answer==='no'?'Exactly. You found a good fit to these examples. Noise, missing information, and different future conditions can still cause errors.':'A small correction: the minimum is the best training fit for this model and loss. It does not guarantee truth or accurate future predictions.';action.append(p);}
    const b=button('Keep experimenting',()=>{s.sandbox=true;s.message='Free play: change the parameter yourself or let gradient steps update it. The original new-example results remain frozen in the table.';save();render();focusTitle();},'primary next');b.id='next';action.append(b);
   }
  }
  update();draw();
 }
 function focusTitle(){$('guide-title').setAttribute('tabindex','-1');$('guide-title').focus();}
 function reset(){cancelAnimationFrame(frame);busy=false;s.w=.5;s.steps=0;s.history=[.5];s.ready=false;s.touched=false;s.message='A fresh attempt at 0.50 minutes per km. The observations and the loss function stay the same.';save();render();}
 $('weight').oninput=e=>{if(busy||!(s.stage===0||s.sandbox))return;const previous=M.mse(s.w);s.w=Number(e.target.value);s.touched=true;s.steps=0;s.history=[s.w];s.message=`The prediction line changed; the observations did not. Training loss ${M.mse(s.w)<previous?'fell':'rose'} to ${f(M.mse(s.w),3)}. The loss curve records this line’s average squared error.`;save();render();};
 function rate(v){if(busy)return;s.rate=Number(v);save();update();}
 $('rate').oninput=e=>rate(e.target.value);document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>rate(b.dataset.rate));
 $('show-errors').onchange=()=>draw();$('reset').onclick=reset;
 $('restart').onclick=()=>{cancelAnimationFrame(frame);busy=false;s=fresh();save();render();focusTitle();};
 $('step').onclick=()=>{
  if($('step').disabled)return;
  const before=s.w,after=M.step(before,s.rate),oldLoss=M.mse(before),newLoss=M.mse(after);if(!Number.isFinite(after)||Math.abs(after)>30)return;
  s.w=after;s.steps++;s.history.push(after);s.ready=s.stage===1&&newLoss<.6&&s.steps<=10;
  s.message=Math.abs(newLoss-oldLoss)<1e-8?'The training loss is at its minimum for this model. It is not zero: the observations do not all lie on one line.':newLoss>oldLoss?`Overshoot: training loss rose from ${f(oldLoss,3)} to ${f(newLoss,3)}. The line swung too far. Try a smaller learning rate.`:`Training loss fell from ${f(oldLoss,3)} to ${f(newLoss,3)}. The same update moved the loss point and improved the prediction line.`;
  save();render();busy=true;update();const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:500;
  const animate=now=>{const t=duration?Math.min(1,(now-start)/duration):1;draw(before+(after-before)*(1-(1-t)**3));if(t<1)frame=requestAnimationFrame(animate);else{busy=false;update();draw();}};frame=requestAnimationFrame(animate);
 };
 render();
})();
