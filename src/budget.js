// Costing data is deliberately separate from the mesh. Every value is in AUD cents.
const Costs=(()=>{
 const cat=new Map(partsCatalogue.map(x=>[x.id,x]))
 const slotNames={package:'Body kit',bumper:'Front bar',bonnet:'Bonnet',guard:'Guards',grille:'Kidneys',lip:'Front lip',lamp:'Headlamp',support:'Support',liner:'Arch liner',glass:'Glass',fog:'Fog light',pdc:'Parking',washer:'Washer',washerCap:'Jet cover',skirt:'Skirts',decal:'Sill vinyl',diffuser:'Diffuser',boot:'Spoiler',tips:'Exhaust',tail:'Rear lights',drl:'DRLs',caps:'Wheel caps',badges:'Badges',rearGuard:'Rear quarter fabrication',wheel:'Wheel package'}
 const groups={'Kits & bumpers':['package','bumper','lip','grille'],'Panels & repair':['bonnet','guard','rearGuard','support','liner','glass','washer','washerCap','pdc'],'Lighting':['lamp','fog','drl','tail'],'Aero & trim':['skirt','decal','diffuser','boot','tips','caps','badges'],'Wheels':['wheel']}
 const other=['Labour','Paint','Delivery','Import costs','Inspection','Parts','Other']
 const coverage={12:['lip'],34:['lip'],53:['lip'],16:['bonnet','guard','bumper','lip','skirt','diffuser'],20:['bumper','boot','diffuser'],22:['skirt'],23:['skirt','boot'],24:['lip','skirt','boot'],25:['lip','skirt','boot'],26:['bumper'],27:['bumper','lip','boot'],28:['guard','bumper','bonnet','lip','skirt','boot','diffuser'],33:['bumper']}
 const plans=[
 ['M4 front',1,[34,0,1,29,4,5,6,7,43,45,46]],
 ['Front repair only',1,[34,0,1,29,4,5,6,7]],
 ['M-Tech front',1,[2,30,0,1,29,4,5,6,7,43,45,46]],
 ['M4 conversion',1,[16,29,4,5,6,7,43,45,46]],
 ['LCK widebody',0,[20,0,1,29,4,5,6,7,43,45,46]],
 ['Wide&Wild',0,[22,2,0,1,29,4,5,6,7,43,45,46]],
 ['SR66 direct',0,[24,2,0,1,29,4,5,6,7,43,45,46]],
 ['SR66 Australia',0,[25,2,0,1,29,4,5,6,7,43,45,46]],
 ['Blank parts list',1,[]]]
 const bySlot=x=>x.slot||'custom'
 const occupied=x=>[bySlot(x),...(coverage[x.id]||[])]
 function clash(a,b){return a.slot&&b.slot&&occupied(a).some(s=>occupied(b).includes(s))}
 const price=x=>x.unit==null?null:x.qty*x.unit
 const computed=lines=>lines.map(x=>({...x,total:price(x)}))
 const sum=lines=>lines.reduce((s,x)=>s+(price(x)??0),0)
 const totals=rows=>({total:sum(rows),unpriced:rows.filter(x=>x.unit==null).length,parts:sum(rows.filter(x=>x.slot||x.category==='Parts'))})
 const money=n=>n==null?'To quote':'A$'+(n/100).toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2})
 function standard(id){
  const a=cat.get(String(id));if(!a)throw Error('Unknown supplier item')
  const {label,vendor,unit,url,note,category,slot}=a
  return {id:a.id,label,vendor,url,note,category,slot,unit,qty:a.id==='42'?2:1,status:unit==null?'To quote':'Listed'}
 }
 const blank=(id,label,category,note='')=>({id,label,vendor:'',unit:null,url:'',note,category,slot:'',qty:1,status:'To quote'})
 const openItems=()=>[blank('job-ship','Freight, import and clearance','Delivery','Quote delivery to Sydney. Separate GST, clearance and duty where applicable.'),blank('job-panel','Trial fitting and panel labour','Labour','Measure before cutting. Confirm kit clearances, panel alignment and required brackets.'),blank('job-paint','Preparation, paint and blending','Paint','Confirm the body colour code and all adjacent blends. Price materials and labour.')]
 const initial=()=>({plan:0,rows:[...plans[0][2].map(standard),...openItems()]})
 const alternatives=slot=>partsCatalogue.filter(x=>x.slot===slot)
 const productPatch={
   0:{bonnet:0,vents:0,part1:1},52:{bonnet:0,vents:0,part1:1},19:{bonnet:2,vents:1,part1:1},
   1:{vent:0,part3:1},18:{vent:1,part3:1,part4:1},2:{nose:3,part0:1},12:{nose:1,splitter:4,part0:1},17:{nose:1,part0:1},34:{nose:1,part0:1,splitter:4,reach:65},53:{nose:1,part0:1,splitter:4},
   3:{grille:0},29:{grille:0},57:{grille:0},58:{splitter:4,part0:1},30:{splitter:4,part0:1},35:{splitter:1,part0:1},36:{splitter:1,part0:1},
   4:{part2:1},8:{part2:1},9:{part2:1},49:{part2:1},45:{drl:1,part2:1},56:{drl:1,part2:1},43:{tailLens:1,tailLED:1},44:{tailLens:1,tailLED:1},55:{tailLens:1,tailLED:1},
   31:{diffuser:3,exhaust:3,part9:1},32:{skirt:2,skirtFinish:2},37:{skirt:1,skirtFinish:1},38:{sillGraphic:2},39:{diffuser:1,exhaust:3,part9:1},40:{diffuser:3,exhaust:3,part9:1},
   41:{boot:1},42:{exhaust:3,tipSize:76,tipFinish:0},46:{caps:0},47:{caps:0},48:{badges:0},
   16:{part0:1,part1:1,part3:1,part4:1,part9:1,fw:0,rw:0,flare:0,nose:1,splitter:4,vent:1,bonnet:1,vents:3,skirt:1,rearKit:1,diffuser:3,exhaust:3},
   20:{part0:1,part9:1,fw:47.5,rw:72.5,flare:2,nose:2,boot:2,diffuser:3,rearKit:2},
   21:{fw:60,rw:70,flare:1},22:{fw:60,rw:70,flare:1,skirt:2},23:{fw:60,rw:70,flare:1,skirt:2,boot:2},
   24:{fw:47.5,rw:72.5,flare:2,skirt:2,boot:2,splitter:4},25:{fw:47.5,rw:72.5,flare:2,skirt:2,boot:2,splitter:4},
   26:{part0:1,nose:2},27:{fw:47.5,rw:72.5,flare:2,nose:2,part0:1,splitter:1,boot:3,rearKit:2,part9:1},
   28:{fw:60,rw:70,part0:1,part1:1,part3:1,part4:1,part9:1,flare:1,vent:3,skirt:3,nose:2,bonnet:2,vents:2,splitter:3,boot:3,diffuser:2,rearKit:2},
   33:{part0:1,nose:1}}
 Object.assign(productPatch,Object.fromEntries(donorOptions.map(o=>[o.id,o.patch])));
 // Dropping a purchase reuses the fitted part except optional add-ons.
 const reset={lip:{splitter:0},drl:{drl:2},tail:{tailLens:0},caps:{caps:1},badges:{badges:0},boot:{boot:1},guard:{vent:0,frontArch:0},rearGuard:{rearArch:0},wheel:{frontWheel:0,rearWheel:0},bonnet:{bonnet:0,vents:0},bumper:{nose:1,frontIntakeWidth:100,frontIntakeHeight:100},diffuser:{diffuser:1},skirt:{skirt:1,skirtFinish:0},decal:{sillGraphic:2},tips:{exhaust:3,tipSize:94},package:{fw:0,rw:0,flare:0,frontArch:0,rearArch:0,rearKit:1},grille:{grille:0}}
 const assigned=rows=>{
  let out={}
  for (const a of [...rows].sort((a,b)=>Number(a.slot==='package')-Number(b.slot==='package')))Object.assign(out,productPatch[a.id]||{})
  return out
 }
 function remap(before,after,b){
  const old=assigned(before),next=assigned(after),keys=new Set()
  const ids=xs=>xs.map(x=>x.id)
  for (const a of before.filter(a=>!ids(after).includes(a.id))){
   for (const k of occupied(a))Object.assign(b,reset[k]||{})
   for(const k of Object.keys(productPatch[a.id]||{}))keys.add(k)
  }
  for(const a of after.filter(a=>!ids(before).includes(a.id)))for(const k of Object.keys(productPatch[a.id]||{}))keys.add(k)
  for(const k of new Set([...keys,...Object.keys(next)]))if(next[k]!=null&&(keys.has(k)||next[k]!==old[k]))b[k]=next[k]
 }
 function planDesign(i,rows,old){
  if(i===8)return clone(old)
  const design=buildSet(plans[i][1]);Object.assign(design,{drl:2,tailLens:0,caps:1,splitter:0},assigned(rows))
  for(const k of ['paints','decals','tint','wheel','rim','caliper','frontD','rearD','roof','aerial','badges'])if(old&&k in old)design[k]=clone(old[k])
  return design
 }
 function check(p,b){
  const result=[],ids=p.rows.map(x=>x.id),keys=new Set()
  for(const [k,v] of Object.entries(assigned(p.rows)))if(v!==b[k])keys.add(Object.values(schema).flat().find(row=>row[0]===k)?.[1]||k)
  if(keys.size)result.push('Design differs from the selected parts preview for '+[...keys].join(', ')+'. Confirm substitutions before ordering.')
  if((b.fw||b.rw||b.flare||b.frontArch||b.rearArch)&&!p.rows.some(x=>[20,21,22,23,24,25,27,28].includes(+x.id)||(+x.id>=1000&&['guard','rearGuard'].includes(x.slot))))result.push('Wide arches are shown without a matching flare kit. Price any custom fabrication separately.')
  if(p.rows.some(x=>+x.id>=1000))result.push('Custom concept items require a fabrication quote. No donor parts or fitment have been confirmed.');
  if(ids.includes('34')&&p.rows.some(x=>x.slot==='grille'))result.push('Confirm whether SY-668 includes both kidney inserts. Remove the separate pair if supplied.')
  if(ids.includes('20'))result.push('F32 fitment is on hold. The LCK title and F36 compatibility table conflict. Verify all four arches, the bumper covers and the quad exhaust.')
  if(ids.some(i=>['20','24','25','27'].includes(i)))result.push('The widths shown are design targets. The supplier has not confirmed these offsets.')
  if(ids.includes('18')&&ids.some(k=>['20','21','22','23','24','25','27'].includes(k)))result.push('Check flare compatibility with vented guards before ordering.')
  if(ids.includes('20'))result.push('Front lip inclusion is unconfirmed. Check any separate skirts or splitter with the LCK mouldings.')
  if(ids.includes('52'))result.push('Confirm the F30 bonnet against this F32 VIN before purchase.')
  if(ids.includes('9')&&ids.includes('45'))result.push('Incompatible selection. The yellow boards require non-adaptive xenons.')
  if(ids.some(i=>['24','25'].includes(i)))result.push('SR66 requires compatible M-Performance bumper profiles. Check the actual mouldings.')
  if(ids.includes('28'))result.push('Track components only. Do not assume road suitability.')
  if(ids.some(i=>['26','33'].includes(i)))result.push('Only a single component is costed. Get a full parts manifest.')
  return result
 }
 return {cat,plans,slotNames,groups,other,occupied,clash,price,computed,sum,totals,money,standard,blank,initial,alternatives,assigned,remap,planDesign,check}
})()
