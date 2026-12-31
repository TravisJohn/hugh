// All charts use the same coordinate system. The numerical examples match the plotted data.
const night='var(--plot-ink,#202132)', coral='#ff7446', jade='#5acda5', purple='#9986fb',cream='#fffaf0';
const shape=(x,y,w,h,fill=cream,r=5,stroke=2.5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke-width="${stroke}"/>`;
const word=(x,y,text,size=16,weight=760)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${night}" font-size="${size}" font-weight="${weight}" stroke="none">${text}</text>`;
const path=(d,color=night,width=3,dashed=false)=>`<path d="${d}" stroke="${color}" stroke-width="${width}" ${dashed?'stroke-dasharray="5 6"':''}/>`;
const point=(x,y,c=coral,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="2.4"/>`;
const picture=body=>`<svg class="diagram" viewBox="0 0 360 228" aria-hidden="true" fill="none" stroke="${night}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const onFill=(...labels)=>`<g fill="#202132" style="--plot-ink:#202132">${labels.join('')}</g>`;
const frame=(x,y)=>path('M49 32V183H317')+word(80,21,y,15)+word(189,220,x,15);
const axis=(a,b)=>word(45,202,a,14)+word(315,202,b,14);
const scale=(x,y)=>[49+268*x,183-151*y];
function metricPlot(id){
 if(id==='elbow'){
  const pts=[100,55,25,21,18].map((v,i)=>[57+62*i,183-v*1.42]);
  return frame('Clusters (k)','Inertia')+path('M'+pts.join(' L'),night,4)+pts.map(([x,y],i)=>point(x,y,i===2?coral:cream,i===2?9:5)+word(x,201,i+1,14)).join('')+word(182,120,'k = 3');
 }
 if(id==='matrix'){
  return word(207,22,'Predicted')+word(154,47,'−')+word(259,47,'+')+word(49,132,'Actual')+word(88,94,'−')+word(88,171,'+')+
   [86,4,2,8].map((v,i)=>{
    const x=104+i%2*104,y=54+Math.floor(i/2)*76;
    return shape(x,y,99,71,i===0||i===3?jade:'#ffba98',9)+onFill(word(x+49,y+34,v,25),word(x+49,y+56,['True −','False +','False −','True +'][i],14));
   }).join('');
 }
 if(id==='silhouette'){
  return path('M49 183H317M183 23V183',night,2.5)+[-1,0,1].map((v,i)=>word(49+134*i,201,v,14)).join('')+
   [.88,.82,.76,.64,.6,.5,.36,.22,-.16].map((s,i)=>shape(183+134*Math.min(0,s),30+i*15+(i>3?10:0),134*Math.abs(s),12,s<0?coral:i<4?purple:jade,3,1.6)).join('')+
   word(100,69,'Cluster A',15)+word(100,135,'Cluster B',15)+word(180,220,'Silhouette score',15);
 }
 if(id==='residuals'){
  return frame('Predicted sales','Residual')+path('M49 107H317',night,2,true)+word(34,112,0,14)+word(32,57,'+',18)+word(32,173,'−',18)+
   [2,-4,7,-8,10,3,-15,12,20,-23,8,-18,35,-25,10,-39,42,-32,50,-48,60,-63].map((v,i)=>point(61+i*11.7,107-v,v>0?purple:coral,4.5)).join('');
 }
 if(['calibration','prcurve','roc'].includes(id)){
  const plots={
   calibration:['Predicted probability','Observed rate',[[.08,.07],[.3,.23],[.5,.46],[.8,.6],[.94,.85]],3],
   prcurve:['Recall','Precision',[[0,1],[.3,.96],[.5,.85],[.65,.8],[.8,.6],[.91,.4],[1,.15]],4],
   roc:['False positive rate','True positive rate',[[0,0],[.025,.4],[.1,.8],[.35,.92],[.6,.98],[1,1]],2]
  };
  const [x,y,values,k]=plots[id],pts=values.map(a=>scale(...a)),[cx,cy]=pts[k];
  return frame(x,y)+axis('0','1')+word(32,37,'1',14)+(id==='prcurve'?'':path('M49 183L317 32','#716880',2,true))+
   path(`M49 ${cy}H${cx}V183`,'#7f6957',2,true)+path('M'+pts.join(' L'),night,3.6)+point(cx,cy,coral,8)+
   word(id==='roc'?146:208,cy-18,values[k].map(v=>Math.round(100*v)+'%').join(' , '),15);
 }
}
const bell=(width,amp,shift=0)=>'M'+Array.from({length:91},(_,i)=>[45+i*3,(177-amp*Math.exp(-.5*((i-45-shift)/width)**2)).toFixed(1)]).join(' L');
function statPlot(id){
 const base=path('M38 177H322');
 if(id==='zscore')return base+path(bell(13,131),night,4)+path('M180 177V46M258 177V159',night,2,true)+point(258,159)+word(255,132,'z = +2',18)+[50,60,70,80,90].map((v,i)=>word(102+i*39,200,v,14)).join('');
 if(id==='spread')return base+path(bell(17,72),purple,5)+path(bell(8.5,144),night,4)+word(180,202,'Same mean')+word(139,59,'A')+word(252,122,'B');
 if(id==='kurtosis')return word(180,29,'Contribution to fourth moment',16)+[1,2,3].map((z,i)=>{
  const y=52+49*i;
  return word(64,y+17,z+' SD',15)+shape(96,y,Math.pow(z,4)*2.45,23,coral,2,1.7)+word(116+Math.pow(z,4)*2.45,y+18,Math.pow(z,4),16);
 }).join('')+word(180,211,'Distance raised to power 4',15);
 if(id==='skew')return base+[6,12,10,7,4,3,2,2,1,1,1].map((v,i)=>shape(48+i*24,177-v*11,21,v*11,i>5?coral:purple,3,2)).join('')+word(240,91,'Long right tail')+path('M220 104l53 31 -13 -1m13 1 -5 -12')+word(180,202,'Wait time');
 if(id==='iqr')return path('M50 115H266M50 99v32M266 99v32')+shape(84,82,80,66,jade,6)+path('M124 82V148')+point(304,115)+word(84,169,'10')+word(164,169,'30')+word(304,92,'65')+word(124,61,'IQR = 20')+word(288,173,'Fence 60',14)+path('M284 79V152',night,2,true);
}
function modelPlot(id){
 if(id==='linear'||id==='logit'){
  return frame('Input',id==='linear'?'Prediction':'Probability')+
   (id==='linear'?path('M58 170L306 39',night,4)+[0,15,-18,8,-13,15,3,-10,22,-11].map((v,i)=>point(65+i*26,166-i*13.7+v,purple,5)).join(''):
   word(34,37,1)+word(34,185,0)+path('M50 182C195 182 150 32 317 32',night,4)+path('M50 107H317',night,2,true)+point(183,107));
 }
 if(id==='kmeans'){
  return [[100,80,purple],[180,160,jade],[260,75,coral]].map(([x,y,c])=>
   [[-32,-12],[28,3],[-11,-29],[4,22],[-21,20],[32,-17]].map(([dx,dy])=>point(x+dx,y+dy,c,8)).join('')+path(`M${x-8} ${y}h16m-8 -8v16`,night,4)).join('');
 }
 if(['tree','forest','params'].includes(id)){
  const treeFigure=path('M0 0L-46 48M0 0L46 48M-46 48L-74 102M-46 48L-18 102M46 48L18 102M46 48L74 102',night,5)+
   point(0,0,cream,18)+point(-46,48,purple,15)+point(46,48,coral,15)+[-74,-18,18,74].map(x=>point(x,102,jade,12)).join('');
  return (id==='forest'?[82,180,278]:[180]).map(x=>`<g transform="translate(${x} ${id==='forest'?72:47}) scale(${id==='forest'?.53:1.28})">${treeFigure}</g>`).join('')+(id==='forest'?word(180,182,'Combine predictions',17):'');
 }
 if(id==='validation')return [0,1,2].map(i=>[0,1,2].map(j=>shape(61+j*81,34+i*49,77,43,i===j?coral:cream)+onFill(word(99+j*81,60+i*49,i===j?'Check':'Train',15))).join('')).join('')+word(180,210,'3 folds');
 if(id==='searchcv')return Array.from({length:20},(_,i)=>shape(79+i%5*42,29+Math.floor(i/5)*42,36,36,i===7?coral:cream,7)).join('')+word(180,217,'5 rates × 4 depths');
 if(id==='penalty')return [110,63,40,17].map((v,i)=>shape(55+i*66,170-v,24,v,purple)+shape(80+i*66,170-v*.56,24,v*.56,jade)).join('')+word(180,202,'Before and after shrinkage');
}
export function interviewArt(t,i=0){
 const diagram=metricPlot(t.id)||statPlot(t.id)||modelPlot(t.id);
 const text=t.caption||t.mark;
 const words=text.split(' → ');
 const journey=words.length===3?words.map((w,k)=>shape(75,12+73*k,210,53,[cream,'#c4e3ff','#9fdfc7'][k],14)+onFill(word(180,45+73*k,w,18))+(k<2?path('M180 '+(65+73*k)+'v20'):'' )).join(''):'';
 const card=text=>shape(19,61,322,106,cream,22,3.5)+onFill(word(180,122,text,Math.min(23,492/text.length)));
 if(i===2)return picture(shape(114,40,132,135,cream,28,4)+onFill(word(180,136,'?',82))+point(98,55,coral,9)+point(261,159,purple,12)+word(180,207,'Interview practice',16));
 if(!i)return picture(diagram||journey||card(t.mark));
 return picture(card(text)+word(180,201,t.title,16));
}
