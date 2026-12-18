const el=id=>document.getElementById(id), E=Engine, canvas=el('car'), clone=o=>JSON.parse(JSON.stringify(o)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const components={'Front bumper':['Front bumper','Splitter'],'Bonnet':['Bonnet'],'Headlamps':['Headlamps'],'Left guard':['Left guard'],'Right guard':['Right guard'],'Left door':['Left door'],'Right door':['Right door'],'Roof panel':[],'Boot lid':['Boot lid'],'Rear bumper':['Rear bumper'],'Front wheels':['Front left wheel','Front right wheel'],'Rear wheels':['Rear left wheel','Rear right wheel']}
const componentRows=Object.keys(components).map((title,i)=>['part'+i,title,'Removed|Installed'])
const base={...Object.fromEntries(componentRows.map(([k])=>[k,1])),fw:0,rw:0,stance:0,paints:{All:{color:'#ededee',finish:0}},decals:{},...paintDefaults,...noseDefaults,...sideDefaults,...tailDefaults,...wheelsDefaults}
const sets=[
 ['Alpine Wide','Gloss white','#edefef',{fw:47.5,rw:72.5,vent:1,mirrors:4,frontTyre:260,rearTyre:286,stance:9}],
 ['My F32','Reference width','#ffffff',{}],
 ['Sprint','Metallic blue','#175ccb',{fw:62,rw:88,vent:3,mirrors:4,frontTyre:265,rearTyre:295,stance:10,vents:1,grille:2,skirt:2,boot:2,rim:'#34363b',caliper:'#efd03b',paints:{All:{color:'#155ace',finish:1},Roof:{color:'#393b41',finish:5}}}],
 ['Heritage','Deep green','#0c5a45',{fw:31,rw:50,stance:8,frontTyre:245,rearTyre:275,boot:1,grille:1,wheel:1,rim:'#bc9358',drl:2,sillGraphic:0,paints:{All:{color:'#125b46',finish:1}}}],
 ['Graphite','Satin grey','#676b71',{fw:82,rw:114,stance:14,vent:2,flare:1,frontTyre:275,rearTyre:305,canards:1,nose:2,boot:3,wingHeight:185,wingSpan:1520,wheel:2,rim:'#25262b',paints:{All:{color:'#5b6067',finish:2}}}],
 ['Maximum','Track study','#b41121',{fw:125,rw:155,stance:12,vent:3,flare:2,vents:2,mirrors:4,frontTyre:285,rearTyre:315,nose:2,splitter:3,canards:2,skirt:3,boot:3,wingHeight:240,wingSpan:1700,diffuser:2,exhaust:4,tipFinish:2,caliper:'#e7b339',paints:{All:{color:'#ba1825',finish:0},Roof:{color:'#33373a',finish:5},Bonnet:{color:'#343537',finish:5}}}]
]
const buildSet=i=>clone({...base,...sets[i][3],look:i})
let c=buildSet(0),M,byId,parts=[],pose,mode=0,index=0,assembly=0,wire=false,theme=0,ortho=false
function applyModel(b=c){
 M.car.offsets(b.fw,b.rw)
 parts.forEach(update=>update(b,wire))
 for(const [k,title] of componentRows){
   for(const name of components[title])M.car.parts[name].visible=!!b[k]
   if(title==='Roof panel'){
    byId(227).visible=!!b[k];byId(81).visible=!!b[k]&&b.aerial!==3
    for(const obj of M.car.parts.Body.children)if(obj.name==='Roof and mirrors')obj.visible=!!b[k]
   }
 }
 explode(b)
 M.car.wire(wire)
}
function explode(b=c){
 M.expand(assembly)
 for(const [n,g] of Object.entries(M.car.parts))if(!/wheel/i.test(n))g.position.y-=b.stance
}
async function start(){
 M=await E.create(canvas,JSON.parse(el('data').textContent))
 el('data').remove()
 let ids={};M.car.root.traverse(m=>{if(m.userData.id!=null)ids[m.userData.id]=m});byId=i=>ids[i]
 parts=[makePaint,makeNose,makeSide,makeTail,makeWheels].map(fn=>fn(E,M.car,byId))
 M.prepare(0);applyModel();M.resize(950,600,1);pose=M.preset(0,[.88,.68])
 if(typeof ui==='function')ui();else M.draw(pose)
 window.ready=true
}
// Start once all UI, pricing and import modules are defined.
queueMicrotask(()=>start().catch(e=>{
 window.failure=e.stack||e.message;console.error(e);
 if(!M) Rebuild.fallback();else el('status').textContent='Studio failed to start. '+e.message
}))
