/* Donor-inspired recipes only. All dimensions and geometry are native F32 concept treatments.
   No donor paint, decals, car meshes or asserted physical interchangeability. */
const donorZones=[
 {id:'frontArch',title:'Front guards / arch',section:'Guards',slot:'guard',camera:0},
 {id:'rearArch',title:'Rear quarters / arch',section:'Guards',slot:'rearGuard',camera:3},
 {id:'front',title:'Front bumper / intakes',section:'Front',slot:'bumper',camera:0},
 {id:'bonnet',title:'Bonnet / extractors',section:'Bonnet',slot:'bonnet',camera:0},
 {id:'side',title:'Side skirts',section:'Skirts',slot:'skirt',camera:2},
 {id:'rear',title:'Rear bumper / diffuser',section:'Rear',slot:'diffuser',camera:3},
 {id:'spoiler',title:'Boot spoiler / wing',section:'Spoilers',slot:'boot',camera:3},
 {id:'wheel',title:'Wheel package',section:'Wheels',slot:'wheel',camera:8},
 {id:'lights',title:'Lighting treatment',section:'Front',slot:null,camera:0}
];
const arch=(rear,width,profile,band,depth,vent=0)=>{
 const prefix=rear?'rear':'front';
 return {[rear?'rw':'fw']:width,[prefix+'Arch']:profile,[prefix+'ArchBand']:band,[prefix+'ArchDepth']:depth,...(rear?{}:{vent,part3:1,part4:1})}
};
const front=(nose,grille,splitter,reach,canards,frontIntakeWidth=100,frontIntakeHeight=100)=>({nose,grille,splitter,reach,canards,frontIntakeWidth,frontIntakeHeight,part0:1});
const bonnet=(bonnet,vents)=>({bonnet,vents,part1:1});
const skirts=(skirt,skirtReach,skirtDrop,skirtFinish)=>({skirt,skirtReach,skirtDrop,skirtFinish});
const rear=(rearKit,diffuser,finDepth,exhaust,tipSize,tipPos)=>({rearKit,diffuser,finDepth,exhaust,tipSize,tipPos,part9:1});
const wing=(boot,lipRise,wingSpan=1530,wingHeight=215,wingAngle=8)=>({boot,lipRise,wingSpan,wingHeight,wingAngle,part8:1});
const wheels=(wheel,frontD,rearD,frontTyre,rearTyre,frontOffset=0,rearOffset=0)=>({wheel,frontWheel:0,rearWheel:0,frontD,rearD,frontTyre,rearTyre,frontOffset,rearOffset,part10:1,part11:1});
const lights=(drl,tailLens)=>({drl,tailLens,tailLED:1,part2:1});
const donorKits=[
 {id:'f32',name:'F32 OEM+',label:'Original proportions',reference:'https://sketchfab.com/3d-models/bmw-4-series-f32-2013-2020-8db7d0707a6b4ffc85f81c5e7feb0633',stance:0,zones:{
  frontArch:arch(false,0,1,40,3,0),rearArch:arch(true,0,1,44,3),front:front(0,1,0,28,0),bonnet:bonnet(0,0),side:skirts(0,20,8,0),rear:rear(0,0,30,1,76,270),spoiler:wing(0,20),wheel:wheels(1,18,18,225,255),lights:lights(2,0)}},
 {id:'f82',name:'F82 M4',label:'Period performance conversion',reference:'https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188',stance:8,zones:{
  frontArch:arch(false,48,1,65,10,1),rearArch:arch(true,73,2,82,12),front:front(1,0,4,65,0),bonnet:bonnet(1,0),side:skirts(1,42,22,2),rear:rear(1,3,55,3,94,307),spoiler:wing(1,29),wheel:wheels(0,19,19,260,286),lights:lights(1,1)}},
 {id:'f90',name:'F90 M5',label:'Broad, rounded executive shoulders',reference:'https://sketchfab.com/3d-models/2018-bmw-m5-f90-5478e978bd634337adc8e3dc413fbfa3',stance:10,zones:{
  frontArch:arch(false,65,2,101,18,1),rearArch:arch(true,100,2,117,28),front:front(4,0,2,62,0,112,102),bonnet:bonnet(3,0),side:skirts(4,57,19,3),rear:rear(3,5,55,3,100,310),spoiler:wing(1,33),wheel:wheels(2,20,20,265,295,2,5),lights:lights(2,1)}},
 {id:'g90',name:'G90 M5',label:'Massive modern shoulder and deep lower aero',reference:'https://sketchfab.com/3d-models/2025-bmw-m5-g90-7c2f50314164408a86c958077a644143',stance:13,zones:{
  frontArch:arch(false,80,3,108,24,2),rearArch:arch(true,123,2,125,34),front:front(5,2,4,84,0,113,113),bonnet:bonnet(3,3),side:skirts(4,72,32,1),rear:rear(4,4,75,4,104,310),spoiler:wing(2,42),wheel:wheels(6,20,21,275,305,2,4),lights:lights(2,2)}},
 {id:'g80',name:'G80 M3',label:'Angular competition details',reference:'https://sketchfab.com/3d-models/bmw-m3-g80-e7d8be35e2f34b7f84e0543fff7fda27',stance:12,zones:{
  frontArch:arch(false,60,2,82,23,2),rearArch:arch(true,92,3,95,24),front:front(5,2,3,91,1,102,114),bonnet:bonnet(2,1),side:skirts(2,59,29,2),rear:rear(4,3,70,3,98,307),spoiler:wing(2,46),wheel:wheels(0,19,20,265,295,4,6),lights:lights(1,1)}},
 {id:'g87',name:'G87 M2',label:'Compact square arches and muscular corners',reference:'https://sketchfab.com/3d-models/bmw-m2-g87-free-125412579b244790b27b2a7839527c6e',stance:10,zones:{
  frontArch:arch(false,68,3,80,31,0),rearArch:arch(true,100,3,90,33),front:front(5,0,2,60,0,105,104),bonnet:bonnet(3,1),side:skirts(2,48,22,1),rear:rear(4,3,60,3,92,300),spoiler:wing(1,39),wheel:wheels(3,19,20,265,285),lights:lights(2,0)}},
 {id:'f92',name:'F92 M8',label:'Long blended grand tourer surfaces',reference:'https://sketchfab.com/3d-models/bmw-m8-f92-coupe-competition-25d5b4f6d13e4217afa09bbf89f8d993',stance:7,zones:{
  frontArch:arch(false,50,2,115,13,1),rearArch:arch(true,80,2,123,18),front:front(4,1,1,49,0,104,90),bonnet:bonnet(3,0),side:skirts(4,38,15,3),rear:rear(3,5,45,4,96,299),spoiler:wing(1,23),wheel:wheels(4,20,20,255,285),lights:lights(2,0)}},
 {id:'gt3',name:'G82 M4 GT3 Evo',label:'Track-width aero and stepped shoulders',reference:'https://sketchfab.com/3d-models/2025-bmw-m4-gt3-evo-g82-bb7bb241118344e393164cd00fa7681a',stance:17,zones:{
  frontArch:arch(false,115,4,85,36,3),rearArch:arch(true,149,4,102,44),front:front(6,3,3,125,2,115,117),bonnet:bonnet(4,4),side:skirts(5,96,47,2),rear:rear(5,4,95,4,104,315),spoiler:wing(3,60,1730,255,12),wheel:wheels(5,18,18,285,315,4,6),lights:lights(1,1)}},
 {id:'dtm',name:'E30 DTM',label:'Retro boxed arches and touring-car aero',reference:'https://sketchfab.com/3d-models/free-bmw-m3-e30-ac3c7013434e403e8faff87948caf422',stance:12,zones:{
  frontArch:arch(false,74,5,59,32,4),rearArch:arch(true,101,5,70,38),front:front(2,0,3,96,1),bonnet:bonnet(2,2),side:skirts(3,74,31,2),rear:rear(2,2,65,3,88,288),spoiler:wing(3,42,1490,180,6),wheel:wheels(4,18,18,255,285,5,8),lights:lights(2,0)}}
];
const optionId=(kit,zone)=>String(1000+donorKits.indexOf(kit)*20+donorZones.indexOf(zone));
const matchesPatch=(build,patch)=>Object.entries(patch).every(([k,v])=>build[k]===v);
const donorOptions=donorKits.flatMap(kit=>donorZones.filter(z=>z.slot).map(zone=>({id:optionId(kit,zone),kit,zone,patch:kit.zones[zone.id]})));
const donorCatalogue=donorOptions.map(({id,kit,zone,patch})=>({
 id,label:kit.name+' inspired – '+zone.title,vendor:'Custom fabrication RFQ',url:'',
 category:'Concept fabrication',unit:null,slot:zone.slot,liveOrder:false,
 note:'F32-native concept. '+(zone.id==='frontArch'?'Front widening '+patch.fw+' mm per side. ':zone.id==='rearArch'?'Rear widening '+patch.rw+' mm per side. ':'')+'No donor interchangeability or stocked product confirmed. Workshop to confirm measurements, materials, mounting and quote.'
}));
const matchingKit=(b,zone)=>donorKits.find(k=>matchesPatch(b,k.zones[zone]));
function applyDonor(kit,zone=null){
 checkpoint();
 if(zone)Object.assign(c,clone(kit.zones[zone.id]));
 else{
   for(const z of donorZones)Object.assign(c,clone(kit.zones[z.id]));
   c.stance=kit.stance;
 }
 changed();buildUI();
 if(M&&!ortho)frame(zone?zone.camera:0);
 notifyUser(zone?kit.name+' '+zone.title+' applied':kit.name+' concept applied — paint & prices retained');
}
let selectedDonor=null;
function buildUI(){
 const d=el('edit'),scroll=d.scrollTop,kit=donorKits.find(k=>k.id===selectedDonor)||donorKits.find(k=>donorZones.every(z=>matchesPatch(c,k.zones[z.id])))||donorKits[2];
 let matched=donorZones.filter(z=>matchingKit(c,z.id)).length;
 const options=(current,custom=false)=> (custom?'<option value="">Manual / mixed</option>':'')+donorKits.map(k=>'<option value="'+k.id+'" '+(k.id===current?'selected':'')+'>'+k.name+'</option>').join('');
 d.innerHTML='<div class="donor-panel"><div class="donor-header"><div><span class="cap">F32 donor lab</span><h3>Mix & match</h3></div><span class="donor-badge">'+matched+'/'+donorZones.length+' recipe matches</span></div>'+
  '<p class="donor-note">Shape your F32 with original, donor-inspired components. Keep your paint, decals and cost estimate when changing a design.</p>'+
  '<div class="donor-kit"><label for="donor-kit">Full styling concept</label><select id="donor-kit">'+options(kit.id)+'</select><p id="donor-desc">'+kit.label+'</p><div class="donor-actions"><button id="apply-donor" class="primary">Apply full concept</button><a id="donor-reference" href="'+kit.reference+'" target="_blank" rel="noopener noreferrer">3D reference ↗</a></div></div>'+
  '<div class="donor-comp"><div><span>Front base span</span><b>'+Math.round(1825+2*c.fw)+' mm</b></div><div><span>Rear base span</span><b>'+Math.round(1825+2*c.rw)+' mm</b></div></div>'+
  '<div class="donor-title"><span class="cap">Independent components</span><span>Choose per area</span></div>'+
  donorZones.map((z,i)=>{
   const m=matchingKit(c,z.id),detail=z.id==='frontArch'?c.fw+' mm / side':z.id==='rearArch'?c.rw+' mm / side':z.id==='wheel'?c.frontD+'″ / '+c.rearD+'″':m?m.label:'Fine-tune below';
   return '<div class="donor-zone" data-zone="'+z.id+'"><label for="donor-zone-'+z.id+'">'+z.title+'</label><select id="donor-zone-'+z.id+'" data-donor-zone="'+z.id+'">'+options(m?.id,true)+'</select><div class="donor-zone-tools"><span>'+detail+'</span><button data-tune="'+z.id+'">Tune ↗</button>'+(z.slot&&m?'<button data-quote="'+z.id+'">Quote part</button>':'')+'</div></div>'
  }).join('')+
  '<p class="donor-note donor-bottom">F32 concept geometry, not donor-panel fitment. Explore supplier parts in Costs. Custom shapes require a fabrication quote. <a href="/references.html" target="_blank" rel="noopener noreferrer">Browse donor references ↗</a></p></div>';
 const select=el('donor-kit');
 select.onchange=()=>{selectedDonor=select.value;buildUI();el('donor-kit').focus({preventScroll:true})};
 el('apply-donor').onclick=()=>applyDonor(kit);
 for(const select of d.querySelectorAll('[data-donor-zone]'))select.onchange=()=>{
  const zone=donorZones.find(z=>z.id===select.dataset.donorZone),preset=donorKits.find(x=>x.id===select.value);
  if(!preset){buildUI();return}
  applyDonor(preset,zone);el('donor-zone-'+zone.id)?.focus({preventScroll:true})
 };
 for(const button of d.querySelectorAll('[data-tune]'))button.onclick=()=>{
  const z=donorZones.find(x=>x.id===button.dataset.tune);section=z.section;openTab('Parts');if(M&&!ortho)frame(z.camera)
 };
 for(const button of d.querySelectorAll('[data-quote]'))button.onclick=()=>{
  const z=donorZones.find(x=>x.id===button.dataset.quote),m=matchingKit(c,z.id);if(m)Rebuild.openConcept(optionId(m,z))
 };
 d.scrollTop=scroll
}
