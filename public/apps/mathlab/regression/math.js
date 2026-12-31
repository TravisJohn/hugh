(function(root){
 const training=Object.freeze([[1,7],[2,10],[3,12],[4,16],[5,17],[6,21]].map(Object.freeze));
 const holdout=Object.freeze([[2.5,11.2],[5.5,19.1]].map(Object.freeze));
 const predict=(w,x)=>5+w*x;
 const mse=(w,data=training)=>data.reduce((sum,[x,y])=>sum+(predict(w,x)-y)**2,0)/data.length;
 const gradient=w=>training.reduce((sum,[x,y])=>sum+2*x*(predict(w,x)-y),0)/training.length;
 const step=(w,rate)=>w-rate*gradient(w);
 const optimum=training.reduce((sum,[x,y])=>sum+x*(y-5),0)/training.reduce((sum,[x])=>sum+x*x,0);
 root.RegressionMath={training,holdout,predict,mse,gradient,step,optimum};
})(globalThis);
