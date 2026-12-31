(function(root){
  const loss=x=>x*x;
  const gradient=x=>2*x;
  const next=(x,rate)=>x-rate*gradient(x);
  const direction=x=>Math.abs(x)<1e-9?'stay':x>0?'left':'right';
  const change=(before,after)=>Math.abs(loss(after)-loss(before))<1e-9?'same':loss(after)<loss(before)?'lower':'higher';
  root.MathLabMath={loss,gradient,next,direction,change};
})(typeof globalThis!=='undefined'?globalThis:window);
