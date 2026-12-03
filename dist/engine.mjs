import {stencils,differentiate,romberg,gaussian} from './board.mjs';
const functions = {sin:Math.sin,cos:Math.cos,tan:Math.tan,sqrt:Math.sqrt,exp:Math.exp,ln:Math.log,log:Math.log10,abs:Math.abs,asin:Math.asin,acos:Math.acos,atan:Math.atan};
export function expression(source) {
  const normalized = source.toLowerCase().replaceAll('−','-').replaceAll('×','*').replaceAll('·','*').replaceAll('÷','/').replaceAll('²','^2').replaceAll('³','^3').replaceAll('π','pi').replaceAll('**','^').replace(/\bsen\b/g,'sin').replace(/\s+/g,'');
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|./g) ?? [];
  if(tokens.length > 300) throw Error('La expresión es demasiado larga.');
  let i=0;
  function atom() {
    const token=tokens[i++];
    if(token==='(') {
      const inside=sum();
      if(tokens[i++]!==')') throw Error('Revisa los paréntesis.');
      return inside;
    }
    if(token && !Number.isNaN(Number(token))) return ()=>Number(token);
    if(token==='x') return x=>x;
    if(token==='y') return (x,y)=>y;
    if(token==='e') return ()=>Math.E;
    if(token==='pi') return ()=>Math.PI;
    if(Object.hasOwn(functions,token) && tokens[i]==='(') {
      const arg=atom();
      return (x,y)=>functions[token](arg(x,y));
    }
    throw Error('Expresión inválida cerca de «'+(token??'fin')+'». Usa potencias con ^ y funciones como sin(x).');
  }
  function unary() {
    const sign=tokens[i];
    if(sign==='-'||sign==='+') {
      i++;
      const arg=unary();
      return sign==='-' ? (x,y)=>-arg(x,y) : arg;
    }
    const base=atom();
    if(tokens[i]!=='^') return base;
    i++;
    const power=unary();
    return (x,y)=>base(x,y)**power(x,y);
  }
  function product() {
    let result=unary();
    while(i<tokens.length) {
      const op=tokens[i];
      if(op==='*'||op==='/') i++;
      else if(!/^[a-z(]/.test(op)) break;
      const left=result, right=unary();
      result=op==='/' ? (x,y)=>left(x,y)/right(x,y) : (x,y)=>left(x,y)*right(x,y);
    }
    return result;
  }
  function sum() {
    let result=product();
    while(tokens[i]==='+'||tokens[i]==='-') {
      const op=tokens[i++], left=result, right=product();
      result=op==='+' ? (x,y)=>left(x,y)+right(x,y) : (x,y)=>left(x,y)-right(x,y);
    }
    return result;
  }
  const compiled=sum();
  if(i!==tokens.length) throw Error('Revisa la expresión después de «'+tokens[i-1]+'».');
  return compiled;
}
const finite=value=>{
  if(!Number.isFinite(value)) throw Error('Se obtuvo un valor fuera del dominio real o del rango numérico.');
  return value;
};
const numeric=(value,name)=>{
  if(value===undefined || String(value).trim()==='' || !Number.isFinite(Number(value))) throw Error('Revisa el campo '+name+'.');
  return Number(value);
};
const diff=(f,x,h)=>finite((f(x+h)-f(x-h))/(2*h));
export const methods={
  bisection:['Bisección','Reduce a la mitad un intervalo con cambio de signo. Si la función es continua, ese intervalo contiene una raíz.'],
  newton:['Newton-Raphson','Usa la intersección de la tangente con el eje x para proponer el siguiente valor. Aquí la pendiente se aproxima con diferencias centrales.'],
  secant:['Secante','Estima la pendiente con dos puntos y usa el cruce de esa recta con el eje x.'],
  trapezoid:['Trapecio compuesto','Aproxima la integral con áreas de trapecios sobre subintervalos iguales.'],
  simpson:['Simpson 1/3 compuesto','Ajusta una parábola por cada par de subintervalos. Los pesos interiores alternan entre 4 y 2.'],
  forward:['Diferencia progresiva','Usa f(x+h) y f(x). La fórmula de primera derivada tiene error de truncamiento de orden h.'],
  backward:['Diferencia regresiva','Usa f(x) y f(x−h). La fórmula de primera derivada tiene error de truncamiento de orden h.'],
  forwardThree:['Tres puntos progresiva','Usa tres valores desde x hacia adelante para estimar la primera derivada.'],
  backwardThree:['Tres puntos regresiva','Usa tres valores hasta x para estimar la primera derivada.'],
  forwardFive:['Cinco puntos progresiva','Usa cinco valores desde x hacia adelante para estimar la primera derivada.'],
  backwardFive:['Cinco puntos regresiva','Usa cinco valores hasta x para estimar la primera derivada.'],
  fivePoint:['Diferencia central de cinco puntos','Combina cuatro valores vecinos alrededor de x. El coeficiente de f(x) es cero y el error de truncamiento es de orden h⁴ bajo condiciones de suavidad.'],
  romberg:['Integración de Romberg','Refina la regla del trapecio y extrapola con Richardson para reducir el error de discretización.'],
  gaussian:['Cuadratura de Gauss-Legendre','Transforma el intervalo a [−1, 1] y evalúa la función en los nodos y pesos de Legendre. Con n nodos integra exactamente polinomios de grado hasta 2n−1 en aritmética exacta.'],
  simpson38:['Simpson 3/8 compuesto','Interpola con un polinomio cúbico por cada grupo de tres subintervalos.'],
  derivative:['Diferencia central de tres puntos','Estima la derivada promediando la pendiente entre x−h y x+h. La aproximación puede empeorar con un paso demasiado pequeño por redondeo.'],
  lagrange:['Interpolación de Lagrange','Construye un polinomio que pasa por cada punto. En cada nodo su polinomio base vale uno y los demás valen cero.'],
  gauss:['Gauss con pivoteo parcial','Intercambia filas para elegir el pivote de mayor magnitud en la columna, elimina las entradas inferiores y sustituye hacia atrás.'],
  euler:['Euler explícito','Avanza con la pendiente en el inicio del paso. Se puede reducir el paso aumentando el número de subintervalos.'],
  rk4:['Runge-Kutta de orden 4','Combina cuatro pendientes por paso con pesos 1, 2, 2 y 1 para estimar el estado siguiente.']
};
export function solve(method,p) {
  if(!Object.hasOwn(methods,method)) throw Error('Método desconocido.');
  const [title,explanation]=methods[method];
  const rows=[];
  const num=k=>numeric(p[k],k);
  const f=!['gauss','lagrange'].includes(method) && p.fx?.trim() ? expression(p.fx) : null;
  const evaluate=(x,y)=>{if(!f) throw Error('Escribe la función.');return finite(f(x,y));};
  const result=(value,headers,detail,points=[],markers=[])=>({title,explanation,value,headers,rows,detail,points,markers});
  const sample=(fn,a,b)=>Array.from({length:121},(_,i)=>{const x=a+(b-a)*i/120; return [x,fn?fn(x):NaN];});
  if(['bisection','newton','secant'].includes(method)) {
    const tol=num('tol'), limit=num('limit');
    if(tol<=0||!Number.isInteger(limit)||limit<1||limit>500) throw Error('Usa tolerancia positiva y entre 1 y 500 iteraciones.');
    let a=num('a'), b=method==='newton'?a:num('b'), fa=evaluate(a), fb=evaluate(b);
    const domain=[Math.min(a,b),Math.max(a,b)];
    const bracket=method==='bisection';
    if(bracket && (a>=b || (fa!==0 && fb!==0 && Math.sign(fa)===Math.sign(fb)))) throw Error('La bisección requiere a < b y signos opuestos en los extremos, salvo que un extremo sea raíz.');
    let x=fa===0?a:b, fx=evaluate(x), converged=fx===0;
    for(let i=1;i<=limit&&!converged;i++) {
      let error;
      if(bracket) {
        x=a+(b-a)/2;
        error=(b-a)/2;
      } else {
        const slope=method==='newton'? diff(evaluate,b,Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(b))) : (fb-fa)/(b-a);
        if(!Number.isFinite(slope)||slope===0) throw Error('La pendiente es nula o indefinida. Prueba otros valores iniciales.');
        x=finite(b-fb/slope);
        error=Math.abs(x-b);
      }
      fx=evaluate(x);
      rows.push([i,a,b,x,fx,error]);
      converged=fx===0 || (error<=tol && (bracket || Math.abs(fx)<=tol));
      if(bracket) {
        if(Math.sign(fx)===Math.sign(fa)){a=x;fa=fx;} else {b=x;fb=fx;}
      } else {a=b;fa=fb;b=x;fb=fx;}
    }
    const left=Math.min(domain[0],x), right=Math.max(domain[1],x), margin=(right-left)*.12||1;
    const detail=(converged?'Criterio alcanzado':'Límite de iteraciones alcanzado')+' · Residuo |f(x)| = '+format(Math.abs(fx))+(bracket?' · La cota de bisección supone continuidad.':'');
    return result(x,['Paso','a / anterior','b / actual','x estimado','f(x)',bracket?'Semiancho':'Cambio |Δx|'],detail,sample(f,left-margin,right+margin),[[x,fx]]);
  }
  if(Object.hasOwn(stencils,method)) {
    const x=num('a');
    let table, h;
    if(p.data?.trim()){
      try {table=JSON.parse(p.data);} catch {throw Error('Escribe la tabla como [[x, f(x)], …].');}
      if(!Array.isArray(table)||table.length<2||table.length>100||!table.every(row=>Array.isArray(row)&&row.length===2&&row.every(Number.isFinite))) throw Error('La tabla debe contener de 2 a 100 pares numéricos.');
      table.sort((a,b)=>a[0]-b[0]);
      if(new Set(table.map(row=>row[0])).size!==table.length) throw Error('Los valores x de la tabla deben ser distintos.');
      const spacing=table[1][0]-table[0][0];
      if(!p.h?.trim()&&table.some((row,i)=>i&&Math.abs((row[0]-table[i-1][0])-spacing)>spacing*1e-7)) throw Error('La tabla tiene espaciado irregular. Indica h explícitamente.');
      h=p.h?.trim()?num('h'):spacing;
    } else {
      h=num('h');
    }
    const lookup=table?point=>{
      const epsilon=Math.max(Math.abs(h)*1e-7,Math.abs(point)*Number.EPSILON*2);
      const match=table.find(row=>Math.abs(row[0]-point)<=epsilon);
      if(!match) throw Error('Falta en la tabla el punto x = '+format(point)+'.');
      return match[1];
    }:evaluate;
    const calculation=differentiate(method,x,h,lookup,table);
    rows.push(...calculation.rows);
    return result(finite(calculation.estimate),['Desplazamiento','x','f(x)','Coeficiente','Producto'],'Derivada en x = '+format(x)+' · Suma de productos / ('+calculation.divisor+' × '+format(h)+')',calculation.points,calculation.markers);
  }
  if(method==='romberg'||method==='gaussian'){
    const a=num('a'), b=num('b'), n=num('n');
    const max=method==='romberg'?12:32;
    if(!Number.isInteger(n)||n<1||n>max||a===b||!Number.isFinite(b-a)) throw Error('Usa extremos distintos y un entero entre 1 y '+max+'.');
    if(method==='romberg'){
      const matrix=romberg(evaluate,a,b,n);
      const value=finite(matrix[n-1][n-1]);
      matrix.forEach((row,i)=>rows.push([2**i,...row.map(finite),...Array(n-row.length).fill('—')]));
      const detail=n>1?'Cambio entre diagonales = '+format(Math.abs(value-matrix[n-2][n-2])):'Aproximación inicial por trapecio';
      return result(value,['Subintervalos',...Array.from({length:n},(_,i)=>'R'+i)],detail,sample(f,a,b));
    }
    rows.push(...gaussian(evaluate,a,b,n));
    const value=finite(rows.reduce((sum,row)=>sum+row[5],0));
    return result(value,['Nodo','t','x','Peso','f(x)','Aporte'],n+' nodos de Gauss-Legendre',sample(f,a,b),rows.map(row=>[row[2],row[4]]));
  }
  if(method==='lagrange'||method==='gauss') {
    let matrix;
    try {matrix=JSON.parse(p.data);} catch{throw Error('Escribe los datos como un arreglo JSON, por ejemplo [[1,2],[3,4]].');}
    if(!Array.isArray(matrix)||matrix.length<1||matrix.length>25||!matrix.every(row=>Array.isArray(row)&&row.length===(method==='lagrange'?2:matrix.length+1)&&row.every(Number.isFinite))) throw Error('Revisa el tamaño y los valores numéricos de la matriz (máximo 25 filas).');
    if(method==='lagrange') {
      const x=num('a'), xs=matrix.map(row=>row[0]);
      if(new Set(xs).size!==xs.length) throw Error('Los nodos x deben ser distintos.');
      const basis=(x,i)=>xs.reduce((product,xi,j)=>j===i?product:product*((x-xi)/(xs[i]-xi)),1);
      const interpolate=t=>matrix.reduce((sum,[,y],i)=>sum+y*basis(t,i),0);
      matrix.forEach(([xi,y],i)=>rows.push([xi,y,basis(x,i),finite(y*basis(x,i))]));
      const value=finite(interpolate(x)), left=Math.min(x,...xs), right=Math.max(x,...xs);
      return result(value,['Nodo x','Nodo y','Base Lᵢ(x)','Aporte'],x<Math.min(...xs)||x>Math.max(...xs)?'Extrapolación fuera de los nodos':'Evaluación del polinomio en x = '+format(x),sample(interpolate,left===right?left-1:left,left===right?right+1:right),[...matrix,[x,value]]);
    }
    const work=matrix.map(row=>[...row]), n=work.length;
    for(let k=0;k<n;k++){
      let pivot=k;
      for(let i=k+1;i<n;i++) if(Math.abs(work[i][k])>Math.abs(work[pivot][k])) pivot=i;
      if(work[pivot][k]===0) throw Error('La matriz es singular. Este método requiere solución única.');
      [work[k],work[pivot]]=[work[pivot],work[k]];
      for(let i=k+1;i<n;i++) {
        const factor=work[i][k]/work[k][k];
        for(let j=k;j<=n;j++) work[i][j]=finite(work[i][j]-factor*work[k][j]);
        work[i][k]=0;
      }
      rows.push([k+1,pivot+1,work[k][k],work[k].slice(k).map(format).join(', ')]);
    }
    const x=Array(n).fill(0);
    for(let i=n-1;i>=0;i--) x[i]=finite(work[i].slice(0,n).reduce((sum,a,j)=>sum-a*x[j],work[i][n])/work[i][i]);
    const residual=Math.max(...matrix.map(row=>Math.abs(row.slice(0,n).reduce((sum,a,j)=>sum+a*x[j],-row[n]))));
    return result(x,['Columna','Fila pivote','Pivote','Fila triangular (desde pivote)'],'Residuo máximo |Ax−b| = '+format(residual));
  }
  const a=num('a'), b=num('b'), n=num('n'), h=(b-a)/n;
  if(a===b||!Number.isInteger(n)||n<1||n>1000||!Number.isFinite(h)||a+h===a) throw Error('Usa extremos distintos y entre 1 y 1000 subintervalos representables.');
  if(method==='euler'||method==='rk4') {
    let y=num('y0');
    const points=[[a,y]];
    rows.push([0,a,y,'—']);
    for(let i=0;i<n;i++){
      const x=a+i*h, k1=evaluate(x,y);
      let slope=k1;
      if(method==='rk4') {
        const k2=evaluate(x+h/2,y+h*k1/2), k3=evaluate(x+h/2,y+h*k2/2), k4=evaluate(x+h,y+h*k3);
        slope=(k1+2*k2+2*k3+k4)/6;
      }
      y=finite(y+h*slope);
      const next=i===n-1?b:a+(i+1)*h;
      points.push([next,y]);rows.push([i+1,next,y,slope]);
    }
    return result(y,['Paso','x','y','Pendiente efectiva'],'Estimación de y('+format(b)+') · h = '+format(h),points);
  }
  if(method==='simpson'&&n%2) throw Error('Simpson 1/3 exige un número par de subintervalos.');
  if(method==='simpson38'&&n%3) throw Error('Simpson 3/8 exige un número de subintervalos múltiplo de tres.');
  let total=0;
  const factor=method==='simpson38'?3*h/8:method==='simpson'?h/3:h/2;
  for(let i=0;i<=n;i++) {
    const x=i===n?b:a+i*h, y=evaluate(x);
    const weight=i===0||i===n?1:method==='simpson'&&i%2?4:method==='simpson38'&&i%3?3:2;
    const term=finite(y*weight*factor);
    total=finite(total+term);
    rows.push([i,x,y,weight,term]);
  }
  return result(total,['Nodo','x','f(x)','Peso','Aporte'],'Integral definida aproximada · h = '+format(h),sample(f,a,b));
}
export function format(value) {
  return typeof value==='number'?Number.isFinite(value)?String(Number(value.toPrecision(10))):String(value):String(value);
}
