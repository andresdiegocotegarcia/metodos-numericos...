export function parseInterpretation(response,fields){
  const cleaned=response.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'');
  let result;
  try {result=JSON.parse(cleaned);}
  catch {
    if(cleaned.startsWith('{')) throw Error('La respuesta llegó incompleta. Intenta interpretar el enunciado otra vez.');
    return {kind:'explanation',text:cleaned};
  }
  if(!result||typeof result!=='object') throw Error('El asistente devolvió una respuesta sin contenido.');
  if(result.kind==='numerical'&&Object.hasOwn(fields,result.method)){
    const inputs={};
    for(const key of fields[result.method]){
      const value=result.params?.[key];
      if(typeof value==='string'||typeof value==='number'&&Number.isFinite(value)) inputs[key]=value;
      else if(key==='data'&&Array.isArray(value)) inputs[key]=JSON.stringify(value);
    }
    return {kind:'numerical',method:result.method,inputs};
  }
  const text=typeof result.text==='string'?result.text.trim():'';
  if(!text) throw Error('El asistente devolvió una respuesta sin contenido.');
  return {kind:result.kind==='question'?'question':'explanation',text};
}
