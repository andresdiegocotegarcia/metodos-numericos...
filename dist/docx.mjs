export async function readDocx(buffer) {
  const view=new DataView(buffer), decoder=new TextDecoder();
  if(buffer.byteLength<22) throw Error('El archivo DOCX está incompleto.');
  let end=buffer.byteLength-22;
  const floor=Math.max(0,end-65535);
  while(end>=floor && !(view.getUint32(end,true)===0x06054b50 && end+22+view.getUint16(end+20,true)===buffer.byteLength)) end--;
  if(end<floor) throw Error('El archivo DOCX no tiene un directorio ZIP válido.');
  let entry=view.getUint32(end+16,true);
  for(let i=0;i<view.getUint16(end+10,true);i++){
    if(entry+46>end||view.getUint32(entry,true)!==0x02014b50) break;
    const nameLength=view.getUint16(entry+28,true);
    const name=decoder.decode(buffer.slice(entry+46,entry+46+nameLength));
    if(name==='word/document.xml'){
      const local=view.getUint32(entry+42,true), size=view.getUint32(entry+20,true);
      if(local+30>end||view.getUint32(local,true)!==0x04034b50) break;
      const offset=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
      const max=8*1024*1024;
      if(offset+size>end||view.getUint32(entry+24,true)>max) throw Error('El contenido del documento supera el límite de lectura o está dañado.');
      const bytes=buffer.slice(offset,offset+size), method=view.getUint16(entry+10,true);
      let xml;
      if(method===0) xml=decoder.decode(bytes);
      else if(method===8){
        const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        let total=0;xml='';
        try {
          while(true){
            const {done,value}=await reader.read();
            if(done) break;
            total+=value.length;
            if(total>max) throw Error('El contenido descomprimido supera el límite de lectura.');
            xml+=decoder.decode(value,{stream:true});
          }
          xml+=decoder.decode();
        } finally {await reader.cancel();}
      } else throw Error('Tipo de compresión DOCX no compatible.');
      const document=new DOMParser().parseFromString(xml,'application/xml');
      if(document.querySelector('parsererror')) throw Error('No se pudo leer el XML del documento.');
      return [...document.getElementsByTagNameNS('*','p')].filter(p=>p.namespaceURI?.includes('wordprocessingml')).map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n');
    }
    entry+=46+nameLength+view.getUint16(entry+30,true)+view.getUint16(entry+32,true);
  }
  throw Error('El archivo no contiene word/document.xml.');
}
