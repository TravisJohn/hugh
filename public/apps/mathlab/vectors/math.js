(function(root){
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const snap=(v,min=-4,max=4)=>v.map(n=>clamp(Math.round(n),min,max));
 const same=(a,b)=>a.length===2&&b.length===2&&a.every((n,i)=>n===b[i]);
 const parse=(x,y)=>{if(String(x).trim()===''||String(y).trim()==='')return null;const v=[Number(x),Number(y)];return v.every(Number.isInteger)?v:null;};
 root.VectorMath={add,clamp,snap,same,parse};
})(globalThis);
