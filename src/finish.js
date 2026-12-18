// One shared target for direct picks and menu selections. Whole-body edits
// preserve individual overrides until the user explicitly applies to all.
let finishPanel = null;
function pickPanel(name) {
  if (!paintNames.includes(name)) return;
  finishPanel = name;
  openTab(tab === 'Decals' ? 'Decals' : 'Paint');
}
function finishUI() {
  const decal = tab === 'Decals', key = decal ? 'decals' : 'paints';
  const name = finishPanel ?? (decal ? 'Bonnet' : 'All'), all = name === 'All';
  const other = /^Left /.test(name) ? name.replace('Left','Right') :
                /^Right /.test(name) ? name.replace('Right','Left') : '';
  const pane = el('edit'), build = c, map = c[key];
  const fallback = decal ? {style:0,color:'#121212',scale:60,x:50,y:50,angle:0} : paintDefaults.paints.All;
  const value = {...fallback,...(map[name] || map.All)};
  const palette = ['e9eaec','bec3cb','858b90','5b6067','34373b','151619',
    'ba1825','f26025','ffcf31','97c742','125b46','119f98',
    '71c5f1','155ace','122850','674a99','ae3366','ad855b'];
  const options = (list,selected) => list.map((item,i)=>
    '<option value="'+i+'"'+(selected===i?' selected':'')+'>'+item+'</option>').join('');
  const button = (id,label,disabled=false) => '<button id="'+id+'" class="small fill"'+
    (disabled?' disabled':'')+'>'+label+'</button>';
  const labels = paintNames.map(n=>n==='All'?'Whole body':n);
  const controls = [];
  function range(id,label,v,low=0,high=100,unit='%'){
    controls.push({id,low,high,unit});
    return '<label class="control">'+label+'<output>'+v+unit+'</output>'+
      '<input id="coat-'+id+'" type="range" aria-label="'+label+'" min="'+low+'" max="'+high+
      '" value="'+v+'" style="--v:'+(v-low)*100/(high-low)+'%"></label>';
  }
  const showColour = !decal || [1,3,5,6,7].includes(value.style);
  const colour = showColour ? '<div class="row"><label for="coat-picker">'+
    (decal?'Ink colour':'Colour')+'</label><input type="color" id="coat-picker" aria-label="Custom colour">'+
    '<input type="text" id="coat-hex" class="hex" maxlength="7" spellcheck="false" aria-label="Hex colour"></div>'+
    '<div class="palette">'+palette.map(hex=>'<button class="swatch" data-hex="#'+hex+
    '" style="--sw:#'+hex+'" aria-label="#'+hex+'" title="#'+hex+'"></button>').join('')+'</div>' : '';
  const count = Object.keys(map).filter(n=>n!=='All').length;
  let html = '<div class="panelTop"><label class="cap" for="coat-panel">Target panel</label>'+
    '<div class="picker"><select id="coat-panel">'+options(labels,paintNames.indexOf(name))+'</select></div>'+
    '<p class="note">'+(all && count ? count+' panel override'+(count===1?' stays':'s stay')+' in place until you apply to all.' :
    all && decal ? 'Repeats the graphic on each panel.' : 'Select a panel here or tap it on the car.')+'</p></div>';
  if(decal){
    html += '<label class="control">Graphic<select id="coat-style">'+options(graphics,value.style)+'</select></label>'+
      button('coat-upload',value.style===4?'Replace image':'Choose local image')+
      '<p class="note">PNG, JPEG or WebP · stored in your build</p>';
    if(value.style) html += range('scale','Size',value.scale,1,200)+range('x','Horizontal',value.x)+
      range('y','Vertical',value.y)+range('angle','Rotation',value.angle,-180,180,'°')+colour+
      button('coat-remove','Remove decal');
  }else{
    html += colour+'<label class="control">Finish<select id="coat-style">'+options(finishes,value.finish)+'</select></label>';
  }
  if(other) html += button('coat-copy','Copy to '+other.toLowerCase());
  if(!all) html += button('coat-reset','Remove panel override',!map[name]);
  if(!decal || value.style) html += button('coat-all','Apply to all panels');
  if(decal) html += button('coat-clear','Clear all decals',!Object.keys(map).length);
  else html += '<div class="panelTop">'+range('tint','Window tint',c.tint)+'</div>';
  pane.innerHTML = html;

  function update(patch){
    if(name==='Mirror caps') c.mirrors=0;
    if(name==='Aerial') c.aerial=0;
    Object.assign(value,patch);
    map[name]={...value};
    if(!all) el('coat-reset').disabled=false;
  }
  function commit(fn){
    checkpoint();
    fn();
    changed();
    if(tab===(decal?'Decals':'Paint')) finishUI();
  }
  function action(id,fn){
    const b=el('coat-'+id);
    if(b) b.onclick=()=>commit(fn);
  }
  const remove=()=>{
    if(!all && map.All?.style){delete value.image;update({style:0})}
    else delete map[name];
  };
  action('remove',remove);
  action('clear',()=>{c.decals={}});
  action('reset',()=>{delete map[name]});
  action('copy',()=>{
    const copy={...value};
    if(decal){copy.x=100-value.x;copy.angle=-value.angle}
    map[other]=copy;
    notifyUser('Copied to '+other.toLowerCase());
  });
  action('all',()=>{
    c[key]={All:{...value}};
    c.aerial=0;c.mirrors=0;
    finishPanel='All';
    notifyUser('Applied to all panels');
  });
  el('coat-panel').onchange=e=>{
    const i=Number(e.target.value);
    finishPanel=paintNames[i];
    finishUI();
    frame((ortho ? [0,5,5,5,1,3,2,4,2,4,2,4,2,2,0,5] : [0,6,6,3,1,4,2,5,2,5,2,5,2,2,0,6])[i]);
  };
  const style=el('coat-style');
  style.onchange=()=>{
    const id=Number(style.value);
    if(!decal) return commit(()=>update({finish:id}));
    if(id===4){style.value=value.style;el('coat-upload').click();return}
    commit(id ? ()=>{delete value.image;update({style:id})} : remove);
  };

  // Group a drag into a single undo step, including native colour pickers.
  function continuous(input,apply){
    let active=false;
    input.oninput=()=>{
      if(!active){checkpoint();active=true}
      apply(input.value);
      changed(true);
    };
    input.onchange=input.onblur=()=>{
      if(active){active=false;changed()}
    };
  }
  for(const {id,low,high,unit} of controls){
    const input=el('coat-'+id);
    continuous(input,raw=>{
      const n=Number(raw);
      input.style.setProperty('--v',(n-low)*100/(high-low)+'%');
      input.previousElementSibling.textContent=n+unit;
      if(id==='tint') c.tint=n;
      else update({[id]:n});
    });
  }
  if(showColour){
    const picker=el('coat-picker'),hex=el('coat-hex'),swatches=pane.querySelectorAll('.swatch');
    function sync(){
      picker.value=hex.value=value.color;
      for(const b of swatches){
        const selected=b.dataset.hex===value.color.toLowerCase();
        b.classList.toggle('on',selected);
        b.setAttribute('aria-pressed',selected);
      }
    }
    sync();
    continuous(picker,color=>{update({color});sync()});
    for(const b of swatches) b.onclick=()=>commit(()=>update({color:b.dataset.hex}));
    hex.onfocus=()=>hex.select();
    hex.onkeydown=e=>{
      if(e.key==='Escape'){sync();hex.blur()}
      if(e.key==='Enter'){e.preventDefault();hex.blur()}
    };
    hex.onchange=()=>{
      const code=hex.value.trim().replace(/^#/,'');
      if(!/^[\da-f]{6}$/i.test(code)){sync();notifyUser('Enter six hex digits');return}
      checkpoint();
      update({color:'#'+code.toLowerCase()});
      sync();
      changed();
    };
  }
  if(!decal) return;
  const fileInput=el('art');
  el('coat-upload').onclick=()=>{fileInput.value='';fileInput.click()};
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];
    if(!file) return;
    if(!/^image\/(png|jpeg|webp)$/.test(file.type)) return notifyUser('Choose a PNG, JPEG or WebP image');
    const url=URL.createObjectURL(file);
    let image;
    try{
      const img=new Image();
      img.src=url;
      await img.decode();
      const ratio=Math.min(1,1536/Math.max(img.naturalWidth,img.naturalHeight));
      const tile=document.createElement('canvas');
      tile.width=Math.max(1,Math.round(img.naturalWidth*ratio));
      tile.height=Math.max(1,Math.round(img.naturalHeight*ratio));
      tile.getContext('2d').drawImage(img,0,0,tile.width,tile.height);
      image=tile.toDataURL('image/webp',.95);
      if(!image.startsWith('data:image/')) throw Error();
    }catch{notifyUser('Could not read this image');return}
    finally{URL.revokeObjectURL(url)}
    if(c!==build || !style.isConnected) return notifyUser('Select the image again for this panel');
    commit(()=>update({style:4,image}));
  };
}
