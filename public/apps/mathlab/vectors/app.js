(() => {
 'use strict';
 const $=id=>document.getElementById(id),M=VectorMath,KEY='mathlab-vector-moves-v1';
 const A=[2,1],T1=[-2,1],T2=[3,-3];
 const fresh=()=>({stage:0,move:[2,1],moved:false,moveNamed:false,b:[-1,2],bMoved:false,revealed:false,sumNamed:false,guess:[0,0],transfer:false,inputs:{1:['',''],3:['',''],4:['','']},feedback:'',attempts:0,hint:false,confidence:null});
 let s=fresh(),dragging=false;
 const valid=(v,n)=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isInteger(x)&&Math.abs(x)<=n);
 try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<=5&&valid(v.move,4)&&valid(v.b,3)&&valid(v.guess,4))s={...s,...v,inputs:{...s.inputs,...v.inputs}};}catch{}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}};
 const col=(v,css='')=>`<span class="column ${css}" aria-label="vector ${v[0]}, ${v[1]}"><span>${v[0]}</span><span>${v[1]}</span></span>`;
 const signed=n=>n<0?`(${n})`:String(n);
 const words=(v)=>`${Math.abs(v[0])} ${v[0]<0?'left':'right'} · ${Math.abs(v[1])} ${v[1]<0?'down':'up'}`;
 const px=x=>260+36*x,py=y=>215-36*y;
 const node=(tag,attrs={},text)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
 function grid(){const g=$('grid');for(let n=-5;n<=5;n++){g.append(node('line',{x1:px(n),x2:px(n),y1:35,y2:395,stroke:n?'#284452':'#547383','stroke-width':n?1:1.4,'stroke-dasharray':n?'2 5':''}),node('line',{x1:80,x2:440,y1:py(n),y2:py(n),stroke:n?'#284452':'#547383','stroke-width':n?1:1.4,'stroke-dasharray':n?'2 5':''}));if(n){g.append(node('text',{x:px(n),y:py(0)+19,fill:'#7898aa','font-size':11,'text-anchor':'middle'},n),node('text',{x:px(0)-14,y:py(n)+4,fill:'#7898aa','font-size':11,'text-anchor':'end'},n));}}g.append(node('text',{x:454,y:py(0)+4,fill:'#9bb9c9','font-size':13},'x'),node('text',{x:px(0)-3,y:23,fill:'#9bb9c9','font-size':13},'y'),node('circle',{cx:px(0),cy:py(0),r:4,fill:'#adc5cf'}));}
 function arrow(from,to,color,label,dashed=false){const group=$('vectors');if(!M.same(from,to))group.append(node('line',{x1:px(from[0]),y1:py(from[1]),x2:px(to[0]),y2:py(to[1]),stroke:{orange:'#ffb27e',purple:'#b7a1ff',mint:'#85e5cf'}[color],'stroke-width':color==='mint'?3:3.5,'marker-end':`url(#${color}-arrow)`,'stroke-dasharray':dashed?'6 5':'',opacity:dashed?.6:1}));if(label){const x=px((from[0]+to[0])/2)+12,y=py((from[1]+to[1])/2)-12;$('labels').append(node('text',{x,y,fill:{orange:'#ffb27e',purple:'#b7a1ff',mint:'#85e5cf'}[color],'font-size':17,'font-family':'Georgia, serif','font-style':'italic',stroke:'#12222e','stroke-width':4,'paint-order':'stroke'},label));}}
 function active(){return s.stage<=1?s.move:s.stage<=3?s.b:s.guess;}
 function canMove(){return s.stage===0||s.stage===2||(s.stage===4&&!s.transfer);}
 function draw(){
  $('vectors').replaceChildren();$('labels').replaceChildren();$('guides').replaceChildren();
  let endpoint=s.move,color='orange';
  if(s.stage<=1){
   arrow([0,0],s.move,'orange','v');
   const g=$('guides');g.append(node('path',{d:`M${px(0)},${py(0)} H${px(s.move[0])} V${py(s.move[1])}`,fill:'none',stroke:'#85e5cf','stroke-width':1.6,'stroke-dasharray':'4 5',opacity:.65}));
   $('board-caption').innerHTML=`<strong>${words(s.move)}</strong> · starting from the origin`;
  }else if(s.stage<=3){
   endpoint=M.add(A,s.b);color='purple';arrow([0,0],A,'orange','a');arrow(A,endpoint,'purple','b');
   if(s.revealed||s.stage===3)arrow([0,0],endpoint,'mint','a + b');
   $('labels').append(node('circle',{cx:px(A[0]),cy:py(A[1]),r:4,fill:'#ffb27e'}));
   $('board-caption').innerHTML=s.revealed||s.stage===3?'<span class="mint">One combined move</span> reaches the same final point.':'The purple move begins where the orange move ends.';
  }else{
   endpoint=s.guess;color='mint';arrow([0,0],T1,'orange','a');arrow([0,0],T2,'purple','b');arrow([0,0],s.guess,'mint','your sum');
   if(s.transfer||s.stage===5)arrow(T1,M.add(T1,T2),'purple','',true);
   $('board-caption').innerHTML=s.transfer||s.stage===5?'<span class="mint">Your point and your expression agree.</span>':'The two given moves share a starting point. Place their sum.';
  }
  const colors={orange:'#ffb27e',purple:'#b7a1ff',mint:'#85e5cf'};
  for(const id of ['halo','tip','hit']){$(id).setAttribute('cx',px(endpoint[0]));$(id).setAttribute('cy',py(endpoint[1]));}
  $('tip').setAttribute('fill',colors[color]);$('halo').setAttribute('fill',colors[color]);
  $('handle').hidden=!canMove();$('handle').style.display=canMove()?'':'none';$('handle').setAttribute('tabindex',canMove()?'0':'-1');$('handle').setAttribute('aria-disabled',String(!canMove()));$('handle').setAttribute('aria-hidden',String(!canMove()));
  $('handle').setAttribute('aria-label',`${s.stage===2?'Second move':s.stage===4?'Your combined move':'Vector'}: horizontal ${active()[0]}, vertical ${active()[1]}. Use arrow keys to move one grid unit.`);
  $('sliders').hidden=!canMove();const limit=s.stage===2?3:4;
  for(const[id,i]of [['horizontal',0],['vertical',1]]){$(id).min=-limit;$(id).max=limit;$(id).value=active()[i];$(id+'-number').textContent=active()[i];}
  $('canvas').setAttribute('aria-label',s.stage<=1?`Vector v goes ${words(s.move)}.`:s.stage<=3?`Move a: ${words(A)}. Move b: ${words(s.b)}, starting at the end of a.`:`Given a: ${words(T1)} and b: ${words(T2)}. Your combined move: ${words(s.guess)}.`);
 }
 function nextAllowed(){return[s.moved,s.moveNamed,s.bMoved&&s.revealed,s.sumNamed,s.transfer,false][s.stage];}
 function feedback(){ $('feedback').textContent=s.feedback;$('next').hidden=!nextAllowed();}
 function vectorForm(prefix,expected){
  const form=document.createElement('form');form.innerHTML=`<div class="math-line">${prefix}<span class="column"><input type="number" step="1" inputmode="numeric" aria-label="Horizontal component" placeholder="x" required><input type="number" step="1" inputmode="numeric" aria-label="Vertical component" placeholder="y" required></span></div><div class="input-guide"><span>top = horizontal</span><span>bottom = vertical</span></div><button class="secondary" type="submit">Check my expression</button>`;
  const fields=form.querySelectorAll('input'),values=s.inputs[s.stage];fields.forEach((el,i)=>{el.value=values[i];el.oninput=()=>{s.inputs[s.stage][i]=el.value;s.feedback='';if(s.stage===1)s.moveNamed=false;else if(s.stage===3)s.sumNamed=false;else s.transfer=false;feedback();save();};});
  form.onsubmit=e=>{e.preventDefault();const value=M.parse(fields[0].value,fields[1].value);if(!value){s.feedback='Use two whole numbers, including a minus sign for left or down.';feedback();return;}
   if(M.same(value,expected)){
    if(s.stage===1){s.moveNamed=true;s.feedback=`Yes. The top number records the horizontal move; the bottom records the vertical move. Your arrow and the expression describe exactly the same displacement.`;}
    if(s.stage===3){s.sumNamed=true;s.feedback=`Yes: ${A[0]} + ${signed(s.b[0])} = ${expected[0]} horizontally, and ${A[1]} + ${signed(s.b[1])} = ${expected[1]} vertically. You added matching components.`;}
    if(s.stage===4){if(M.same(s.guess,expected)){s.transfer=true;s.feedback='Both checks agree: you placed the combined move and wrote its vector correctly, with fresh numbers.';}else{s.feedback='Your expression adds correctly. Now drag the mint tip to that displacement, then check again.';}}
   }else{
    s.attempts++;if(s.stage===1)s.feedback=`Check the dashed route: horizontal is ${s.move[0]}, vertical is ${s.move[1]}. Keep that order in the column.`;
    else if(s.stage===3)s.feedback=`Add horizontal to horizontal (${A[0]} + ${signed(s.b[0])}), and vertical to vertical (${A[1]} + ${signed(s.b[1])}). Left and down have negative signs.`;
    else s.feedback=M.same(s.guess,expected)?'Your point is placed correctly. Check the horizontal and vertical sums in your expression.':'Try one component at a time: −2 + 3 horizontally, and 1 + (−3) vertically. Both the point and the expression need to match.';
   }
   save();render();
  };return form;
 }
 const rule=()=>`<div class="math-rule">${col(['aₓ','aᵧ'])} + ${col(['bₓ','bᵧ'])} = ${col(['aₓ + bₓ','aᵧ + bᵧ'])}</div>`;
 function render(){
  const titles=['A vector is a move.','Write the move you made.','One move, then another.','Turn the picture into an equation.','Does the rule travel with you?','You can see it. You can write it.'];
  const descriptions=['Drag the glowing tip. Notice how one arrow records a horizontal move and a vertical move.','The picture stays still. Translate its horizontal and vertical movement into two numbers.','A new pair: the purple move starts at the end of the orange one. Drag its tip, then reveal the combined move.','Keep the two moves fixed. Write the one vector that has the same overall effect.','Fresh numbers. Place the combined move, then write it. This time, the two given arrows start at the same point.','Vector addition means adding horizontal movement to horizontal movement, and vertical to vertical.'];
  $('title').textContent=titles[s.stage];$('description').textContent=descriptions[s.stage];$('kicker').textContent=['MOVE IT','NAME IT','COMBINE IT','EXPRESS IT','CHECK YOUR UNDERSTANDING','A RULE YOU HAVE USED'][s.stage];
  $('progress').replaceChildren();['Move','Name','Combine','Express','Check'].forEach((name,i)=>{const li=document.createElement('li');li.className=s.stage>i?'done':s.stage===i?'current':'';li.setAttribute('aria-label',`${name}: ${s.stage>i?'completed':s.stage===i?'current':'upcoming'}`);if(s.stage===i)li.setAttribute('aria-current','step');$('progress').append(li);});
  $('scene-count').textContent=s.stage===5?'Discovery complete':`${s.stage+1} of 5 · ${['Move','Name','Combine','Express','Check'][s.stage]}`;
  $('board-instruction').textContent=s.stage===0?'DRAG THE ORANGE TIP':s.stage===2?'DRAG THE PURPLE TIP':s.stage===4&&!s.transfer?'PLACE THE MINT TIP':'FOLLOW THE MOVEMENT';
  $('board-mode').textContent=canMove()?'SNAPS TO THE GRID':'PICTURE HELD STILL';
  const task=$('task-content');task.replaceChildren();
  if(s.stage===0){task.innerHTML='<h2 id="task-title">Make a different move.</h2><p>Try left, right, up, or down. The arrow always begins at the origin.</p><div class="hint-card"><p>The dashed route splits your move into <strong>horizontal</strong> and <strong>vertical</strong> parts.</p></div><p class="small">Drag the tip with a mouse or finger. You can also focus it and use the arrow keys.</p>';}
  if(s.stage===1){task.innerHTML='<h2 id="task-title">Give the arrow a mathematical name.</h2><p>A column vector puts horizontal movement on top and vertical movement underneath. Left and down are negative.</p>';task.append(vectorForm('<span class="orange">v</span> =',s.move));if(s.moveNamed)task.insertAdjacentHTML('beforeend','<details class="precise"><summary>Why this is exact</summary><p>A vector describes displacement, not just an endpoint. Its components are (end x − start x, end y − start y). Starting at (0, 0) makes them equal to the endpoint coordinates.</p></details>');}
  if(s.stage===2){task.innerHTML='<h2 id="task-title">Follow both moves.</h2><div class="legend"><span class="orange"><i></i>first move a</span><span class="purple"><i></i>second move b</span></div><p>The second arrow begins where the first one ends. Drag the purple tip to change the second move.</p>';const reveal=document.createElement('button');reveal.className='secondary';reveal.textContent=s.revealed?'Combined move is visible':'Show the combined move';reveal.disabled=!s.bMoved||s.revealed;reveal.onclick=()=>{s.revealed=true;s.feedback='The mint arrow goes straight from the original start to the final point. That single move is the sum a + b.';save();render();};task.append(reveal);if(!s.bMoved)task.insertAdjacentHTML('beforeend','<p class="small" style="margin-top:12px">Move the purple tip to unlock the reveal.</p>');}
  if(s.stage===3){task.innerHTML='<h2 id="task-title">What is a + b?</h2><p>Add the two horizontal moves, then add the two vertical moves.</p>';task.append(vectorForm(`${col(A,'orange')} + ${col(s.b,'purple')} =`,M.add(A,s.b)));if(s.sumNamed)task.insertAdjacentHTML('beforeend',rule());}
  if(s.stage===4){task.innerHTML=`<h2 id="task-title">Place it. Then express it.</h2><div class="math-line"><span class="orange">a =</span>${col(T1,'orange')}<span class="purple">b =</span>${col(T2,'purple')}</div><p>Drag the mint tip to the combined displacement. Write that same vector below.</p>`;task.append(vectorForm('<span class="mint">a + b</span> =',M.add(T1,T2)));if(s.attempts>1&&!s.transfer){const hint=document.createElement('button');hint.className='quiet';hint.textContent='Show a component hint';hint.style.marginTop='12px';hint.onclick=()=>{s.feedback='The horizontal sum is −2 + 3. The vertical sum is 1 + (−3). A negative result means left or down.';save();feedback();};task.append(hint);}}
  if(s.stage===5){task.innerHTML='<h2 id="task-title">One rule, now connected to a picture.</h2><p>You translated a move into a column vector, added two moves, and checked the result with fresh numbers.</p>'+rule()+'<p style="margin-top:20px">What feels true now?</p><div class="confidence" role="group" aria-label="Your mathematical confidence"></div><p class="footer-note">Your response stays on this device. There is no score.</p>';for(const label of ['I can see the movement','I can write the expression','I can explain why it works']){const b=document.createElement('button');b.textContent=label;b.classList.toggle('selected',s.confidence===label);b.setAttribute('aria-pressed',String(s.confidence===label));b.onclick=()=>{s.confidence=label;s.feedback='Saved. Seeing it, writing it, and explaining it are separate steps. This reflection helps identify what to practise next.';save();render();};task.querySelector('.confidence').append(b);}}
  $('next').textContent=['Name this move','Try combining moves','Write the sum','Try fresh numbers','See your discovery',''][s.stage];$('back').hidden=s.stage===0;$('next').hidden=!nextAllowed();feedback();draw();
 }
 function move(value){if(!canMove())return;const limit=s.stage===2?3:4,v=M.snap(value,-limit,limit);if(M.same(v,active()))return;
  if(s.stage===0){s.move=v;s.moved=true;s.moveNamed=false;s.inputs[1]=['',''];}
  else if(s.stage===2){s.b=v;s.bMoved=true;s.sumNamed=false;s.inputs[3]=['',''];}
  else{s.guess=v;s.transfer=false;}
  s.feedback='';save();render();
 }
 $('next').onclick=()=>{if(!nextAllowed())return;s.stage++;s.feedback='';s.attempts=0;save();render();$('title').setAttribute('tabindex','-1');$('title').focus();};
 $('back').onclick=()=>{if(s.stage===0)return;s.stage--;s.feedback='';save();render();$('title').setAttribute('tabindex','-1');$('title').focus();};
 $('restart').onclick=()=>{s=fresh();save();render();$('title').setAttribute('tabindex','-1');$('title').focus();};
 for(const[id,i]of [['horizontal',0],['vertical',1]])$(id).oninput=e=>{const v=[...active()];v[i]=Number(e.target.value);move(v);};
 $('handle').onkeydown=e=>{const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};if(!keys[e.key]||!canMove())return;e.preventDefault();move(M.add(active(),keys[e.key]));};
 function drag(e){const matrix=$('canvas').getScreenCTM();if(!matrix)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());let v=[(p.x-260)/36,(215-p.y)/36];if(s.stage===2)v=[v[0]-A[0],v[1]-A[1]];move(v);}
 $('handle').onpointerdown=e=>{if(!canMove()||e.button!==0)return;e.preventDefault();dragging=true;$('canvas').setPointerCapture(e.pointerId);drag(e);};
 $('canvas').onpointermove=e=>{if(dragging)drag(e);};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])$('canvas').addEventListener(event,()=>{dragging=false;});
 $('grid').setAttribute('aria-hidden','true');$('guides').setAttribute('aria-hidden','true');grid();render();
})();
