// Supplier exports share a fixed set of columns. Never serialise the studio state.
function quoteTableCSV(rows){
  function cell(value){
    let s=String(value??'');
    // Quoting protects separators, but spreadsheets still evaluate formulas.
    if(typeof value!=='number' && /^[\s\p{Cc}\p{Cf}]*[=+@\-\uFF1D\uFF0B\uFF20\uFF0D]/u.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  return '\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}

function quoteCSV(q){
  const aud=cents=>Number.isSafeInteger(cents)?(cents/100).toFixed(2):'';
  function supplierURL(value){
    try{
      const u=new URL(value);
      if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)return u.href;
    }catch{}
    return '';
  }
  return quoteTableCSV([
    ['Quote ID','Category','Item','Description','Status','Vendor','Qty','Unit AUD','Total AUD','URL','Workshop unit AUD','Workshop total AUD','Lead time','Workshop comments'],
    ...q.lines.map(l=>[q.id,l.category,l.label,l.note,l.status,l.vendor,l.qty,aud(l.unit),aud(l.total),supplierURL(l.url),'','','','']),
    [q.id,'','Priced subtotal','','','','','',aud(q.total),'','','','','']
  ]);
}

function quoteArchive(q){
  const utf8=new TextEncoder();
  const files=[
    ['F32-request.html',utf8.encode(makeQuotePack(q))],
    ['F32-parts.csv',utf8.encode(quoteCSV(q))],
    ['F32-specifications.csv',utf8.encode(quoteTableCSV([
      ['Quote ID','Group','Setting','Value'],
      ...q.specs.map(s=>[q.id,s.group,s.label,s.value])
    ]))]
  ];
  for(const [i,angle] of ['front','rear'].entries()){
    const src=q.photos?.[i];
    if(!src)continue;
    if(!/^data:image\/jpeg;base64,/i.test(src))throw new Error('Expected a JPEG for the '+angle+' view.');
    const binary=atob(src.slice(src.indexOf(',')+1));
    const bytes=new Uint8Array(binary.length);
    for(let j=0;j<bytes.length;j++)bytes[j]=binary.charCodeAt(j);
    files.push(['F32-'+angle+'.jpg',bytes]);
  }

  // ZIP32 STORE. The images are already compressed. Keep byte arrays as Blob parts.
  const table=new Uint32Array(256);
  for(let i=0;i<256;i++){
    let crc=i;
    for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    table[i]=crc;
  }
  const [day,month,year]=q.date.split('/').map(Number);
  const date=((year-1980)<<9)|(month<<5)|day;
  const local=[],directory=[];
  let offset=0,dirSize=0;
  for(const [name,bytes] of files){
    const filename=utf8.encode(name);
    let crc=0xffffffff;
    for(let i=0;i<bytes.length;i++)crc=(crc>>>8)^table[(crc^bytes[i])&255];
    const header=new DataView(new ArrayBuffer(30));
    header.setUint32(0,0x04034b50,true);
    header.setUint16(4,20,true);
    header.setUint16(6,0x800,true); // UTF-8
    header.setUint16(12,date,true);
    header.setUint32(14,~crc,true);
    header.setUint32(18,bytes.length,true);
    header.setUint32(22,bytes.length,true);
    header.setUint16(26,filename.length,true);
    local.push(header,filename,bytes);

    const entry=new DataView(new ArrayBuffer(46));
    entry.setUint32(0,0x02014b50,true);
    entry.setUint16(4,20,true);
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(header.buffer,4));
    entry.setUint32(42,offset,true);
    directory.push(entry,filename);
    dirSize+=entry.byteLength+filename.length;
    offset+=header.byteLength+filename.length+bytes.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,files.length,true);
  end.setUint16(10,files.length,true);
  end.setUint32(12,dirSize,true);
  end.setUint32(16,offset,true);
  return new Blob([...local,...directory,end],{type:'application/zip'});
}
