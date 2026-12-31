import {cover} from './art.js';

const metricQuestions=[
 {prompt:'How accurate is this filter?',context:'A filter labels all 100 emails safe. Ten of them are spam.',
  options:['10%','90%','100%'],answer:1,
  why:'It gets 90 genuine emails right and misses all 10 spam emails. A high accuracy score can hide a useless spam filter.'},
 {prompt:'What is its precision?',context:'A second filter flags 10 emails. Eight really are spam.',
  options:['80%','20%','You need the total inbox size'],answer:0,
  why:'Precision looks at flagged emails. Eight of the 10 flags were right, so precision is 8 ÷ 10, or 80%.'},
 {prompt:'What is its recall?',context:'There are 20 spam emails in the inbox. The second filter caught eight.',
  options:['80%','60%','40%'],answer:2,
  why:'Recall looks at all the spam. The filter caught 8 out of 20, or 40%. Twelve spam emails slipped through.'}
];

function returnsStep(step,picks){
 const evidence=picks[0]===1;
 const asked=picks[1]===0;
 const rule='Unworn shoes can be returned within 30 days.';
 const shipping='Delivery takes 3 to 5 business days.';
 const source=evidence?rule:shipping;
 if(step===0)return {
  context:'“I bought these shoes 20 days ago. Can I send them back?”',
  prompt:'Which passage should the AI retrieve?',
  options:['Shipping · '+shipping,'Returns · '+rule],answer:1,
  why:evidence?'This passage gives you a deadline and a condition to check.':'You retrieved delivery times. You still have no evidence about returns.'
 };
 if(step===1)return {
  context:'Retrieved passage · '+source,
  prompt:evidence?'What do you still need to know?':'How do you recover?',
  options:['Ask “Have you worn the shoes?”', evidence?'Use the purchase date alone.':'Look up the returns policy instead.'],
  answer:evidence?0:1,
  why:asked?'The shopper says “Yes, I wore them to work.”'+(evidence?' You now have both facts.':' You still need a returns policy.'):
    evidence?'Twenty days is within the limit, but the shopper hasn’t said whether the shoes are unworn.':'You found the right passage. Now check whether the shopper wore the shoes.'
 };
 const found=evidence||!asked;
 const reply=!found?'I’ll check the returns policy before I confirm.':asked?'Worn shoes fall outside our standard return policy.':'Were the shoes worn? Our policy covers unworn pairs.';
 return {
  context:(found?rule:shipping)+'<br><b>Shopper</b> · '+(asked?'“I wore them to work.”':'“I bought them 20 days ago.”'),
  prompt:'What will you send?',
  options:['Yes, you’re within the return window.',reply,'We never accept shoe returns.'],
  answer:1,why:!found?'The shipping passage cannot support a return decision. Check the right source first.':
    asked?'The shoes meet the deadline but fail the unworn condition. The policy supports explaining that limit.':
    'Asking about wear avoids making a promise before you have all the facts.'
 };
}
export function getStep(t,step,picks){
 return t.format==='quiz'?metricQuestions[step]:returnsStep(step,picks);
}

export function startChoices(t,previous,record,finish){
 const quiz=t.format==='quiz';
 const panel=document.querySelector('#activity');
 const footer=document.querySelector('#activityFooter');
 let picks=previous?.picks?.slice()||[],step=previous?.step||0;
 const score=()=>picks.reduce((sum,pick,i)=>sum+Number(getStep(t,i,picks).answer===pick),0);
 function draw(focus=false){
  const end=step===t.steps;
  const points=score();
  const q=end?null:getStep(t,step,picks);
  const choice=picks[step];
  const answered=choice!==undefined;
  const correct=answered&&choice===q.answer;
  record({picks:[...picks],step,done:end,ratio:end?1:picks.length/(t.steps+1),score:points});
  const tag=quiz?'Quiz':'Scenario';
  const banner=`<div class="kicker"><img src="/apps/dosage/dose.svg" alt="">${tag} · ${end?'Results':(quiz?'Question ':'Decision ')+(step+1)+' of '+t.steps}</div>`;
  const meter=document.querySelector('#activityMeter');
  meter.value=end?1:(step+1)/t.steps;
  if(end){
   const outcome=!quiz&&picks[2]!==1?'The shopper got an unsupported answer.':
    picks[1]!==0?'You asked for the missing detail.':picks[0]!==1?'You paused to check the policy.':'You resolved the return.';
   panel.innerHTML=`<div class="activityArt" style="--tint:${t.color}">${cover(t.id)}</div>${banner}
    <h2 tabindex="-1" id="prompt">${quiz?points+' out of '+t.steps:outcome}</h2>
    <p>${quiz?(points===t.steps?'You can tell the three metrics apart.':'Review the denominators below, then try again.'):'You made '+points+' of '+t.steps+' recommended decisions.'}</p>
    <ol class="recap">${(quiz?['Accuracy · All emails','Precision · Flagged emails','Recall · Actual spam']:
      ['Retrieve the right passage','Check what’s missing','Send a supported reply']).map((name,i)=>{
        const task=getStep(t,i,picks);
        const right=picks[i]===task.answer;
        return `<li><span class="${right?'right':'miss'}">${right?'✓':'×'}</span><div><b>${name}</b><small>${quiz?'Answer · '+task.options[task.answer]:task.options[picks[i]]}</small></div></li>`;
      }).join('')}</ol>`;
   footer.innerHTML='<button id="retry">Try again</button><button id="finish" class="cta">Done</button>';
   document.querySelector('#retry').onclick=()=>{picks=[];step=0;draw(true)};
   document.querySelector('#finish').onclick=finish;
  }else{
   panel.innerHTML=`${banner}<div class="brief" style="--tint:${t.color}">${q.context}</div>
     <h2 id="prompt" tabindex="-1">${q.prompt}</h2>
     <div class="answers">${q.options.map((text,i)=>{
      const selected=choice===i;
      const status=!answered?'':i===q.answer?'right':selected?'miss':'';
      return `<button data-choice="${i}" ${answered?'disabled':''} class="${status}">
       <span aria-hidden="true">${status==='right'?'✓':status==='miss'?'×':'ABC'[i]}</span>
       <span>${selected?'<small>Your choice</small>':''}${text}</span></button>`;
     }).join('')}</div>
     <div id="feedback" tabindex="-1" role="status">${answered?`<b>${quiz?(correct?'Correct':'Answer · '+q.options[q.answer]):(correct?'Good call':'What happened')}</b>${q.why}`:''}</div>`;
   footer.innerHTML=`<span>${quiz?points+' correct':'Returns desk'}</span><button class="cta" id="advance" ${answered?'':'disabled'}>${step===t.steps-1?(quiz?'See score':'See outcome'):'Continue'}</button>`;
   document.querySelector('#advance').onclick=()=>{
    if(step>=t.steps||picks.length!==step+1)return;
    step++;draw(true);
   };
  }
  panel.scrollTop=0;
  if(answered){
   const feedback=document.querySelector('#feedback');
   feedback.focus({preventScroll:true});
   feedback.scrollIntoView({block:'nearest'});
  }else if(focus)document.querySelector('#prompt').focus({preventScroll:true});
 }
 panel.onclick=e=>{
  const btn=e.target.closest('[data-choice]');
  if(!btn||step>=t.steps||picks.length!==step)return;
  const n=Number(btn.dataset.choice);
  if(!Number.isInteger(n)||!getStep(t,step,picks).options[n])return;
  picks.push(n);draw();
 };
 draw();
}

