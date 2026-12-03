const number='([+−-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:e[+-]?[0-9]+)?)';
const patterns={romberg:/romberg/,gaussian:/cuadratura.*gauss|gauss[- ]?legendre|gaussiana/,bisection:/bisec/,newton:/newton/,secant:/secante/,trapezoid:/trapec/,simpson38:/simpson[^\n]*3\s*[/⁄]\s*8/,simpson:/simpson/,derivative:/deriv|diferencia central|diferenciacion/,lagrange:/lagrange|interpol/,gauss:/gauss|matriz aumentada/,euler:/\beuler\b/,rk4:/runge|\brk\s*4\b/};
const numericLabels={a:'(?:x[_ ]?0|x₀|x|a)',b:'(?:x[_ ]?1|x₁|b)',n:'(?:n|subintervalos|pasos|niveles|nodos|orden)',tol:'(?:tolerancia|tol|ε|error)',limit:'(?:iteraciones|limite)',h:'h',y0:'(?:y[_ ]?0|y₀|y\\([^)]*\\))'};
export function extractExercise(text,preferredMethod) {
  const source=text.replaceAll('−','-').replaceAll('\u00ad','');
  const normalized=source.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  let method=Object.keys(patterns).find(key=>patterns[key].test(normalized));
  const inputs={}, defaults=[];
  const direction=/regresiv|hacia atras/.test(normalized)?'backward':/progresiv|hacia adelante/.test(normalized)?'forward':'';
  const points=/\b(?:5|cinco)\s+puntos\b/.test(normalized)?'Five':/\b(?:3|tres)\s+puntos\b/.test(normalized)?'Three':'';
  if(!method||method==='derivative'){
    if(points) method=direction?direction+points:points==='Five'?'fivePoint':'derivative';
    else if(direction) method=direction;
  }
  method??=preferredMethod;
  const differentiation=['forward','backward','derivative','fivePoint','forwardThree','backwardThree','forwardFive','backwardFive'].includes(method);
  const explicit=source.match(/(?:f\s*\(\s*x\s*(?:,\s*y\s*)?\)|y\s*['′])\s*=\s*([^\n;]+)/i)?.[1];
  const equation=source.match(/(?:^|[:\n]|\bla ecuaci[oó]n\s+)(\s*[\dA-Za-z(π+\-][\dxA-Za-zπ²³^*/().+\s−-]*?)\s*=\s*0\b/i)?.[1];
  const integral=source.match(/∫\s*(.+?)\s*d\s*x\b/i)?.[1];
  const rhs=explicit??equation??integral;
  if(rhs) inputs.fx=rhs.split(/\s+(?:en|con|para|sobre|usando|donde|desde|entre)\b|\s*,\s*(?=[a-záéíóú]|\[)/i)[0].trim().replace(/\s*=\s*0\.?$/,'').replace(/[.,]$/,'').trim();
  const interval=source.match(new RegExp('\\[\\s*'+number+'\\s*[,;]\\s*'+number+'\\s*\\]','i')) ??
    normalized.match(new RegExp('(?:desde|entre|de)\\s+'+number+'\\s+(?:hasta|y|a)\\s+'+number,'i'));
  if(interval && !['gauss','lagrange'].includes(method)) [inputs.a,inputs.b]=interval.slice(1);
  for(const [key,pattern] of Object.entries(numericLabels)){
    const match=normalized.match(new RegExp('(?:^|[^\\w])'+pattern+'\\s*[:=]\\s*'+number,'i'));
    if(match) inputs[key]=match[1];
  }
  const n=normalized.match(new RegExp(number+'\\s+(?:subintervalos|pasos|niveles|nodos)\\b','i'));
  if(n&&!inputs.n) inputs.n=n[1];
  const matrix=source.match(/\[\s*\[[\s\d,.+eE;\[\]-]+\]\s*\]/)?.[0];
  if(matrix) inputs.data=matrix;
  if(differentiation){
    const pairRows=source.split(/\r?\n/).map(line=>{
      const cells=line.trim().replace(/^\||\|$/g,'').split(/\s*[|,;\t]\s*|\s+/);
      return cells.length===2&&cells.every(cell=>cell!==''&&Number.isFinite(Number(cell)))?cells.map(Number):null;
    }).filter(Boolean);
    if(!inputs.data&&pairRows.length>=2) inputs.data=JSON.stringify(pairRows);
    const target=normalized.match(new RegExp('(?:f\\s*[\'′]\\s*\\(\\s*|en\\s+x\\s*[:=]?\\s*)'+number,'i'));
    if(target) inputs.a=target[1];
  }
  if(!method){
    if(/y\s*['′]\s*=/.test(normalized)&&inputs.y0!==undefined){method='rk4';defaults.push('Runge-Kutta 4');}
    else if(/integral|integrar|integra\b|∫/.test(normalized)&&inputs.fx){method='simpson';defaults.push('Simpson 1/3');}
    else if((equation||/\bra[ií]z|\braices|f\s*\(\s*x\s*\)\s*=.*=\s*0/.test(normalized))&&inputs.a!==undefined&&inputs.b!==undefined){method='bisection';defaults.push('bisección');}
  }
  if(differentiation&&inputs.h===undefined&&!inputs.data){inputs.h='0.001';defaults.push('h = 0.001');}
  if(method==='romberg'&&inputs.n===undefined){inputs.n='5';defaults.push('5 niveles de Romberg');}
  if(method==='gaussian'&&inputs.n===undefined){inputs.n='3';defaults.push('3 nodos de Gauss-Legendre');}
  if(['rk4','euler'].includes(method)){
    if(inputs.a===undefined) inputs.a=normalized.match(new RegExp('y\\(\\s*'+number+'\\s*\\)\\s*=','i'))?.[1];
    if(inputs.b===undefined) inputs.b=normalized.match(new RegExp('(?:evalua|aproxima|calcula|encuentra|estima)\\s+y\\(\\s*'+number+'\\s*\\)','i'))?.[1];
  }
  if(['euler','rk4','simpson','simpson38','trapezoid'].includes(method)&&inputs.n===undefined&&inputs.a!==undefined&&inputs.b!==undefined&&+inputs.h>0){
    const count=Math.abs((Number(inputs.b)-Number(inputs.a))/Number(inputs.h));
    if(Number.isFinite(count)&&Math.abs(count-Math.round(count))<1e-8) inputs.n=String(Math.round(count));
  }
  if(['simpson','simpson38','trapezoid'].includes(method)&&inputs.n===undefined&&inputs.h===undefined){inputs.n=method==='simpson38'?'99':'100';defaults.push(inputs.n+' subintervalos');}
  if(['rk4','euler'].includes(method)&&inputs.n===undefined&&inputs.h===undefined){inputs.n='100';defaults.push('100 pasos');}
  return {method,inputs,defaults};
}
