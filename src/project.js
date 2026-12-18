// A backup is private. A quote is always projected onto a separate set of public fields.
const Project=(()=>{
 const key='f32.rebuild.ledger.v1', maxRecords=12, limits={id:36,name:70,contact:85,shop:85,notes:800}
 const today=()=>new Intl.DateTimeFormat('en-AU',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Australia/Sydney'}).format(new Date())
 const init=()=>({estimate:Costs.initial(),budget:0,expenses:[],snapshots:[],meta:{id:'F32-'+today().split('/').reverse().join('')+'-01',name:'F32 widebody concept',shop:'',contact:'',notes:'Please quote the selected parts and the front-left repair separately. Confirm the bonnet, sensor and washer openings, headlamp equipment and windscreen options against the VIN. List any concealed damage after strip-down. Airbags and restraint system work are excluded from this estimate.'}})
 let p=init(),timer,loaded=false,saved=false,blocked=false,callback=()=>{}
 function assert(test,k){if(!test)throw Error('Invalid '+k)}
 function txt(s,n,multi=false){assert(typeof s==='string'&&s.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s)&&(multi||!/[\r\n\t]/.test(s)),'text field');return s}
 function validURL(s){txt(s,1000);if(!s)return s;const u=new URL(s);assert(u.protocol==='https:'&&!u.username&&!u.password,'supplier link');return s}
 function fields(obj,rules){return Object.fromEntries(Object.entries(rules).map(([k,n])=>[k,txt(obj[k],n,k==='notes'||k==='note')]))}
 function line(raw){
   const item=fields(raw,{id:90,label:75,vendor:75,category:75,note:250,status:20})
   const source=Costs.cat.get(item.id)
   assert(source||/^(?:x-[a-zA-Z0-9-]+|job-(ship|panel|paint))$/.test(item.id),'item reference')
   assert(item.label.trim().length&&item.category.trim().length,'item name')
   assert(Number.isInteger(raw.qty)&&raw.qty>0&&raw.qty<=999,'quantity')
   assert(raw.unit===null||Number.isSafeInteger(raw.unit)&&raw.unit>=0&&raw.unit<=999999999,'price')
   assert(['Listed','Estimate','Quoted','To quote','Supplied'].includes(item.status),'pricing status')
   item.unit=raw.unit;item.qty=raw.qty;item.url=validURL(raw.url);item.slot=source?.slot||''
   if(item.unit===null)item.status='To quote'
   else if(item.status==='To quote')item.status='Estimate'
   if(item.status==='Listed'&&(!source||item.unit!==source.unit||item.url!==source.url||item.vendor!==source.vendor||item.label!==source.label))item.status='Estimate'
   return item
 }
 function estimate(t){
   assert(t&&Number.isInteger(t.plan)&&Costs.plans[t.plan]&&Array.isArray(t.rows)&&t.rows.length<=250,'estimate')
   let rows=[]
   for(const row of t.rows){
    let a=line(row);assert(!rows.some(b=>a.id===b.id||Costs.clash(a,b)),'duplicate quote item');rows.push(a)
   }
   return {plan:t.plan,rows}
 }
 function readSnapshot(data){
   return {meta:fields(data.meta,limits),estimate:estimate(data.estimate),build:readBuild({edition:3,build:data.build}),date:txt(data.date,10)}
 }
 function snapshot(){return clone({build:c,estimate:p.estimate,meta:p.meta,date:today()})}
 function backup(){return {edition:4,kind:'F32-private-rebuild',...snapshot(),snapshots:p.snapshots,expenses:p.expenses,budget:p.budget}}
 function validate(data){
   assert(data?.edition===4&&data.kind==='F32-private-rebuild','project format')
   const {meta,estimate,build}=readSnapshot(data)
   assert(Array.isArray(data.snapshots)&&data.snapshots.length<=maxRecords,'revision history')
   const a=normaliseExpenseDesk(data.expenses,data.budget)
   return {project:{meta,estimate,snapshots:data.snapshots.map(readSnapshot),...a},build}
 }
 function save(){
   clearTimeout(timer);if(!loaded||blocked)return
   let ok=false
   try{localStorage.setItem(key,JSON.stringify(backup()));ok=true}catch{}
   const trigger=ok!==saved;saved=ok;callback(safeStatus())
   if(trigger&&!ok)notifyUser('Storage full or disabled. Download a private backup.')
 }
 function queue(){clearTimeout(timer);timer=setTimeout(save,350)}
 function safeStatus(){return blocked?'Storage needs attention. Export a backup.':saved?'Saved in this browser':'Local save unavailable. Back up to a file.'}
 function load(cb){
   callback=cb
   let raw
   try{raw=localStorage.getItem(key)}catch{}
   if(raw){
    try{const {project,build}=validate(JSON.parse(raw));p=project;c=build;saved=true}
    catch{blocked=true}
   }
   if(!saved)c=Costs.planDesign(0,p.estimate.rows,c)
   loaded=true;save()
   window.addEventListener('pagehide',save)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
 }
 function replace(valid){p=valid.project;blocked=false;c=clone(valid.build);historyBack.length=0;historyNext.length=0;save()}
 function privateBackup(){downloadBlob(new Blob([JSON.stringify(backup())],{type:'application/json'}),'F32-rebuild-private-'+today().split('/').reverse().join('')+'.json')}
 function nextRef(){const ref=p.meta.id||'F32';p.meta.id=ref.slice(0,29).replace(/-\d{2,4}$/,'')+'-'+String((+ref.match(/-(\d{2,4})$/)?.[1]||0)+1).padStart(2,'0')}
 function specs(b){
   let v=[],add=(group,label,value)=>v.push({group,label,value:String(value)})
   add('Body','Front span',1825+b.fw*2+' mm');add('Body','Rear span',1825+b.rw*2+' mm')
   for(const [g,rows] of Object.entries(schema)){
    for(const r of rows){
     const [k,label,m]=r;if(typeof r.at(-1)==='function'&&!r.at(-1)(b))continue
     if(g==='Assembly'&&b[k])continue
     const out=typeof m==='number'?b[k]+' '+r[5]:m==='color'?b[k]:m.split('|')[b[k]]
     add(g,label+(k==='fw'||k==='rw'?' per side':''),out)
    }
   }
   add('Glass','Tint',b.tint+'%')
   for(const name of paintNames){
     const panel=b.paints[name],decal=b.decals[name]
     if(panel)add('Finish',name,panel.color.toUpperCase()+' · '+finishes[panel.finish])
     if(decal?.style)add('Artwork',name,graphics[decal.style]+' · '+(decal.scale??60)+'%')
   }
   return v
 }
 function quote(photos=[]){
   const lines=Costs.computed(p.estimate.rows),t=Costs.totals(lines),flags=Costs.check(p.estimate,c)
   const notes=p.meta.notes+(flags.length?'\n'+flags.join(' '):'')
   return {...p.meta,id:p.meta.id.trim()||'F32',name:p.meta.name.trim()||'F32 widebody concept',date:today(),notes,
     vehicle:'2015 BMW F32 coupé · RHD · pre-LCI · Sydney, NSW',lines,photos,total:t.total,unpriced:t.unpriced,
     specs:[{group:'Pricing',label:'Listing snapshot',value:'18/12/2026 · AUD'},{group:'Pricing',label:'Base package',value:Costs.plans[p.estimate.plan][0]},...specs(c)]}
 }
 return {load,save,queue,line,validate,backup,privateBackup,replace,quote,safeStatus,get p(){return p},snapshot,nextRef,today,maxRecords,limits}
})()
