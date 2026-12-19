// Public quote output is derived from Project.quote(). Private records stay in Project.
const Rebuild=(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
 const {money,totals}=Costs
 const rows=()=>Project.p.estimate.rows
 const click=(id,f)=>{if(el(id))el(id).onclick=f}
 const close=()=>el('rebuildDesk').close()
 const status=s=>{el('rdStatus').textContent=s}
 const link=a=>a.url?'<a class="under" href="'+esc(a.url)+'" rel="noopener noreferrer" target="_blank">View listing ↗</a>':''
 function desk(title,slim=false,styled=true){
  const d=el('rebuildDesk'),r=document.createElement('div')
  d.dataset.size=slim?'slim':'large'
  if(styled)r.className='f32p'
  el('rdRoot').replaceChildren(r);el('rdTitle').textContent=title;status('')
  if(!d.open)d.showModal()
  d.scrollTop=0;return r
 }
 function top(){
  el('costTop').querySelector('b').textContent=money(totals(rows()).total)
 }
 function init(){
  Project.load(s=>{if(el('rdSave'))el('rdSave').textContent=s})
  if(M)applyModel()
  click('rdClose',close)
  click('costTop',()=>{document.body.classList.remove('focus');openTab('Costs');el('edit').scrollTop=0})
  top()
 }
 const options=(xs,current)=>xs.map((x,i)=>'<option value="'+esc(x)+'" '+(x===current?'selected':'')+'>'+esc(x)+'</option>').join('')
 function changeLines(next,plan=null){
  if(next.length>250){status('The quote can hold up to 250 lines.');return}
  const prev=rows()
  checkpoint()
  Project.p.estimate={plan:plan??Project.p.estimate.plan,rows:next}
  if(plan!=null){
   assembly=0
   restoreBuild(Costs.planDesign(plan,next,c),true)
  }else{
   Costs.remap(prev,next,c);changed()
   if(tab==='Costs')sidebar()
  }
  Project.save();close()
 }
 function selectPlan(i){
  const items=Costs.plans[i][2].map(id=>rows().find(x=>+x.id===id)||Costs.standard(id))
  const tail=rows().filter(x=>!x.slot)
  changeLines([...items,...tail],i)
  el('edit').scrollTop=0
  notifyUser('Package applied. Kept custom costs and any matching price edits.')
 }
 function sidebar(){
  const d=el('edit'),scroll=d.scrollTop,p=Project.p,t=totals(rows())
  const paid=p.expenses.reduce((n,x)=>n+(x.kind==='paid'?x.amount:-x.amount),0)
  const warnings=Costs.check(p.estimate,c)
  const history=new Map()
  for(const payment of p.expenses)history.set(payment.lineId,(history.get(payment.lineId)||0)+(payment.kind==='refund'?-1:1)*payment.amount)
  const items=rows().map(x=>'<button class="rline" data-line="'+esc(x.id)+'"><span><b>'+esc(x.label)+'</b><small>'+x.qty+' × '+esc(x.vendor||x.category)+' · '+esc(x.status)+(history.has(x.id)?' · Paid '+money(history.get(x.id)):'')+'</small></span><span class="amount">'+money(Costs.price(x))+'</span></button>').join('')
  const plans=Costs.plans.map(([name,_,ids],i)=>'<option value="'+i+'" '+(i===p.estimate.plan?'selected':'')+'>'+esc(name)+(ids.length?' · '+money(Costs.sum(ids.map(Costs.standard))):'')+'</option>').join('')
  d.innerHTML='<div class="f32p"><div class="moneyTop"><div class="pair"><span class="k">Priced subtotal</span><span class="pill">'+t.unpriced+' to quote</span></div><div class="sum">'+money(t.total)+'</div><div class="pair smallnote"><span>Parts '+money(t.parts)+'</span><span>Net paid '+money(paid)+'</span></div><div class="actions"><button class="yellow" id="rdPack">Quote pack</button><button id="rdLog">Expenses'+(p.expenses.length?' · '+p.expenses.length:'')+'</button></div></div>'+
   '<label class="planSelect">Base package · original parts prices<select id="rdPlan">'+plans+'</select></label><div class="actions"><button id="rdBrowse">Browse '+partsCatalogue.length+' parts</button><button id="rdAdd">+ Custom cost</button></div>'+
   '<div class="smallnote">Select a line to edit its price, source or quantity. Package changes keep custom costs. Visual edits do not add charges.</div>'+
   (warnings.length?'<div class="warn">'+warnings.map(esc).join('<br>')+'</div>':'')+
   (warnings.some(x=>x.startsWith('Design differs'))?'<button id="rdSync">Match 3D to selected parts</button>':'')+
   '<div class="pair sep"><span class="k">Estimate · '+rows().length+' lines</span><button class="rplain" id="rdExport">Export CSV</button></div>'+
   (items||'<p>Choose a part or add a work item.</p>')+
   '<div class="rdState"><div id="rdSave" class="smallnote">'+esc(Project.safeStatus())+'</div><div class="actions"><button id="rdBackup">Private backup</button><button id="rdOpen">Open file</button></div><p class="smallnote">Keep a backup before switching browsers or moving this file. These AUD prices are a snapshot from 18/12/2026. Check delivery, stock, tax and fitment. Unpriced lines are excluded.</p></div></div>'
  el('rdPlan').onchange=e=>selectPlan(+e.target.value)
  click('rdSync',()=>{checkpoint();Object.assign(c,Costs.assigned(rows()));changed();sidebar();Project.save()})
  click('rdBackup',Project.privateBackup);click('rdOpen',()=>el('file').click())
  click('rdPack',quotes);click('rdLog',ledger);click('rdBrowse',()=>catalogue());click('rdAdd',()=>editor(Costs.blank('x-'+Date.now().toString(36),'','Other')))
  click('rdExport',exportCSV)
  for(const a of d.querySelectorAll('[data-line]'))a.onclick=()=>editor(rows().find(x=>x.id===a.dataset.line))
  d.scrollTop=scroll
 }
 function catalogue(slot='',filter=''){
  const r=desk(slot?(Costs.slotNames[slot]||'Parts')+' options':'Parts catalogue')
  const groups=['All',...Object.keys(Costs.groups)]
  r.innerHTML='<div class="pair"><div><h4>'+money(totals(rows()).total)+' priced</h4><div class="smallnote">AUD · 18/12/2026 · Confirm stock, landed cost and compatibility. You can review any replacements before applying.</div></div><button id="rdNew">+ Custom</button></div>'+
   '<div class="cats">'+groups.map((n,i)=>'<button data-group="'+i+'">'+esc(n)+'</button>').join('')+'</div><input type="search" placeholder="Search by part, supplier or listing number" aria-label="Search catalogue" id="rdSearch" value="'+esc(filter)+'"><div id="rdCount" class="smallnote"></div><div class="catalogList" id="rdMatches"></div>'
  let group=0
  function refresh(){
   const s=el('rdSearch').value.trim().toLowerCase()
   const list=partsCatalogue.filter(x=>(!slot||x.slot===slot)&&(!group||Costs.groups[groups[group]].includes(x.slot))&&[x.vendor,x.note,x.label,x.category,x.url].join(' ').toLowerCase().includes(s))
   el('rdCount').textContent=list.length+' results'
   for(const a of r.querySelectorAll('[data-group]'))a.setAttribute('aria-pressed',String(!slot&&+a.dataset.group===group))
   el('rdMatches').innerHTML=list.map(x=>{
    const current=rows().find(y=>y.id===x.id),swap=rows().some(y=>Costs.clash(y,x))
    return '<div class="listrow"><div><b>'+esc(x.label)+'</b><small>'+esc(x.vendor)+' · '+esc(Costs.slotNames[x.slot])+'</small><small>'+esc(x.note)+'</small>'+link(x)+'</div><div class="gridPrice"><div class="amount">'+money(current?current.unit:x.unit)+'</div><div class="actions"><button data-part="'+x.id+'" class="'+(current?'':'yellow')+'">'+(current?'Edit':swap?'Swap':'Add')+'</button></div></div></div>'
   }).join('')
   for(const a of r.querySelectorAll('[data-part]'))a.onclick=()=>editor(rows().find(x=>x.id===a.dataset.part)||Costs.standard(a.dataset.part),()=>catalogue(slot,s))
  }
  click('rdNew',()=>editor(Costs.blank('x-'+Date.now().toString(36),'','Other')))
  for(const a of r.querySelectorAll('[data-group]'))a.onclick=()=>{slot='';group=+a.dataset.group;el('rdTitle').textContent='Parts catalogue';refresh()}
  el('rdSearch').oninput=refresh;refresh()
 }
 function editor(x,back){
  const r=desk(x.label||'Add a cost',true),current=rows().some(y=>y.id===x.id)
  const clashes=rows().filter(y=>y.id!==x.id&&Costs.clash(x,y))
  const covered=Costs.occupied(x).slice(1)
  const input=(k,title,n,wide=false,type='text',v=x[k])=>'<label class="'+(wide?'wide':'')+'">'+title+'<input name="'+k+'" type="'+type+'" maxlength="'+n+'" value="'+esc(v)+'" '+(k==='label'?'required':'')+'></label>'
  const select=(k,title,ls)=>'<label>'+title+'<select name="'+k+'">'+options([...new Set(ls)],x[k])+'</select></label>'
  const base=Costs.cat.get(x.id)
  r.innerHTML=(back?'<button class="rplain" id="rdReturn">‹ Catalogue</button>':'')+
  (clashes.length?'<div class="warn">Applying replaces '+clashes.map(a=>esc(a.label)).join(' and ')+'. Any other items in that bundle will also leave the estimate. Linked expenses stay in your log.</div>':'')+
  (covered.length?'<p>Included with this item · '+covered.map(k=>Costs.slotNames[k]).join(', ')+'</p>':'')+
  (base?'<p>'+esc(base.vendor)+' · '+money(base.unit)+' &nbsp; '+link(base)+'</p>':'')+
  '<form id="rdItem"><div class="formgrid">'+input('label','Item',75,true)+
  '<label>Quantity<input name="qty" required type="number" min="1" max="999" step="1" value="'+x.qty+'"></label>'+
  '<label>Unit AUD · blank if unknown<input name="unit" inputmode="decimal" placeholder="To quote" maxlength="12" value="'+(x.unit===null?'':(x.unit/100).toFixed(2))+'"></label>'+
  select('category','Category',[x.category,...Costs.other])+select('status','Price source',['Listed','Estimate','Quoted','To quote','Supplied'])+
  input('vendor','Supplier / workshop',75,true)+input('url','Supplier link · HTTPS',1000,true,'url')+
  '<label class="wide">Notes shared in the quote<textarea name="note" maxlength="250">'+esc(x.note)+'</textarea></label></div>'+
  '<div class="pair sep"><span class="k">Line total</span><b class="amount" id="rdLineSum"></b></div><div class="actions"><button class="yellow" type="submit">'+(current?'Save changes':clashes.length?'Apply swap':'Add to build')+'</button>'+
  (base&&Costs.alternatives(x.slot).length>1?'<button type="button" id="rdSwap">Alternatives</button>':'')+
  (current?'<button type="button" id="rdPay">Log payment</button><button type="button" class="danger" id="rdRemove">Remove</button>':'')+'</div></form>'
  const f=el('rdItem'),a=f.elements
  function read(){
   const data=Object.fromEntries(new FormData(f))
   const s=data.unit.trim().replace(/^(A?\$)\s*/i,'')
   if(s&&!/^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(s))throw Error('Use an AUD amount with up to two decimal places.')
   const unit=s?Math.round(Number(s.replaceAll(',',''))*100):null
   return Project.line({...data,id:x.id,qty:+data.qty,unit})
  }
  function review(){
   status('')
   try{el('rdLineSum').textContent=money(Costs.price(read()))}catch(e){el('rdLineSum').textContent='—'}
  }
  a.namedItem('unit').oninput=()=>{const s=a.namedItem('status');if(!a.namedItem('unit').value)s.value='To quote';else if(['Listed','To quote'].includes(s.value))s.value='Estimate'}
  a.namedItem('status').onchange=e=>{if(e.target.value==='To quote')a.namedItem('unit').value='';if(e.target.value==='Listed'&&base)a.namedItem('unit').value=base.unit==null?'':(base.unit/100).toFixed(2);review()}
  f.oninput=review;review()
  f.onsubmit=e=>{
   e.preventDefault()
   try{
    const y=read()
    let next=rows().filter(b=>!clashes.includes(b)).map(b=>b.id===x.id?y:b)
    if(!current)next.splice(Math.max(0,clashes.length?rows().indexOf(clashes[0]):y.slot?next.filter(b=>b.slot).length:next.length),0,y)
    changeLines(next)
   }catch(err){status(err.message)}
  }
  click('rdPay',()=>{
   try{
    const y=read()
    if(Object.keys(y).some(k=>y[k]!==x[k])){status('Save edits before logging a payment.');return}
    ledger()
    const b=el('rdRoot');b.querySelector('[data-add]').click()
    const field=b.querySelector('[name=lineId]');field.value=x.id;field.dispatchEvent(new Event('change',{bubbles:true}))
   }catch(e){status(e.message)}
  })
  click('rdSwap',()=>catalogue(x.slot));click('rdRemove',()=>changeLines(rows().filter(y=>y.id!==x.id)));if(back)click('rdReturn',back)
 }
 function ledger(){
  const p=Project.p,t=totals(rows())
  renderExpenseDesk(desk('Rebuild expenses',false,false),{
   expenses:p.expenses,lines:Costs.computed(rows()),budget:p.budget,estimate:t.total,unpriced:t.unpriced,
   save(entries,budget){p.expenses=entries;p.budget=budget;Project.save();top();if(tab==='Costs')sidebar()},
   toast:msg=>status(msg+' · '+Project.safeStatus())
  })
 }
 let imageKey='',savedImages=[]
 function shots(){
  if(!M)return []
  const key=JSON.stringify(c);if(key===imageKey&&savedImages.length===2)return savedImages
  const oldA=assembly,oldW=wire
  viewRotate(false)
  try{
   assembly=0;wire=false;M.prepare(0);M.theme(0);applyModel(c);M.resize(1360,750,1)
   const images=[0,3].map(i=>{M.draw(M.preset(i,[.9,.78]),true);return canvas.toDataURL('image/jpeg',.93)})
   imageKey=key;savedImages=images;return images
  }catch(e){console.warn(e);return []}
  finally{assembly=oldA;wire=oldW;M.prepare(mode);M.theme(theme);applyModel(comparing?buildSet(1):c);redraw()}
 }
 const exportCSV=()=>downloadBlob(new Blob([quoteCSV(Project.quote())],{type:'text/csv;charset=utf-8'}),'F32-parts.csv')
 function quotes(){
  const p=Project.p,r=desk('Workshop quote pack')
  const input=(k,title,wide=false)=>'<label class="'+(wide?'wide':'')+'">'+title+'<input name="'+k+'" maxlength="'+Project.limits[k]+'" value="'+esc(p.meta[k])+'"></label>'
  const warnings=Costs.check(p.estimate,c),t=totals(rows())
  r.innerHTML='<div class="sidecols"><div><div class="pair"><div class="k">Request for quote</div><span class="pill">'+t.unpriced+' to quote</span></div><div class="sum">'+money(t.total)+'</div><p>Share the selected parts, supplier links, build settings and two concept views. Your budget, receipts and transactions stay private.</p>'+
   '<div class="formgrid" id="quoteFields">'+input('name','Build title',true)+input('id','Quote reference')+input('shop','Workshop')+input('contact','Reply to',true)+'<label class="wide">Scope and workshop notes<textarea name="notes" maxlength="800" rows="5">'+esc(p.meta.notes)+'</textarea></label></div>'+
   '<div class="actions"><button id="rdZIP" class="yellow">Quote ZIP</button><button id="rdPDF">Print / PDF</button><button id="rdHTML">HTML</button><button id="rdCSV">Parts CSV</button></div><div class="smallnote">ZIP includes a printable request, parts and specification spreadsheets in CSV format, and rendered JPGs when available. For PDF, select Save as PDF in the print window.</div></div>'+
   '<div><div id="rdShots"><p>Rendering your build…</p></div><div class="warn">'+warnings.map(esc).join('<br>')+'</div></div></div>'+
   '<div class="sep"><div class="pair"><h4>Saved versions</h4><button id="rdArchive">Save version</button></div><p>Keep up to '+Project.maxRecords+' versions. Saving advances the reference. Restoring a version keeps your current expenses and budget.</p><div id="rdRevs"></div></div>'
  el('quoteFields').oninput=e=>{if(Object.hasOwn(Project.limits,e.target.name)){p.meta[e.target.name]=e.target.value;Project.queue()}}
  const photos=shots()
  el('rdShots').innerHTML=photos.length?photos.map((src,i)=>'<img src="'+src+'" class="modelThumb" alt="'+(i?'Rear':'Front')+' concept"><p class="smallnote">'+(i?'Rear':'Front')+' three-quarter · styling reference</p>').join(''):'<div class="warn">3D unavailable. This quote will contain the specification and costs without images.</div>'
  const get=()=>{Project.save();return Project.quote(photos)}
  click('rdZIP',()=>{downloadBlob(quoteArchive(get()),'F32-Quote-Pack.zip');status('Quote pack prepared. No private spending records included.')})
  click('rdHTML',()=>downloadBlob(new Blob([makeQuotePack(get())],{type:'text/html;charset=utf-8'}),'F32-request.html'))
  click('rdCSV',exportCSV)
  click('rdPDF',async()=>{const q=get();close();try{await mountQuotePrint(q)}catch(e){notifyUser('Print unavailable. Download the HTML and print from your browser.')}})
  function versions(){
   const v=el('rdRevs')
   v.innerHTML=p.snapshots.map((a,i)=>'<div class="listrow"><div><b>'+esc(a.meta.id)+' · '+money(totals(a.estimate.rows).total)+'</b><small>'+esc(a.date)+' · '+esc(a.meta.shop||a.meta.name)+'</small></div><div><button data-restore="'+i+'">Restore</button> <button class="danger" data-drop="'+i+'">Delete</button></div></div>').join('')
   for(const a of v.querySelectorAll('[data-drop]'))a.onclick=()=>{if(a.textContent==='Delete'){a.textContent='Confirm delete';return}p.snapshots.splice(+a.dataset.drop,1);Project.save();versions();status('Version deleted.')}
   for(const a of v.querySelectorAll('[data-restore]'))a.onclick=()=>{
    if(a.textContent==='Restore'){a.textContent='Replace current?';return}
    const s=p.snapshots[+a.dataset.restore];checkpoint();p.meta=clone(s.meta);p.estimate=clone(s.estimate);assembly=0;close();openTab('Costs');restoreBuild(s.build,true);Project.save();notifyUser('Restored '+s.meta.id)
   }
  }
  click('rdArchive',()=>{
   if(p.snapshots.length>=Project.maxRecords){status('Version history full. Back up your rebuild, then remove an older version.');return}
   p.snapshots.unshift(Project.snapshot());Project.nextRef()
   r.querySelector('input[name="id"]').value=p.meta.id;Project.save();versions();status('Version saved · '+Project.safeStatus())
  })
  versions()
 }
 function openFile(data){
  if(data?.edition===3){
   const b=readBuild(data);checkpoint();assembly=0;restoreBuild(b,true);Project.save()
   notifyUser('Design opened. Existing prices and expenses retained.');return
  }
  const valid=Project.validate(data),p=valid.project,r=desk('Restore private backup',true)
  r.innerHTML='<h4>'+esc(p.meta.name)+'</h4><p>'+money(totals(p.estimate.rows).total)+' · '+p.expenses.length+' transactions · '+p.snapshots.length+' saved versions</p><div class="warn">Restoring will replace the current build, pricing, versions and expenses in this browser. Back up first if you want to keep them.</div><div class="actions"><button id="rdKeep">Back up current</button><button class="yellow" id="confirmRestore">Restore backup</button></div>'
  click('rdKeep',Project.privateBackup)
  click('confirmRestore',()=>{Project.replace(valid);assembly=0;close();openTab('Costs');restoreBuild(valid.build,true);notifyUser('Rebuild restored · '+Project.safeStatus())})
 }
 function fallback(){
  for(const x of document.querySelectorAll('#stage .tools,#stage .dock,.legend,#film,#tabs button:not([data-tab="Costs"])'))x.style.display='none'
  el('status').textContent='3D unavailable · reference image only'
  el('car').style.display='none'
  ui()
 }
 function openConcept(id){const existing=rows().find(x=>x.id===id);editor(existing||Costs.standard(id))}
 return {init,top,sidebar,quotes,ledger,openFile,fallback,catalogue,shots,openConcept}
})()
