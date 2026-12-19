// Edition 3 contains the editable design only. No camera, UI state or external URLs.
function readBuild(obj){
  const check=(ok,key)=>{if(!ok)throw new Error('Invalid F32 build field — '+key)};
  const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function record(o,allowed,name,required=allowed){
    check(o!==null&&typeof o==='object'&&!Array.isArray(o),name);
    check(Object.keys(o).every(k=>allowed.includes(k))&&required.every(k=>owns(o,k)),name);
  }
  function number(v,min,max,key,step){
    check(Number.isFinite(v)&&v>=min&&v<=max,key);
    if(step){
      const n=(v-min)/step;
      check(Number.isInteger(n),key);
    }
  }
  const colour=(v,key)=>check(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),key);
  function artwork(src){
    check(typeof src==='string','image');
    const header=/^data:image\/(png|jpeg|webp);base64,/i.exec(src);
    check(header,'image type');
    const data=src.slice(header[0].length);
    check(data.length>=16&&data.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(data),'image encoding');
    const bytes=atob(data.slice(0,16));
    const signatures={png:/^\x89PNG\r\n\x1a\n/,jpeg:/^\xff\xd8\xff/,webp:/^RIFF[\s\S]{4}WEBP/};
    check(signatures[header[1].toLowerCase()].test(bytes),'image signature');
  }
  record(obj,['edition','build'],'file');
  check(obj.edition===3,'edition');
  const b={caps:0,badges:0,frontArch:0,rearArch:0,frontArchBand:76,rearArchBand:88,frontArchDepth:16,rearArchDepth:20,frontIntakeWidth:100,frontIntakeHeight:100,frontWheel:0,rearWheel:0,...obj.build},fields=Object.values(schema).flat();
  record(b,['look','tint','paints','decals',...fields.map(f=>f[0])],'settings');
  number(b.look,0,sets.length-1,'look',1);
  number(b.tint,0,100,'tint');
  for(const [key,,kind,max,step] of fields){
    if(kind==='color')colour(b[key],key);
    else if(typeof kind==='string')number(b[key],0,kind.split('|').length-1,key,1);
    else number(b[key],kind,max,key,step);
  }
  record(b.paints,paintNames,'paints',['All']);
  for(const [name,p] of Object.entries(b.paints)){
    record(p,['color','finish'],name);
    colour(p.color,name);
    number(p.finish,0,finishes.length-1,name,1);
  }
  record(b.decals,paintNames,'decals',[]);
  const limits={x:[0,100],y:[0,100],angle:[-180,180],scale:[1,200],style:[0,graphics.length-1,1]};
  for(const [name,d] of Object.entries(b.decals)){
    record(d,[...Object.keys(limits),'image','color'],name,[]);
    for(const [key,v] of Object.entries(d)){
      if(key==='color')colour(v,name);
      else if(key==='image')artwork(v);
      else {
        const [min,max,step]=limits[key];
        number(v,min,max,key,step);
      }
    }
  }
  // Every key and leaf has been checked. Detach nested overrides from the input.
  return clone(b);
}

function saveJSON(c){
  const json=JSON.stringify({edition:3,build:c},null,2);
  downloadBlob(new Blob([json],{type:'application/json'}),'F32-build.json');
}

function saveSpecs(c){
  const rows=[['Section','Setting','Value','Unit','Status'],
    ['F32 design study','Starting look',sets[c.look][0],'','Concept only'],
    ['Stance','Front target width',1825+2*c.fw,'mm','Excludes mirrors and arch trim'],
    ['Stance','Rear target width',1825+2*c.rw,'mm','Excludes mirrors and arch trim'],
    ['Glass','Tint',c.tint,'%','Active']];
  for(const [section,fields] of Object.entries(schema)){
    for(const [key,label,kind,max,,unit,when] of fields){
      const numeric=typeof kind==='number',visible=numeric?when:max;
      const value=numeric||kind==='color'?c[key]:kind.split('|')[c[key]];
      const setting=key==='fw'||key==='rw'?label+' per side':label;
      rows.push([section,setting,value,numeric?unit||'':'',visible&&!visible(c)?'Inactive':'Active']);
    }
  }
  for(const name of paintNames){
    const p=c.paints[name],d=c.decals[name];
    if(p)rows.push(['Paint',name,p.color,'',finishes[p.finish]]);
    if(!d&&name!=='All')continue;
    const style=d?.style??0;
    rows.push(['Graphics',name,graphics[style],'',style===4?(d.image?'Embedded in JSON':'No image'):'']);
    if(!d)continue;
    const status=style?'Active':'Inactive';
    rows.push(['Graphics',name+' colour',d.color??'#121212','',style===2||style===4?'Original artwork colours':status],
      ['Graphics',name+' X',d.x??50,'%',status],['Graphics',name+' Y',d.y??50,'%',status],
      ['Graphics',name+' rotation',d.angle??0,'°',status],['Graphics',name+' scale',d.scale??60,'%',status]);
  }
  const csv=rows.map(row=>row.map(cell=>'"'+String(cell).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  downloadBlob(new Blob(['\ufeff',csv,'\r\n'],{type:'text/csv;charset=utf-8'}),'F32-specifications.csv');
}
