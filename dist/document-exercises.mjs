import {extractExercise} from './extract.mjs';

const headings=[
  [/^diferencia progresiva$/, 'forward'],
  [/^diferencia regresiva$/, 'backward'],
  [/^formula de (?:tres|3) puntos centrada$/, 'derivative'],
  [/^formula de (?:cinco|5) puntos centrada$/, 'fivePoint'],
  [/^metodo del trapecio$/, 'trapezoid'],
  [/^integracion de romberg$/, 'romberg'],
  [/^cuadratura gaussiana$/, 'gaussian'],
  [/^metodo de simpson de un tercio(?::\s*ejercicio principal)?$/, 'simpson']
];
const differentiation=new Set(['forward','backward','derivative','fivePoint']);
const normalize=line=>line.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const literal='([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)';
const first=(text,label)=>text.match(new RegExp('(?:^|[^\\w])'+label+'\\s*=\\s*'+literal,'i'))?.[1];

function readGuide(text){
  const lines=text.split(/\r?\n/);
  const boundaries=[];
  let stop=lines.length;
  for(let i=0;i<lines.length;i++){
    const line=normalize(lines[i]);
    const heading=headings.find(([pattern])=>pattern.test(line));
    if(heading) boundaries.push({i,method:heading[1]});
    if(boundaries.length&&/^(?:recordatorio para mi exposicion|comparacion breve de mis resultados|referencias)$/.test(line)) {stop=i;break;}
  }
  // Shared parameters are specific to the sequential worked examples, not to numbered independent exercises.
  if(boundaries.length!==headings.length||boundaries.some(({method},i)=>method!==headings[i][1])) return [];
  const preamble=lines.slice(0,boundaries[0].i).join('\n');
  const diffStart=preamble.lastIndexOf('\nDiferenciación numérica');
  const context=(diffStart>=0?preamble.slice(diffStart):preamble).replace(/\s+/g,' ');
  const common={
    fx:context.match(/f\s*\(x\)\s*=\s*([^,;.]+?)(?=\s*,|\s*\.|\s*;)/i)?.[1]?.trim(),
    a:first(context,'x'), h:first(context,'h')
  };
  let trapezoid;
  return boundaries.map(({i,method},index)=>{
    const title=lines[i].trim();
    let statement=lines.slice(i+1,boundaries[index+1]?.i??stop).join('\n');
    if(method==='fivePoint') statement=statement.split(/\n\s*(?:¿Qué debo aclarar|Integración numérica)/i)[0];
    const compact=statement.replace(/\s+/g,' ');
    const local=extractExercise(title+'\n'+statement);
    const values=local.inputs;
    const defaults=[];
    let inputs;
    if(differentiation.has(method)){
      inputs={...common,a:first(compact,'x')??common.a,h:first(compact,'h')??common.h};
    }else{
      const fx=compact.match(/f\s*\(x\)\s*=\s*(.+?)(?=\s*(?:,|\.|\s(?:desde|en|devuelve|que)\b))/i)?.[1]?.trim();
      inputs={fx:fx??values.fx,a:first(compact,'a'),b:first(compact,'b'),n:first(compact,'n')};
      if(method==='trapezoid') trapezoid=inputs;
      if(method==='romberg'&&/misma area|mismo intervalo/.test(normalize(compact))){
        const levels=/una sola division y luego con dos|una division.*con dos divisiones/.test(normalize(compact))?'2':values.n;
        inputs={...trapezoid,n:levels};
      }
      if(method==='gaussian'&&!inputs.n&&/de dos puntos/.test(normalize(compact))) inputs.n='2';
    }
    return {title,statement,method,inputs,defaults};
  });
}

export function documentType(name,header){
  if(header[0]===0x50&&header[1]===0x4b&&header[2]===0x03&&header[3]===0x04) return 'docx';
  if(new TextDecoder('latin1').decode(header).includes('%PDF-')) return 'pdf';
  return name.split('.').pop().toLowerCase();
}

export function extractDocument(text){
  const guide=readGuide(text);
  if(guide.length) return guide;
  const numbered=/^\s*(?:ejercicio|problema)\s+(\d+)\s*[:.)-]?\s*/gim;
  const matches=[...text.matchAll(numbered)];
  if(matches.length<2||new Set(matches.map(match=>match[1])).size!==matches.length) return [];
  return matches.map((match,index)=>{
    const statement=text.slice(match.index+match[0].length,matches[index+1]?.index).trim();
    return {title:'Ejercicio '+match[1],statement,...extractExercise(statement)};
  });
}
