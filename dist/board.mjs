export const stencils={
  forward:[[0,1],[-1,1],1],
  backward:[[-1,0],[-1,1],1],
  derivative:[[-1,1],[-1,1],2],
  forwardThree:[[0,1,2],[-3,4,-1],2],
  backwardThree:[[-2,-1,0],[1,-4,3],2],
  forwardFive:[[0,1,2,3,4],[-25,48,-36,16,-3],12],
  backwardFive:[[-4,-3,-2,-1,0],[3,-16,36,-48,25],12],
  fivePoint:[[-2,-1,1,2],[1,-8,8,-1],12]
};

export function differentiate(method,x,h,evaluate,table) {
  const [offsets,weights,divisor]=stencils[method];
  if(h<=0||x+h===x||x-h===x) throw Error('El paso h debe ser positivo y distinguible alrededor de x.');
  const rows=offsets.map((offset,i)=>{
    const point=x+offset*h;
    const y=evaluate(point);
    return [offset,point,y,weights[i],weights[i]*y];
  });
  const estimate=rows.reduce((sum,row)=>sum+row[4],0)/(divisor*h);
  const points=table??Array.from({length:121},(_,i)=>{
    const point=x+(i/15-4)*h;
    try{return [point,evaluate(point)];}catch{return [point,NaN];}
  });
  return {estimate,rows,points,markers:rows.map(([,point,y])=>[point,y]),divisor};
}

export function romberg(f,a,b,levels){
  const matrix=[];
  let base=(b-a)/2*(f(a)+f(b));
  for(let i=0;i<levels;i++){
    const n=2**i, h=(b-a)/n;
    if(i){
      let added=0;
      for(let j=1;j<n;j+=2) added+=f(a+j*h);
      base=base/2+h*added;
    }
    const row=[base];
    for(let j=1;j<=i;j++){
      row[j]=row[j-1]+(row[j-1]-matrix[i-1][j-1])/(4**j-1);
    }
    matrix.push(row);
  }
  return matrix;
}

function legendre(n,x){
  let previous=0, value=1;
  for(let k=1;k<=n;k++){
    const next=((2*k-1)*x*value-(k-1)*previous)/k;
    previous=value;value=next;
  }
  return [value,n*(x*value-previous)/(x*x-1)];
}

export function gaussian(f,a,b,n){
  const nodes=[];
  const midpoint=a/2+b/2, scale=b/2-a/2;
  for(let i=0;i<Math.ceil(n/2);i++){
    let t=Math.cos(Math.PI*(i+.75)/(n+.5));
    for(let step=0;step<30;step++){
      const [value,slope]=legendre(n,t);
      const next=t-value/slope;
      const change=Math.abs(next-t);
      t=next;
      if(change<4*Number.EPSILON) break;
      if(step===29) throw Error('No se pudieron calcular los nodos de Gauss-Legendre.');
    }
    if(i===n-1-i) t=0;
    const [,slope]=legendre(n,t);
    const weight=2/((1-t*t)*slope*slope);
    nodes.push([-t,weight]);
    if(t!==0) nodes.push([t,weight]);
  }
  nodes.sort((left,right)=>left[0]-right[0]);
  return nodes.map(([t,w],i)=>{
    const x=midpoint+scale*t, y=f(x);
    return [i+1,t,x,w,y,scale*w*y];
  });
}
