(function(root){
 const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;};
 const rat=(n,d=1)=>{if(!Number.isInteger(n)||!Number.isInteger(d)||d===0)throw Error('Invalid rational');if(d<0){n=-n;d=-d;}const g=gcd(n,d);return[n/g,d/g];};
 const sub=(a,b)=>rat(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);
 const div=(a,b)=>rat(a[0]*b[1],a[1]*b[0]);
 const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const str=a=>a[1]===1?String(a[0]):`${a[0]}/${a[1]}`;
 const zero=a=>a[0]===0;
 const isolate=e=>zero(e.b)&&eq(e.a,[1,1]);
 const apply=(e,op)=>op==='subtract'?{a:e.a,b:[0,1],c:sub(e.c,e.b)}:{a:[1,1],b:div(e.b,e.a),c:div(e.c,e.a)};
 const rule=x=>3*x+2;
 const pipeline=(x,ops,undo=false)=>ops.reduce((v,op)=>op===null?v:op==='times3'?v*3:op==='plus2'?v+2:op==='minus2'?v-2:op==='divide3'?v/3:v,x);
 const number=v=>String(v).trim()!==''&&Number.isFinite(Number(v))?Number(v):null;
 const left=e=>`${eq(e.a,[1,1])?'x':`${str(e.a)}x`}${zero(e.b)?'':` + ${str(e.b)}`}`;
 const worked=(e,op)=>{
  const after=apply(e,op),amount=str(op==='subtract'?e.b:e.a),coefficient=eq(e.a,[1,1])?'x':`${str(e.a)}x`;
  const subtraction=op==='subtract';
  return {
   operation:op,amount,before:[left(e),str(e.c)],after,
   applied:subtraction?[`(${left(e)}) − ${amount}`,`${str(e.c)} − ${amount}`]:[`(${left(e)}) ÷ ${amount}`,`${str(e.c)} ÷ ${amount}`],
   grouped:subtraction?`${coefficient} + (${str(e.b)} − ${amount})`:`(${str(e.a)} ÷ ${amount}) × x${zero(e.b)?'':` + (${str(e.b)} ÷ ${amount})`}`,
   neutral:[subtraction?`${coefficient} + 0`:`1 × x${zero(after.b)?'':` + ${str(after.b)}`}`,str(after.c)],
   result:[left(after),str(after.c)],
   leftArithmetic:subtraction?[`${str(e.b)} − ${amount} = 0`]:[`${str(e.a)} ÷ ${amount} = 1`,...(zero(e.b)?[]:[`${str(e.b)} ÷ ${amount} = ${str(after.b)}`])],
   rightArithmetic:subtraction?`${str(e.c)} − ${amount} = ${str(after.c)}`:`${str(e.c)} ÷ ${amount} = ${str(after.c)}`,
   why:subtraction?`Subtracting ${amount} undoes adding ${amount}. The two constants add to zero; the x term stays.`:`Divide every term on the left by ${amount}, and divide the whole right side by ${amount}. The coefficient of x becomes 1.`,
   cleanup:subtraction?`Adding 0 changes nothing, so ${coefficient} + 0 can be written as ${coefficient}.`:'Multiplying x by 1 leaves x unchanged, so 1 × x can be written as x.'
  };
 };
 const algebraQuestion=(mode,serial)=>{
  if(!['repeat','varied','mixed'].includes(mode)||!Number.isSafeInteger(serial)||serial<0)throw Error('Invalid practice selection');
  const sequence=[5,2,7,4,9,3,8,6,10,1];
  let x=((sequence[serial%10]+Math.floor(serial/10)*3-1)%12)+1;
  const a=mode==='repeat'?3:2+(serial%5),b=mode==='repeat'?2:1+(Math.floor(serial/3)%8),subtract=mode==='mixed'&&serial%2===1;
  if(subtract)x=Math.max(x,Math.ceil((b+1)/a));
  const c=a*x+(subtract?-b:b),sign=subtract?'−':'+';
  return {mode,serial,a,b,c,x,subtract,sign,left:`${a}x ${sign} ${b}`,equation:`${a}x ${sign} ${b} = ${c}`};
 };
 const algebraSteps=q=>{
  const undo=q.subtract?'+':'−',operation=q.subtract?'Add':'Subtract',relation=q.subtract?'to':'from',product=q.a*q.x;
  return [
   {title:'Start with the equation',equation:q.equation,reason:`x is the input distance in kilometres. We want this model to produce ${q.c} minutes.`},
   {title:`${operation} ${q.b} ${relation} both sides`,equation:`(${q.left}) ${undo} ${q.b} = ${q.c} ${undo} ${q.b}`,reason:`Undo ${q.subtract?'subtracting':'adding'} ${q.b}. Do the same operation to the whole left side and the whole right side, so they stay equal.`},
   {title:'Calculate the numbers on each side',equation:`${q.a}x + 0 = ${product}`,reason:`On the left, ${q.subtract?`−${q.b} + ${q.b}`:`${q.b} − ${q.b}`} = 0. On the right, ${q.c} ${undo} ${q.b} = ${product}. The x term stays.`},
   {title:'Remove the + 0',equation:`${q.a}x = ${product}`,reason:`Adding zero changes nothing, so ${q.a}x + 0 is simply ${q.a}x.`},
   {title:`Divide both sides by ${q.a}`,equation:`(${q.a}x) ÷ ${q.a} = ${product} ÷ ${q.a}`,reason:`${q.a}x means ${q.a} × x. Divide both sides by ${q.a} to undo that multiplication.`},
   {title:'Calculate both divisions',equation:`1 × x = ${q.x}`,reason:`${q.a} ÷ ${q.a} = 1, so the left becomes 1 × x. On the right, ${product} ÷ ${q.a} = ${q.x}.`},
   {title:'Write the input and check it',equation:`x = ${q.x}`,reason:`Multiplying by 1 leaves x unchanged. Check in the original model: ${q.a} × ${q.x} ${q.sign} ${q.b} = ${q.c} minutes.`}
  ];
 };
 root.FoundationMath={rat,sub,div,eq,str,zero,isolate,apply,rule,pipeline,number,worked,algebraQuestion,algebraSteps};
})(globalThis);
