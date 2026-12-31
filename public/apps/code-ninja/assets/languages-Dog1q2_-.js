var e=Math.PI/180;function t(t){return t*e}function n(e){return Math.hypot(e.x2-e.x1,e.y2-e.y1)}function r(e,t=!0){let n=t?{minX:0,minY:0,maxX:0,maxY:0}:{minX:1/0,minY:1/0,maxX:-1/0,maxY:-1/0};for(let t of e)n.minX=Math.min(n.minX,t.x1,t.x2),n.minY=Math.min(n.minY,t.y1,t.y2),n.maxX=Math.max(n.maxX,t.x1,t.x2),n.maxY=Math.max(n.maxY,t.y1,t.y2);return Number.isFinite(n.minX)?n:{minX:0,minY:0,maxX:0,maxY:0}}function i(e,t,n,r=24,i=1.5){let a=Math.max(e.maxX-e.minX,1),o=Math.max(e.maxY-e.minY,1),s=Math.min((t-r*2)/a,(n-r*2)/o,i),c=(e.minX+e.maxX)/2,l=(e.minY+e.maxY)/2;return{scale:s,originX:t/2-c*s,originY:n/2+l*s}}function a(e,t,n){return{x:e.originX+t*e.scale,y:e.originY-n*e.scale}}function o(e){let n=Math.min(Math.max(Math.floor(e.depth),0),14),r=[],i=0,a=(o,s,c,l,u)=>{if(u>=n)return;let d=c+(e.bend?e.bend(u,i):0);i++;let f=o+Math.cos(t(d))*l,p=s+Math.sin(t(d))*l;r.push({x1:o,y1:s,x2:f,y2:p,generation:u}),a(f,p,d+e.angle,l*e.shrink,u+1),a(f,p,d-e.angle,l*e.shrink,u+1)};return a(0,0,90,e.trunk,0),r}var s={barkColor:[74,92,86],tipColor:[62,240,176],trunkWidth:10,glow:12,blossomRate:0,blossomColor:`#e5383b`},c=(e,t,n)=>e+(t-e)*n;function l(e){let t=Math.sin(e*12.9898)*43758.5453;return t-Math.floor(t)}function u(e,t,n,r,i=s){if(t.length===0)return;let o=0;for(let e of t)o=Math.max(o,e.generation);let u=Array.from({length:o+1},()=>[]);for(let e of t)u[e.generation].push(e);e.save(),e.lineCap=`round`;for(let t=0;t<=o;t++){let s=Math.min(Math.max(r-t,0),1);if(s<=0)break;let l=o===0?1:t/o,[d,f,p]=i.barkColor.map((e,t)=>Math.round(c(e,i.tipColor[t],l**1.6)));e.strokeStyle=`rgb(${d},${f},${p})`,e.lineWidth=Math.max(.7,i.trunkWidth*n.scale*(1-l)**1.7+.6);let m=i.glow>0&&l>.6;e.shadowColor=m?`rgba(${i.tipColor.join(`,`)},0.55)`:`transparent`,e.shadowBlur=m?i.glow*l:0,e.beginPath();for(let r of u[t]){let t=a(n,r.x1,r.y1),i=a(n,c(r.x1,r.x2,s),c(r.y1,r.y2,s));e.moveTo(t.x,t.y),e.lineTo(i.x,i.y)}e.stroke()}i.blossomRate>0&&r>=o+1&&(e.shadowColor=i.blossomColor,e.shadowBlur=8,e.fillStyle=i.blossomColor,u[o].forEach((t,r)=>{if(l(r+1)>i.blossomRate)return;let o=a(n,t.x2,t.y2);e.beginPath(),e.arc(o.x,o.y,1.2+l(r+7)*1.8,0,Math.PI*2),e.fill()})),e.restore()}function d(e){let t=Math.min(window.devicePixelRatio||1,2),n=e.getBoundingClientRect(),r=Math.max(1,Math.round(n.width)),i=Math.max(1,Math.round(n.height));return(e.width!==r*t||e.height!==i*t)&&(e.width=r*t,e.height=i*t),{width:r,height:i,dpr:t}}var f=e=>e>=`0`&&e<=`9`;function p(e,t){let n=new Set(t.keywords),r=t.identExtra??``,i=e=>/[A-Za-z_]/.test(e),a=e=>/[A-Za-z0-9_]/.test(e)||e!==``&&r.includes(e),o=[],s=(e,t)=>{let n=o[o.length-1];e===`plain`&&n?.kind===`plain`?n.text+=t:o.push({kind:e,text:t})},c=0;for(;c<e.length;){let r=e.slice(c);if(t.lineComments.find(e=>r.startsWith(e))){let t=e.indexOf(`
`,c),n=t===-1?e.length:t;s(`com`,e.slice(c,n)),c=n;continue}if(t.blockComment&&r.startsWith(t.blockComment[0])){let n=e.indexOf(t.blockComment[1],c+t.blockComment[0].length),r=n===-1?e.length:n+t.blockComment[1].length;s(`com`,e.slice(c,r)),c=r;continue}let o=t.quotes.find(e=>r.startsWith(e));if(o){let t=c+o.length;for(;t<e.length&&!e.startsWith(o,t);)t+=e[t]===`\\`?2:1;let n=Math.min(t+o.length,e.length);s(`str`,e.slice(c,n)),c=n;continue}let l=e[c];if(f(l)){let t=c;for(;t<e.length&&(f(e[t])||e[t]===`.`);)t++;s(`num`,e.slice(c,t)),c=t;continue}if(i(l)){let t=c;for(;t<e.length&&a(e[t]);)t++;let r=e.slice(c,t);n.has(r)?s(`kw`,r):e[t]===`(`?s(`fn`,r):s(`plain`,r),c=t;continue}s(`plain`,l),c++}return o}function m(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function h(e,t){let n=[``];for(let r of p(e,t))r.text.split(`
`).forEach((e,t)=>{if(t>0&&n.push(``),e===``)return;let i=m(e);n[n.length-1]+=r.kind===`plain`?i:`<span class="tk-${r.kind}">${i}</span>`});return n.map(e=>`<span class="line">${e||` `}</span>`).join(``)}var g={lineComments:[`//`],blockComment:[`/*`,`*/`],quotes:[`"`,`'`,"`"]},_=[{id:`javascript`,file:`tree.js`,name:`JavaScript`,character:`The language of the dojo. Draw a line, turn, and let the function call itself.`,spec:{...g,keywords:[`function`,`if`,`return`,`const`,`let`]},code:`function tree(length, depth) {
  if (depth === 0) return
  forward(length)
  save(); left(25);  tree(length * 0.7, depth - 1); restore()
  save(); right(25); tree(length * 0.7, depth - 1); restore()
}

tree(120, 10)`},{id:`python`,file:`tree.py`,name:`Python`,character:`Reads almost like the sentence you would say out loud. The turtle comes in the box.`,spec:{keywords:[`def`,`if`,`return`,`import`,`from`,`for`,`in`],lineComments:[`#`],quotes:[`"`,`'`]},code:`from turtle import *

def tree(length, depth):
    if depth == 0:
        return
    forward(length)
    left(25);  tree(length * 0.7, depth - 1)
    right(50); tree(length * 0.7, depth - 1)
    left(25);  backward(length)

tree(120, 10)`},{id:`haskell`,file:`Tree.hs`,name:`Haskell`,character:`No drawing at all: you describe what a tree is, and the list of branches simply exists.`,spec:{keywords:[`where`,`let`,`in`,`if`,`then`,`else`,`data`,`type`],lineComments:[`--`],quotes:[`"`],identExtra:`'`},code:`tree :: Point -> Angle -> Double -> Int -> [Branch]
tree _ _ _ 0 = []
tree p a len d = (p, q) : left ++ right
  where
    q     = p .+ polar len a
    left  = tree q (a + 25) (len * 0.7) (d - 1)
    right = tree q (a - 25) (len * 0.7) (d - 1)`},{id:`lisp`,file:`tree.scm`,name:`Lisp`,character:`Code made of lists, so programs can build programs. Count the parentheses, find the calm.`,spec:{keywords:[`define`,`if`,`let`,`cons`,`append`,`list`],lineComments:[`;`],quotes:[`"`],identExtra:`-?!*`},code:`(define (tree p angle len depth)
  (if (zero? depth)
      '()
      (let ((q (move p angle len)))
        (cons (list p q)
              (append (tree q (+ angle 25) (* len 0.7) (- depth 1))
                      (tree q (- angle 25) (* len 0.7) (- depth 1)))))))`},{id:`elixir`,file:`tree.ex`,name:`Elixir`,character:`Pattern matching picks the right version of the function, so the stopping rule is its own line.`,spec:{keywords:[`def`,`do`,`end`,`defmodule`,`when`],lineComments:[`#`],quotes:[`"`],identExtra:`?!`},code:`def tree(_p, _angle, _len, 0), do: []

def tree(p, angle, len, depth) do
  q = move(p, angle, len)
  [{p, q}
   | tree(q, angle + 25, len * 0.7, depth - 1) ++
     tree(q, angle - 25, len * 0.7, depth - 1)]
end`},{id:`prolog`,file:`tree.pl`,name:`Prolog`,character:`You state facts and rules about trees. Prolog works out the branches by itself.`,spec:{keywords:[`is`],lineComments:[`%`],quotes:[`"`,`'`]},code:`tree(_, _, _, 0, []).
tree(P, A, L, D, [P-Q | Branches]) :-
    D > 0,
    move(P, A, L, Q),
    A1 is A + 25, A2 is A - 25,
    L1 is L * 0.7, D1 is D - 1,
    tree(Q, A1, L1, D1, Left),
    tree(Q, A2, L1, D1, Right),
    append(Left, Right, Branches).`},{id:`apl`,file:`triangle.apl`,name:`APL`,character:`One line, special symbols. Glue a pattern to two copies of itself, four times: a Sierpinski triangle.`,spec:{keywords:[],lineComments:[`⍝`],quotes:[`'`]},code:`⍝ a triangle is three smaller triangles
' ▲'[1+{(⍵,⍵)⍪⍵,0×⍵}⍣4⊢1 1⍴1]`},{id:`glsl`,file:`fractal.glsl`,name:`GLSL`,character:`Shaders forbid recursion entirely, so ninjas fold space in a loop and run it on every pixel at once.`,spec:{...g,keywords:[`for`,`int`,`float`,`vec2`,`vec3`,`vec4`,`return`,`void`,`out`,`in`,`uniform`]},code:`// recursion is not allowed on the GPU: fold space instead
float fractal(vec2 p) {
  float scale = 1.0;
  for (int i = 0; i < 10; i++) {
    p = abs(p) - vec2(0.5, 0.25);   // mirror: one branch becomes two
    p *= 1.6;  scale *= 1.6;        // zoom into the smaller copy
  }
  return length(p) / scale;
}`},{id:`brainfuck`,file:`leaf.bf`,name:`Brainfuck`,character:`Eight symbols, nothing else. This prints a single leaf. A whole tree is left as a lifelong exercise.`,spec:{keywords:[],lineComments:[],quotes:[]},code:`++++++[>+++++++<-]>.   prints: *`}];export{u as a,r as c,n as d,t as f,p as i,i as l,m as n,d as o,h as r,o as s,_ as t,a as u};