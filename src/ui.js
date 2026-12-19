const schema={
 Stance:[['fw','Front widening',0,125,.5,'mm'],['rw','Rear widening',0,155,.5,'mm'],['stance','Body drop',-15,40,1,'mm']],
 ...sideSchema,...noseSchema,...wheelsSchema,...tailSchema,Assembly:componentRows
}
const paths={Assembly:'m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',undo:'M8 4 3 9l5 5M3 9h12a6 6 0 0 1 0 12h-4',redo:'m16 4 5 5-5 5M21 9H9a6 6 0 0 0 0 12h4',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',load:'M3 18V5h7l3 3h8v3M3 19l3-8h16l-3 8Z',info:'M12 16v-5m0-4v.5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',compare:'M12 3v18M9 5H3v14h6m6 0h6V5h-6',expand:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',fit:'M2 9V4h5M17 4h5v5M2 15v5h5m10 0h5v-5M7 12h10',out:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6',in:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6m-3-3v6',play:'M9 5v14l11-7Z',pause:'M8 5v14m8-14v14',reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',close:'m6 6 12 12M6 18 18 6',
 Stance:'M2 5v14m20-14v14M5 12h14m-4-4 4 4-4 4M9 8l-4 4 4 4',Guards:'M2 17C2 3 22 3 22 17h-4C18 9 6 9 6 17Z',Skirts:'m2 12 20-4-3 7-16 1Z',Roof:'M2 16l6-8h8l6 8M5 16h14',Front:'M3 16l-1-5 3-5h14l3 5-1 5ZM3 11l5 1m8 0 5-1M6 16v2m12-2v2',Bonnet:'M7 5h10l5 13H2ZM9 9l-1 5m7-5 1 5',Wheels:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 6v6l-5 3m5-3 5 3',Spoilers:'M2 5h20l-3 4H5Zm6 4-2 9m10-9 2 9M3 18h18',Rear:'M2 8h20v8H2ZM6 11h2m8 0h2M7 16v2m10-2v2'}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
let tab='Build',section='Stance',comparing=false,historyBack=[],historyNext=[],noteTimer,editing={}
const filmShots=[THUMBNAILS_HERE]
function notifyUser(msg){const t=el('toast');t.textContent=msg;t.classList.add('show');clearTimeout(noteTimer);noteTimer=setTimeout(()=>t.classList.remove('show'),2600)}
function checkpoint(){
 comparing=false
 historyBack.push({build:clone(c),estimate:clone(Project.p.estimate)});if(historyBack.length>30)historyBack.shift()
 historyNext.length=0
}
function syncStats(){
 Rebuild.top();const v=comparing?buildSet(1):c
 el('undo').disabled=!historyBack.length;el('redo').disabled=!historyNext.length
 el('series').textContent=mode?'Fixed reference drawings':comparing?'Comparing  /  reference':'Design   /   0'+(v.look+1)
 const activeKit=donorKits.find(k=>donorZones.every(z=>matchesPatch(v,k.zones[z.id])))
 el('name').textContent=mode?['','Assembly','Front section','Rear section'][mode]:comparing?sets[v.look][0]:activeKit?activeKit.name+' F32 concept':v.frontArch||v.rearArch||v.nose>=4||v.rearKit>=3?'Custom F32':sets[v.look][0]
 el('stats').textContent=mode?'Alpine Wide   ·   fixed geometry':'Front '+(1825+2*v.fw).toLocaleString('en-AU')+' mm   /   Rear '+(1825+2*v.rw).toLocaleString('en-AU')+' mm'
 el('compare').classList.toggle('on',comparing)
 el('compare').querySelector('span').textContent=comparing?'Return':'Compare'
 for (const b of el('film').children)b.classList.toggle('on',+b.dataset.id===v.look&&!mode)
 for(const k of ['fw','rw'])if(el('value'+k))el('value'+k).textContent=(1825+2*c[k]).toLocaleString('en-AU')
}
function changed(fast=false){
 comparing=false;if(mode)setMode(0)
 if(M){applyModel();redraw(fast)}syncStats();Project.queue()
}
function restoreBuild(b,refit=false){c=clone(b);editing={};changed();openTab(tab);if(refit&&M)frame(0)}
function undoStep(back=true){
 let a=back?historyBack:historyNext,b=back?historyNext:historyBack
 if(!a.length)return
 b.push({build:clone(c),estimate:clone(Project.p.estimate)});const earlier=a.pop();Project.p.estimate=earlier.estimate;restoreBuild(earlier.build)
}
function control(row,v){
 const [k,title,t,m,step,u]=row, id='opt-'+k
 let h='<div class="control"><label for="'+id+'">'+title+'</label>'
 if(t==='color')h+='<input id="'+id+'" type="color" value="'+v+'">'
 else if(typeof t==='string')h+='<select id="'+id+'">'+t.split('|').map((s,j)=>'<option value="'+j+'" '+(j===v?'selected':'')+'>'+s+'</option>').join('')+'</select>'
 else h+='<output for="'+id+'"><span>'+v+'</span><small>'+u+'</small></output><input id="'+id+'" type="range" min="'+t+'" max="'+m+'" step="'+step+'" value="'+v+'" style="--v:'+100*(v-t)/(m-t)+'%">'
 return h+'</div>'
}
function bindControl(row,cb,save=true){
 const [k,label,t,m]=row,field=el('opt-'+k);if(!field)return
 let active=false
 const update=()=>{
  if(!active&&save)checkpoint()
  active=true
  const val=t==='color'?field.value:+field.value
  if(field.type==='range'){field.style.setProperty('--v',100*(val-t)/(m-t)+'%');field.parentElement.querySelector('output span').textContent=val}
  cb(val,field.tagName!=='SELECT')
 }
 if(field.tagName==='SELECT')field.onchange=()=>{update();active=false}
 else{field.oninput=update;field.onchange=()=>{active=false;redraw()}}
}
function partsUI(){
 const d=el('edit'),prev=d.scrollTop
 const name={Assembly:'Add or remove panels',Stance:'Width & stance',Guards:'Guards & vents',Skirts:'Side skirts',Roof:'Roof & mirrors',Front:'Front bumper & lights',Bonnet:'Bonnet',Wheels:'Wheels & brakes',Spoilers:'Boot & spoiler',Rear:'Rear bumper & exhaust'}
 const options=row=>typeof row.at(-1)!=='function'||row.at(-1)(c)
 d.innerHTML=('<select class="selectLook" aria-label="Starting look">'+sets.map(([v],i)=>'<option value="'+i+'" '+(i===c.look?'selected':'')+'>'+v+'</option>').join('')+'</select>')+Object.keys(schema).map(k=>'<details name="parts" data-key="'+k+'" '+(k===section?'open':'')+'><summary>'+icon(k)+name[k]+'</summary><div>'+(k==='Stance'?'<div class="split"><div><small>Front target</small><b><span id="valuefw"></span> <small>mm</small></b></div><div><small>Rear target</small><b><span id="valuerw"></span> <small>mm</small></b></div></div>':'')+schema[k].filter(options).map(r=>control(r,c[r[0]])).join('')+(k==='Stance'?'<p class="note">Widening applies to each side. Targets exclude mirrors and added arch trim.</p>':k==='Wheels'?'<p class="note">Push-out follows the arch. Rim diameter changes the sidewall while rolling radius stays at 337 mm.</p>':'')+'</div></details>').join('')
 d.querySelector('.selectLook').onchange=e=>el('film').children[+e.target.value].click()
 d.querySelectorAll('summary').forEach(s=>s.onclick=e=>{
  e.preventDefault()
  const det=s.parentElement,k=det.dataset.key,was=det.open
  for(const p of d.querySelectorAll('details'))p.open=false
  section=was?'':k;det.open=!was
  if(!was){const y=det.getBoundingClientRect().top-d.getBoundingClientRect().top;d.scrollTop+=y
   if(!assembly&&!ortho&&!mode){let cameraIndex=({Guards:0,Skirts:2,Roof:6,Front:0,Bonnet:0,Wheels:8,Spoilers:3,Rear:3,Stance:0,Assembly:0})[k];frame(cameraIndex)}
  }
 })
 for(const row of Object.values(schema).flat().filter(options))bindControl(row,(v,fast)=>{c[row[0]]=v;changed(fast);if(!fast){partsUI();el('opt-'+row[0])?.focus({preventScroll:true})}})
 syncStats();d.scrollTop=prev
}
function inspectUI(){
 const row=['explode','Exploded assembly',0,100,1,'%']
 el('edit').innerHTML='<div class="panelTop"><span class="cap">Live build</span><button class="small fill" id="removeParts">Add or remove panels</button>'+control(row,Math.round(assembly*100))+'<button id="assembled" class="small fill">Reassemble</button><p class="note">Drag to orbit. Shift-drag or use two fingers to pan. Scroll or pinch to zoom. Tap a painted panel to select it.</p><span class="cap">Alpine Wide references</span>'+['Assembly drawing','Front guard section','Rear quarter section','Return to live build'].map((s,i)=>'<button class="small fill" id="study'+i+'">'+s+'</button>').join('')+'<p class="note">Reference linework stays fixed. Use 2D in the viewport for live orthographic views of your build.</p><span class="cap">Reference geometry</span><p class="note">Length 4,638 mm · width 1,825 mm · height 1,362 mm · wheelbase 2,810 mm. The F82 mesh approximates an F32. Verify all sections, packaging and clearances on the car before fabrication.</p></div>'
 el('removeParts').onclick=()=>{section='Assembly';openTab('Parts');const a=el('edit');a.scrollTop+=a.querySelector('[data-key=Assembly]').getBoundingClientRect().top-a.getBoundingClientRect().top}
 bindControl(row,v=>applyExplode(v/100),false)
 el('assembled').onclick=()=>{applyExplode(0);frame(0);inspectUI()}
 for(let i=0;i<4;i++)el('study'+i).onclick=()=>setMode((i+1)%4)
}
function openTab(k){
 const prev=tab;tab=k;el('edit').dataset.now=k
 for(const b of el('tabs').children){b.classList.toggle('on',b.dataset.tab===k);b.setAttribute('aria-pressed',b.dataset.tab===k)}
 if(k!=='Inspect'&&mode)setMode(0)
 if(k==='Build')buildUI();else if(k==='Costs')Rebuild.sidebar();else if(k==='Parts')partsUI();else if(k==='Inspect')inspectUI();else finishUI()
 if(prev!==k)el('edit').scrollTop=0
}
function downloadBlob(blob,filename){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
function dialogBox(title,body,credits=false){
 el('credits').hidden=!credits;el('options').innerHTML=body;el('modalTitle').textContent=title;el('modal').showModal()
}
function guide(){
 dialogBox('F32 widebody concept','<p>Open <strong>Build</strong> to mix donor-inspired F32 components, apply a full styling concept, or select independently for the front and rear arches. Paint and costs are unchanged by styling choices. The 3D reference opens a the original model by its creator separately. <strong>Parts</strong> exposes the underlying dimensions and individual controls.</p><p>Use <strong>Costs</strong> to select a package or swap priced parts. All listing prices are a snapshot from 18/12/2026, including indicative currency conversions. Always reconfirm fitment and delivery. Changing a design look only changes the preview. The quote keeps your parts list and flags differences. Use Save to back up expenses and artwork. Start with <strong>My F32</strong> for the reference look. Alpine Wide adds 47.5 mm per side at the front and 72.5 mm at the rear. Maximum extends the body by 125 and 155 mm per side, before arch trims.</p><p>Orbit by dragging, pinch or scroll to zoom, and pan with two fingers or Shift-drag. Tap a painted panel to change its finish. Each quarter includes the matching roof rail and pillar. Sills, handles and mirror caps are paired.</p><p>Compare toggles the reference look. Edits return you to your build. Inspect opens assembly and cross-section views. Save a JSON file to keep your build and uploaded artwork. Open it again with the folder button.</p><p>Three-dimensional styling study based on an adapted F82 mesh. Vents, glass panels and bumper treatments simulate finishes and add-on geometry. Sizes are design targets. Engineering, road compliance, clearances and fitment require separate verification.</p>',true)
}
function saveMenu(){
 dialogBox('Save & export','<p>Private backups include the full rebuild, original artwork, prices and expenses. Design-only files omit the financial records.</p><button class="primary" id="backupAll">Back up rebuild · JSON</button><button id="toPack">Create quote pack</button><button id="toLog">Expense log</button><button class="primary" id="json">Save editable build · JSON</button><button id="csv">Parts & finish schedule · CSV</button><button id="png">Current view · PNG</button><button id="glb">3D model · GLB</button><p>The GLB contains the configured body and its current assembly positions. Custom decal shaders, glass and reflections can differ in other viewers. Use PNG to preserve the studio appearance.</p>')
 if(!M){el('png').disabled=true;el('glb').disabled=true}
 const save=(id,fn)=>el(id).onclick=async()=>{el('modal').close();try{await fn()}catch(e){notifyUser('Export failed. '+e.message);console.error(e)}}
 save('backupAll',()=>Project.privateBackup());save('toPack',()=>Rebuild.quotes());save('toLog',()=>Rebuild.ledger());save('json',()=>saveJSON(c));save('csv',()=>saveSpecs(c))
 save('glb',async()=>{notifyUser('Preparing model…');viewRotate(false);if(mode)setMode(0)
  if(comparing){comparing=false;changed()}
  const file=await exportModel(M,c);downloadBlob(file,'F32-widebody.glb');notifyUser('Model ready')
 })
 save('png',async()=>{viewRotate(false)
  const ratio=Math.min(3200/viewW,2560/viewH)
  M.resize(viewW,viewH,ratio);M.draw(pose,!mode&&!ortho)
  const data=new Promise(ok=>canvas.toBlob(ok,'image/png'));redraw();const file=await data
  if(!file)throw Error('Image encoder unavailable')
  downloadBlob(file,'F32-view.png')
 })
}
function ui(){
 Rebuild.init()
 document.querySelectorAll('[data-icon]').forEach(b=>{b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));if(b.title)b.setAttribute('aria-label',b.title)})
 el('film').innerHTML=sets.map(([name,hint,colour],i)=>'<button title="'+hint+'" data-id="'+i+'"><img src="'+filmShots[i]+'" alt=""><span><i style="--sw:'+colour+'"></i>'+name+'</span></button>').join('')
 for(const b of el('film').children)b.onclick=()=>{checkpoint();assembly=0;section='Stance';finishPanel=null;restoreBuild(buildSet(+b.dataset.id),true);b.scrollIntoView({block:'nearest',inline:'nearest'})}
 for(const b of el('tabs').children)b.onclick=()=>openTab(b.dataset.tab)
 el('reset').onclick=()=>{checkpoint();assembly=0;restoreBuild(buildSet(c.look),true);notifyUser('Look restored')}
 el('undo').onclick=()=>undoStep();el('redo').onclick=()=>undoStep(false)
 el('compare').onclick=()=>{if(mode)setMode(0);comparing=!comparing;applyModel(comparing?buildSet(1):c);syncStats();redraw();notifyUser(comparing?'Showing My F32  ·  tap again to return':'Your build')}
 el('info').onclick=el('help').onclick=guide;el('close').onclick=()=>el('modal').close()
 el('save').onclick=saveMenu;el('load').onclick=()=>el('file').click()
 el('file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return
  try{if(f.size>65*1024*1024)throw Error('Build exceeds 65 MB')
   Rebuild.openFile(JSON.parse(await f.text()))
  }catch(err){notifyUser('Unable to open build. '+err.message.slice(0,65))}
 }
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!el('modal').open&&!el('rebuildDesk').open&&e.target.tagName!=='INPUT'){
  const k=e.key.toLowerCase();if(['z','y','s'].includes(k)){e.preventDefault();if(k==='s')saveMenu();else undoStep(k==='z'&&!e.shiftKey)}
 }})
 window.repaint=()=>redraw()
 openTab(M?'Build':'Costs');if(M)initView()
}
