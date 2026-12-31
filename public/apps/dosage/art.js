import {interviewArt} from './plots.js';
import {interviews} from './interviews.js';
const ink='#202132', paper='#fffaf0', orange='#ff7346', lilac='#a28aff', yellow='#ffda55', blue='#77c9ff', mint='#67d5b5';
const g=(x,y,t,s=1,r=0,cls='')=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="${cls}">${t}</g></g>`;
const p=(d,f='none',w=3.5,c=ink)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
const box=(x,y,w,h,f=paper,r=10,b=3.5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke-width="${b}"/>`;
const oval=(x,y,rx,ry,f=ink,b=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke-width="${b}"/>`;
const dot=(x,y,r,f,b)=>oval(x,y,r,r,f,b);
const label=(x,y,t,size=16,color=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" stroke="none" font-weight="800" font-size="${size}">${t}</text>`;
const svg=(w,h,t)=>`<svg viewBox="0 0 ${w} ${h}" fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${t}</svg>`;
const star=(x,y,s=1,f=yellow)=>g(x,y,p('M0 -17 Q2 -2 14 0 Q2 2 0 17 Q-2 2 -14 0 Q-2 -2 0 -17Z',f,2.7),s,0,'twinkle');
const ticks=(x,y,r=0)=>g(x,y,p('M-10 -4l-8 -6M0 -9v-13M10 -4l8 -6','none',3.6),1,r);
const dash=d=>`<g stroke-dasharray="5 8">${p(d,'none',2.3)}</g>`;
const shadow=(x,y,w)=>`<g opacity=".12">${oval(x,y,w,8)}</g>`;
function file(color=yellow) {
  return p('M-26 -38H9L30 -17V33Q30 39 24 39H-25Q-30 39 -30 33V-32Q-30 -38 -26 -38Z',paper,3)+
    p('M9 -38V-23Q9 -17 15 -17H30Z',color,3)+box(-20,-10,38,10,color,2,0)+p('M-17 -5H14M-17 8H17M-17 21H4','none',3);
}
function lens(){
 return p('M20 23L53 64','none',17)+p('M20 23L53 64','none',10,orange)+dot(0,0,44,yellow,4.4)+dot(0,0,35,'#b3e5fa',3.5)+p('M-24 -3Q-21 -20 -5 -23M0 25Q18 26 24 9','none',5,'white');
}
function book(color){
 return p('M-106 -19H82Q104 -19 104 0T82 19H-106Q-99 0 -106 -19Z',paper,4)+p('M-93 -3H32M-77 6H58','none',2,'#d1bba3')+p('M-108 -22H88C119 -22 119 22 88 22H-108Q-113 18 -108 14H78C103 14 103 -14 78 -14H-108Q-113 -18 -108 -22Z',color,3.8)+p('M-65 -12V10L-55 3L-45 10V-12',orange,2.6);
}
function buddy(){
 return box(-68,-93,136,185,orange,68,4.8)+
 p('M-68 5V-25a68 68 0 0 1 136 0V5Q2 19 -68 5Z',paper,4.8)+
 oval(-43,-13,11,5,'#ffb39e')+oval(39,-13,11,5,'#ffb39e')+
 `<g class="blink">${oval(-27,-30,6,11)+oval(22,-30,6,11)}</g>`+
 p('M-13 -19Q-3 -16 8 -19Q6 -5 -3 -5Q-12 -5 -13 -19Z',ink,3)+p('M-9 -9Q-4 -15 3 -10Q-2 -3 -9 -9Z','#ff916e',0)+
 p('M47 31q-2 12 -11 21','none',6,'#ffb185');
}
function shoe(){
 return p('M0 0q1 27 -7 34','none',10)+p('M-17 25Q-4 18 8 29L7 49Q-8 55 -35 47Q-40 33 -17 25Z',paper,4)+p('M-35 41L7 44M-13 24l-3 7m-5 -4l-3 6','none',3);
}
function glove(){
 return p('M-10 11Q-25 1 -14 -6Q-20 -23 -7 -19Q1 -32 9 -18Q20 -20 16 -8Q26 1 11 12Q1 18 -10 11Z',paper,4)+p('M-7 -19l3 6M9 -18l-1 6','none',3);
}
export function hero(){
 return svg(540,300,
  shadow(293,277,172)+
  dash('M30 165C-7 66 118 38 106 84C97 115 32 52 183 33M407 214C483 228 539 166 484 160C457 157 474 216 522 113')+
  star(52,214,1.1,paper)+star(197,48,.74)+star(452,111,1.25)+star(496,243,.6,paper)+star(88,135,.44)+
  g(417,58,file(lilac),.82,17,'float')+g(107,210,file(yellow),.89,-16,'drift')+
  g(300,252,book(lilac),1.12,-2)+g(287,208,book(mint),1,3)+
  p('M238 149Q203 194 179 161M353 150Q401 153 400 112','none',10)+
  g(400,113,glove(),1,22,'wave')+
  g(294,111,buddy(),.99,10)+
  g(262,174,shoe(),1.1,13)+g(312,176,shoe(),1.05,-10)+
  g(136,110,lens(),1,1,'rock')+g(176,160,glove(),1,120)+
  ticks(353,42,39)+ticks(121,53,-20)+dot(190,237,3)+dot(466,68,3)+dot(67,62,3)+star(389,187,.54,paper));
}
function database(){
 let out='';
 for(const y of [35,5,-25])out+=g(0,y,p('M-51 -12V13a51 17 0 0 0 102 0V-12Z',y===35?'#8870e5':lilac,4)+oval(0,-12,51,17,'#d4c9ff',4)+dot(-32,8,3.5,ink)+p('M-20 12l9 2','none',4,paper));
 return out;
}
const bolt=()=>p('M6 -44L-30 5H-7L-15 43L28 -11H3L15 -44Z',yellow,4);
const dart=()=>p('M0 0L64 -61','none',6)+p('M44 -41L47 -61L70 -83L69 -64L89 -65L65 -42Z',yellow,4);
const target=()=>dot(0,0,60,orange,4)+dot(0,0,43,paper,3.8)+dot(0,0,26,orange,3.5)+dot(0,0,10,paper,3);
const curve=()=>p('M-97 48C-28 48 -46 -55 0 -55S28 48 97 48Z',blue,4)+p('M-31 48V-29Q0 -85 31 -29V48', '#9b8bfa',0)+p('M-97 48C-28 48 -46 -55 0 -55S28 48 97 48M-107 48H107','none',4)+dash('M0 -55V48M-31 -27V48M31 -27V48');
const vectors=()=>p('M-69 -33L-12 -54L50 -30L70 40L-24 50L-69 -33L50 -30L-24 50L-12 -54L70 40','none',3)+dot(-69,-33,14,lilac,4)+dot(-12,-54,12,paper,4)+dot(50,-30,18,orange,4)+dot(70,40,13,mint,4)+dot(-24,50,18,yellow,4);
const tiles=()=>g(-38,0,box(-37,-46,74,92,lilac,12,4)+label(0,16,'A',46),1,-12)+g(39,2,box(-37,-46,74,92,yellow,12,4)+label(0,16,'B',46),1,12);
const drawings={
 metrics:()=>g(-8,0,box(-44,-54,88,108,paper,12,4)+box(-22,-62,44,20,yellow,7,4)+
   p('M-27 -15l6 6 10 -13M-27 9l6 6 10 -13M1 -14H26M1 10H26M-27 33H3','none',5),1,-9)+g(37,30,check(),1,8,'float'),
 returns:()=>g(-17,-11,p('M-60 -43H41Q57 -43 57 -27V15Q57 31 41 31H-14L-36 51V31H-60Q-76 31 -76 15V-27Q-76 -43 -60 -43Z',paper,4)+
   dot(-35,-7,6)+dot(-10,-7,6)+dot(15,-7,6),.91,-6)+g(43,13,buddy(),.57,11,'float'),
 baskets:()=>g(0,6,box(-73,7,35,38,mint,6,4)+box(-18,-14,35,59,blue,6,4)+box(37,-59,35,104,orange,6,4)+
   p('M-87 46H86','none',5)+g(-39,-28,dot(0,0,25,yellow,4)+label(0,10,'$',30),1,-12,'float')),
 sql:()=>g(-10,-3,database(),1,-8)+g(41,10,bolt(),.94,9,'float'),
 accuracy:()=>g(-6,5,target()+g(0,0,dart(),.98,0,'aim'),.97),
 normal:()=>g(0,1,curve(),.93)+g(0,-47,dot(0,0,9,orange,3.5),1,0,'float'),
 ab:tiles, vectors, rag:()=>g(-20,0,file(),1.55,-12)+g(29,-4,lens(),1,6,'rock')
};
export function cover(id){
 const deck=interviews.find(t=>t.id===id);
 if(deck)return interviewArt(deck);
 return svg(360,174,shadow(180,151,74)+star(79,63,.8,id==='normal'?paper:yellow)+star(265,111,.65,paper)+
  dot(97,116,3)+dot(277,71,2.5)+g(180,85,drawings[id]())+ticks(id==='accuracy'?125:243,36,id==='accuracy'?-35:32));
}

const badge=(x,y,text,color=paper,w=148,cls='',size=15)=>g(x,y,box(-w/2,-20,w,40,color,11,3)+label(0,5,text,size),1,0,cls);
const note=(y,text,c,w=204)=>badge(180,y,text,c,w,'pop');
const arrow=(x,y,r=0)=>g(x,y,p('M-18 0H18M10 -8L18 0L10 8','none',4),1,r,'nudge');
function rag(i){
 const rows=['Shipping','Returns','Payments'];
 const stack=(x,active)=>rows.map((t,k)=>badge(x,61+k*60,t,k===1 && active?yellow:paper,124,k===1?'pulse':'')).join('');
 switch(i){
  case 0:return g(186,144,book(lilac),1.15,-5)+g(188,96,book(mint),1.05,4)+g(120,112,lens(),.98,2,'rock')+note(214,'Can I return these shoes?',paper,258);
  case 1:return g(71,120,file(),1.72,-7,'float')+arrow(159,120)+stack(264,true);
  case 2:return stack(81,true)+arrow(175,120)+g(267,117,vectors(),.81,0,'float')+badge(264,193,'[0.3, 0.8, …]',yellow,126,'pop',14);
  case 3:return g(177,114,vectors(),1.39)+g(234,55,lens(),.63,12,'seek')+badge(250,112,'Returns',yellow,109,'pop')+note(215,'Closest match',paper,159);
  case 4:return badge(98,48,'Question',blue,132)+label(180,55,'+',22)+badge(264,48,'Policy',yellow,124)+arrow(180,103,90)+g(180,170,buddy(),.56,0,'float');
  case 5:return g(178,113,box(-132,-73,264,138,paper,18,4)+label(0,-37,'Yes, if they’re unworn',18)+label(0,-10,'and within 30 days.',18)+badge(0,31,'Source · Returns',mint,175,'pulse'),1,-3,'pop')+g(293,188,check(),.85,0,'float');
 }
}
function check(){return dot(0,0,28,mint,3.5)+p('M-12 1L-4 10L14 -10','none',5)}
function example(id,i){
 const diagrams={
  sql: ['Orders','Product  ·  Units','Saturday only','Tea  12     Coffee  18','1st   Coffee  ·  18'],
  accuracy: ['90 / 100 correct','All 100 called safe','0 / 10 spam caught','8 / 10 flags correct','Precision or recall?'],
  normal:['Small errors are common','Mean','Standard deviation','≈ 68% within ±1 SD','Check for a long tail'],
  ab:['Which checkout?','Random assignment','Completion rate','How certain is the lift?'],
  vectors:['“Send it back”','[0.3, 0.8, …]','Near “returns”','Read the passage']
 };
 let picture=drawings[id]();
 if(id==='normal'){
  if(i===1)picture+=p('M0 42V-56','none',4,orange);
  if(i===2)picture=g(0,0,curve(),1.13,0,'stretch');
  if(i===4)picture=p('M-120 48C-98 48 -102 -55 -67 -55S-54 43 120 48Z',blue,4);
 }
 if(id==='accuracy' && i>0 && i<4){
  picture=Array.from({length:10},(_,k)=>dot(k%5*45-90,Math.floor(k/5)*51-29,17,k<[0,9,0,8][i]?mint:orange,3)).join('');
 }
 if(id==='sql' && i>0){
  const rows=[['Item','Day','Units'],['Tea','Sat','12'],['Coffee','Sat','10'],['Milk','Sun','4'],['Coffee','Sat','8']];
  if(i>1)rows.splice(3,1);
  if(i>2){rows[2][2]='18'; rows.pop()}
  if(i===4)rows.splice(1,1);
  picture=rows.map((r,k)=>g(0,(k-(rows.length-1)/2)*32,box(-110,-16,220,32,k===0?lilac:paper,4,2)+r.map((val,x)=>label(x*70-70,5,val,14)).join(''),1,0,'pop')).join('');
 }
 if(id==='ab'&&i>0)picture+=badge(0,58,i===1?'50%     50%':'20%     22%',paper,161,'pop');
 if(id==='vectors'&&i>1)picture+=g(50,-30,lens(),.72,0,'rock');
 return g(180,92,picture,1,0,'drift')+note(206,diagrams[id][i],paper,246);
}
export function scene(id,i){
 const deck=interviews.find(t=>t.id===id);
 if(deck)return interviewArt(deck,i);
 return svg(360,248,star(24,22,.68)+star(333,201,.62,paper)+dot(329,33,3)+dot(40,189,2.8)+
   (id==='rag'?rag(i):example(id,i)));
}