export function basketStats(big){
 const prices=[10,12,15,18,big?95:20];
 const sum=prices.reduce((a,b)=>a+b,0);
 return {prices,sum,mean:sum/prices.length,median:prices[2]};
}
export function startArticle(t,previous,record,finish){
 const panel=document.querySelector('#activity');
 const meter=document.querySelector('#activityMeter');
 let big=previous?.big??false,ratio=previous?.done?0:previous?.ratio||0;
 let complete=!!previous?.done;
 panel.innerHTML=`<div class="kicker"><img src="/apps/dosage/dose.svg" alt=""> One-pager · 2 min</div>
  <h2>What’s a typical grocery bill?</h2>
  <p>Five people stop at a corner shop. Four grab a few things. The fifth might be shopping for the whole week.</p>
  <div class="baskets">
   <div id="chart" aria-live="polite"></div>
   <button id="changeBill" aria-pressed="${big}">Make the last bill $95</button>
  </div>
  <h3>The mean shares the total</h3>
  <p>Imagine pooling the five bills and splitting the cost equally. Each person’s share is the mean.</p>
  <div id="math"></div>
  <h3>The median picks the middle</h3>
  <p>Line up the bills from smallest to largest. With five shoppers, the third bill is the median. Two bills are lower and two are higher.</p>
  <div class="ordered" id="ordered"></div>
  <h3>One big shop changes the story</h3>
  <p>When the last bill jumps from $20 to $95, the mean doubles from $15 to $30. The median stays at $15. Four shoppers still spent less than $20.</p>
  <div class="takeaway"><b>Which would you report?</b><p>For a typical customer’s spend, use the median here. For revenue per shopper, use the mean. Multiplying it by the shopper count gives you total sales.</p></div>
  <button id="finish" class="cta">Finish reading</button>`;
 document.querySelector('#activityFooter').innerHTML='<span id="percent"></span><button id="top">Back to top ↑</button>';
 function update(){
  const {prices,sum,mean,median}=basketStats(big);
  document.querySelector('#chart').innerHTML=`<div class="bars">${prices.map(value=>`<div><b>$${value}</b><span style="height:${value}px"></span></div>`).join('')}</div>
   <div class="pair"><span>Mean <b>$${mean}</b></span><span>Median <b>$${median}</b></span></div>`;
  document.querySelector('#math').textContent='$'+sum+' ÷ 5 = $'+mean;
  document.querySelector('#ordered').innerHTML=prices.map(v=>`<span>$${v}</span>`).join('');
  const toggle=document.querySelector('#changeBill');
  toggle.textContent=big?'Reset the last bill to $20':'Make the last bill $95';
  toggle.setAttribute('aria-pressed',String(big));
 }
 const percent=value=>value>=1?100:Math.min(99,Math.round(value*100));
 function save(){
  meter.value=ratio;
  const pct=percent(ratio);
  document.querySelector('#percent').textContent=pct+'% read';
  record({big,ratio,done:complete});
 }
 update();
 panel.scrollTop=ratio*Math.max(0,panel.scrollHeight-panel.clientHeight);
 save();
 panel.onscroll=()=>{
  const total=panel.scrollHeight-panel.clientHeight;
  const value=total<=0||panel.scrollTop>=total-1?1:Math.max(0,panel.scrollTop/total);
  if(percent(value)!==percent(ratio)){ratio=value;save()}
 };
 document.querySelector('#top').onclick=()=>{panel.scrollTop=0};
 document.querySelector('#changeBill').onclick=()=>{big=!big;update();save()};
 document.querySelector('#finish').onclick=()=>{complete=true;ratio=1;save();finish()};
}
