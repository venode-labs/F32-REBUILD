const noseDefaults={nose:1,grille:0,splitter:1,reach:65,canards:0,drl:1,bonnet:0,vents:0,frontIntakeWidth:100,frontIntakeHeight:100};
const noseSchema={
 Front:[
  ['nose','Bumper','Standard|M aero|GT|M-Tech|Executive wide inlet|Angular competition|GT track mouth'],
  ['frontIntakeWidth','Intake span',82,118,1,'%',c=>c.nose>=4],
  ['frontIntakeHeight','Intake height',80,118,1,'%',c=>c.nose>=4],
  ['grille','Kidneys','Black|Chrome|Satin twin|Carbon'],
  ['splitter','Splitter','None|Carbon|Painted|Track|Gloss black'],
  ['reach','Extension',5,150,1,'mm',c=>!!c.splitter],
  ['canards','Canards','None|Single|Double'],
  ['drl','Daytime lights','Off|Yellow|White|Amber|Ice blue']
 ],
 Bonnet:[['bonnet','Profile','Standard|Power dome|Sculpted|Wide shoulder ridge|Track centre ridge'],['vents','Vents','None|Twin|Louvres|Centre|Wide extractors']]
};
function makeNose(E,car,byId){
 const {max,min,abs,sin,cos,PI}=Math;
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const mix=(a,b,t)=>a+(b-a)*t;
 const material=(name,color,metalness,roughness,options={})=>new E.Standard({name,color,metalness,roughness,side:E.DoubleSide,...options});
 const gloss=material('Kidney surround · piano black',0x131519,.47,.13);
 const piano=new E.Physical({name:'Front splitter · piano black',color:0x101114,metalness:.16,roughness:.145,clearcoat:1,clearcoatRoughness:.08,side:E.DoubleSide});
 const chrome=material('Kidney surround · polished',0xeceff6,.96,.155);
 const satin=material('Kidney slats · titanium',0x979fa8,.86,.27);
 const cavity=material('Duct shadow',0x07090c,.1,.64,{envMapIntensity:.18});
 const graphite=material('Graphite',0x252a31,.64,.26);
 const duct=material('M-Tech · satin black duct',0x15171a,.12,.39);
 const projector=material('Fog lens',0x233343,.31,.055,{envMapIntensity:1.8});
 const body=car.paint.clone();body.vertexColors=false;
 const intake=byId(132),lip=byId(58),kidneys=byId(27),hood=byId(224),bumper=car.parts['Front bumper'];
 bumper.add(intake);
 const carbon=lip.material.clone();carbon.vertexColors=false;
 const originalLipMat=lip.material;
 const grilleMat=kidneys.material;
 // The original moulding, slats and donor badge occupy distinct face runs.
 // Keep mouldings and slats independently finishable and omit the donor logo.
 const kg=kidneys.geometry;
 kg.clearGroups();kg.addGroup(0,1138*3,0);kg.addGroup(1226*3,44*3,0);kg.addGroup(1270*3,4424*3,1);
 const drls=new Set();
 car.parts.Headlamps.traverse(m=>{if(m.material?.userData.drl)drls.add(m)});
 const lipX=lip.geometry.attributes.position.array.slice();
 const hoodP=hood.geometry.attributes.position, hoodN=hood.geometry.attributes.normal;
 const baseP=hoodP.array.slice(),baseN=hoodN.array.slice();
 const faces=hood.geometry.index.array;
 const source=[byId(217),intake,byId(216)].map(m=>[m.geometry,m.geometry.attributes.position.array.slice()]);
 const group=(parent,name)=>{const g=new E.Group();g.name=name;parent.add(g);return g};
 const air=group(bumper,'Front air guides'),vent=group(hood.parent,'Bonnet extractors'),race=group(lip.parent,'Splitter · end fences');
 function clear(g){for(const m of g.children)m.geometry.dispose();g.clear()}
 // Swept surface with shared normals and a repeating, millimetre-based weave.
 function skin(g,mat,rows,cols,fn){
  const pos=[],idx=[],uv=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const v=fn(i/rows,j/cols,i,j),k=pos.length/3,b=k-cols-1;
   pos.push(...v);uv.push((v[0]+v[2])/95,(v[0]-v[2]+v[1]*1.41)/95);
   if(i&&j)idx.push(b-1,k-1,b,k-1,k,b)
  }
  const geo=new E.Geometry();geo.setAttribute('position',new E.Attribute(new Float32Array(pos),3));
  if(mat.map)geo.setAttribute('uv',new E.Attribute(new Float32Array(uv),2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new E.Mesh(geo,mat);mesh.name=g.name+' · '+mat.name;mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
  return mesh
 }
 function dome(mode,x,z){
  const a=abs(z),end=smooth((1180-x)/355),start=smooth((x-280)/370);
  if(mode===1)return 52*start*end*smooth((290+.118*(x-380)-a)/248);
  if(mode===2)return start*end*(31*Math.exp(-(((a-210-.19*(x-470))/101)**2))*smooth((620-a)/150));
  if(mode===3)return start*end*(27*Math.exp(-(((a-345-.12*(x-470))/125)**2))+15*Math.exp(-((a/240)**2)))*smooth((650-a)/120);
  if(mode===4)return start*end*(62*Math.exp(-((a/146)**4))+16*Math.exp(-(((a-280)/90)**2)))*smooth((630-a)/130);
  return 0
 }
 function profile(mode){
  // Panel 224 starts with the 778 vertices of the upper skin. Keep the bracing underneath fixed.
  for(let i=0;i<778;i++){
   const n=3*i,x=baseP[n],z=baseP[n+2],y=dome(mode,x,z);
   hoodP.array[n+1]=baseP[n+1]+y;
   if(!mode||!y){hoodN.array[n]=baseN[n];hoodN.array[n+1]=baseN[n+1];hoodN.array[n+2]=baseN[n+2];continue}
   const ny=baseN[n+1],nx=baseN[n]-.5*ny*(dome(mode,x+1,z)-dome(mode,x-1,z)),nz=baseN[n+2]-.5*ny*(dome(mode,x,z+1)-dome(mode,x,z-1)),r=32767/Math.hypot(nx,ny,nz);
   hoodN.array[n]=Math.round(nx*r);hoodN.array[n+1]=Math.round(ny*r);hoodN.array[n+2]=Math.round(nz*r)
  }
  hoodP.needsUpdate=hoodN.needsUpdate=true;hood.geometry.boundingSphere=null;hood.geometry.boundingBox=null
 }
 // Index the upper stamping in plan view. Louvres follow the actual bonnet
 // triangles, including the selected power dome, at each perimeter station.
 const bins=new Map(),key=(x,z)=>Math.floor(x/80)*100+Math.floor(z/80);
 for(let i=0;i<1440*3;i+=3){
  const a=3*faces[i],b=3*faces[i+1],d=3*faces[i+2],x=baseP[a],z=baseP[a+2],u=baseP[b]-x,v=baseP[b+2]-z,w=baseP[d]-x,t=baseP[d+2]-z,area=u*t-v*w;
  if(abs(area)<.01)continue;
  for(let ix=Math.floor(min(x,x+u,x+w)/80);ix<=Math.floor(max(x,x+u,x+w)/80);ix++)
   for(let iz=Math.floor(min(z,z+v,z+t)/80);iz<=Math.floor(max(z,z+v,z+t)/80);iz++){
    const id=ix*100+iz;if(!bins.has(id))bins.set(id,[]);bins.get(id).push({a,b,d,x,z,u,v,w,t,area})
   }
 }
 function height(x,z){
  let high=0;const p=hoodP.array;
  for(const f of bins.get(key(x,z))||[]){
   const dx=x-f.x,dz=z-f.z,r=(dx*f.t-dz*f.w)/f.area,s=(dz*f.u-dx*f.v)/f.area;
   if(r>=-1e-5&&s>=-1e-5&&r+s<=1.00001)high=max(high,(1-r-s)*p[f.a+1]+r*p[f.b+1]+s*p[f.d+1])
  }
  return high
 }
 function extract(mode){
  clear(vent);if(!mode)return;
  for(const side of mode===3?[0]:[-1,1]){
   const l=[0,327,402,215,390][mode],start=[0,526,455,405,462][mode],count=[0,3,7,3,5][mode];
   function point(q,r,h){
    const x=start+l*q+11*r*r*(1-q),c=side*(296+85*q),
     z=c+r*(side?(mode===4?94+28*q:68+21*q):(238+35*q))*(1-.14*Math.pow(abs(2*q-1),10));
    return [x,height(x,z)+h,z]
   }
   skin(vent,cavity,36,28,(q,r)=>point(q,r*2-1,3.8));
   for(const s of [-1,1]){
    skin(vent,carbon,36,5,(q,r,i,j)=>point(q,s*[.96,.97,1,1.053,1.09,1.104][j],[3,7,9,8,4,0][j]));
    skin(vent,carbon,26,4,(q,r,i,j)=>point((1+s)/2+s*[-3,-1,4,8,10][j]/l,2.2*q-1.1,[3,8,8,5,0][j]))
   }
   for(let a=0;a<count;a++){
    const section=[[0,4],[.035,6],[.38,11],[.67,17],[.71,16],[.69,13],[.03,4],[0,4]];
    skin(vent,mode===1?carbon:graphite,24,section.length-1,(q,r,i,j)=>{
     const [k,h]=section[j],v=2*q-1;
     return point((a+.055+k+.11*v*v)/count,v*.988,4+(h-4)*smooth((1-abs(v))*6))
    })
   }
  }
 }
 // Hold all mounting edges in place while the aperture and chin move.
 function shapeBumper(mode){
  for(const [geo,base] of source){
   const p=geo.attributes.position;
   for(let i=0;i<base.length;i+=3){
    const x=base[i],y=base[i+1],z=abs(base[i+2]),fall=smooth((510-y)/142)*smooth((y-145)/82)*smooth((895-z)/160);
    const side=smooth((z-335)/180);
    p.array[i]=x+(mode===2?-24*fall*(1-side*.4):mode===3?fall*(9-20*side):mode===4?-15*fall*(.75+side*.25):mode===5?-22*fall*side:mode===6?-34*fall*(.8+.2*side):0);
    p.array[i+1]=y+fall*(mode===0?side*(280-y)*.39:mode===2?(y-235)*.21:mode===3?side*(268-y)*.16:mode===4?side*(273-y)*.26:mode===5?(y-260)*.19:mode===6?(y-225)*.30:0)
   }
   p.needsUpdate=true;geo.boundingSphere=geo.boundingBox=null
  }
  intake.material=mode===0||mode===3||mode===4?body:originalLipMat
 }
 function airGuides(c){
  clear(air);const dw=c.fw-47.5;
  for(const s of [-1,1]){
   // The brake duct, fog ring and vanes wrap around the outer corner.
   function front(z,y,x){return [x,y,s*(z+dw*smooth((z-500)/394)*.51)]}
   if(c.nose===0){
    for(const y of [238,267,296]){
     skin(air,graphite,22,5,(q,r,i,j)=>{
      const z=435+313*q;
      return front(z,y+4*q+[0,5,7,6,-1,0][j],100+109*q+27*q*q+[24,0,-2,-2,0,24][j])
     })
    }
    for(const [mat,rings] of [[gloss,[[61,30],[60,-2],[56,-7],[47,-10],[39,-5],[29,12]]],[chrome,[[44,-8],[42,-10],[40,-9],[37,-2]]],[projector,[[40,-3],[35,-9],[25,-14],[12,-17],[0,-18]]]]){
     skin(air,mat,40,rings.length-1,(q,r,i,j)=>{
      const [radius,h]=rings[j],dz=radius*cos(q*2*PI);return front(663+dz,267+radius*sin(2*PI*q),158+h+.37*dz)
     })
    }
   }
   if(c.nose===2){
    for(const y of [222,273]){
     skin(air,carbon,25,7,(q,r,i,j)=>{
      const z=423+q*348,offset=[37,1,-2,-2,1,37,40,37][j];
      return front(z,y+17*q*q+[-7,-5,-3,3,5,9,0,-7][j],77+87*q+51*q*q+offset)
     })
    }
   }
   if(c.nose===3){
    // Painted lower cheeks with a swept black insert and a recessed projector.
    const arc=z=>83+.32*(z-425)+.00033*(z-425)**2;
    const blade=[[32,-13],[4,-14],[-1,-11],[-3,0],[-1,10],[5,13],[31,8],[32,-13]];
    skin(air,duct,36,blade.length-1,(q,r,i,j)=>{
     const z=417+341*q,[dx,dy]=blade[j];
     return front(z,227+32*q*q+dy*(.43+1.7*q),arc(z)+dx)
    });
    skin(air,body,30,blade.length-1,(q,r,i,j)=>{
     const z=422+243*q,[dx,dy]=blade[j];
     return front(z,225+16*q*q+dy*(.27+.28*q),arc(z)+dx-7)
    }).name='M-Tech · painted duct blade';
    for(const [mat,rings] of [[duct,[[61,38],[59,4],[55,-7],[49,-10],[43,-8],[37,3]]],[graphite,[[41,-4],[40,-6],[36,-6],[34,-1]]],[projector,[[35,-1],[27,-6],[16,-9],[1,-10]]]]){
     skin(air,mat,48,rings.length-1,(q,r,i,j)=>{
      const [rad,dx]=rings[j],z=675+rad*cos(q*2*PI);
      return front(z,264+rad*sin(q*2*PI),arc(z)+dx-9)
     })
    }
   }
   if(c.nose>=4){
    // Native F32-width intake treatments: separate apertures and blades, not donor bumper meshes.
    const mode=c.nose,arc=z=>81+.32*(z-425)+.00032*(z-425)**2;
    const centre=mode===4?620:mode===5?637:605;
    const wide=(mode===4?161:mode===5?143:174)*c.frontIntakeWidth/100;
    const high=(mode===4?59:mode===5?69:76)*c.frontIntakeHeight/100;
    const cy=mode===6?259:270,expo=mode===4?.58:mode===5?.46:.65;
    const sp=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
    const uv=(q)=>{const a=2*PI*q;const dz=sp(cos(a),expo),dy=sp(sin(a),expo);return [dz,dy]};
    skin(air,cavity,48,10,(q,r)=>{const [dz,dy]=uv(q),z=centre+dz*wide*r,y=cy+dy*high*r;return front(z,y,arc(z)+6)});
    const edge=[[.82,5],[.89,-7],[.96,-10],[1.02,-6],[1.05,5],[1.01,19]];
    skin(air,mode===6?carbon:gloss,64,edge.length-1,(q,r,i,j)=>{
      const [dz,dy]=uv(q),[k,dx]=edge[j],z=centre+dz*wide*k,y=cy+dy*high*k;
      return front(z,y,arc(z)+dx);
    }).name='Custom wide inlet surround';
    for(const level of (mode===4?[-.40,.25]:mode===5?[0]:[-.45,0,.45])){
      skin(air,mode===4?graphite:carbon,36,5,(q,r,i,j)=>{
        const z=centre+(2*q-1)*wide*.79,y=cy+level*high+(mode===5?13*(2*q-1):3*Math.sin(q*PI));
        return front(z,y+[-4,-4,4,5,0,-4][j],arc(z)+[16,-7,-8,0,15,16][j]);
      }).name='Intake cross vane';
    }
    if(mode===5||mode===6)skin(air,carbon,28,6,(q,r,i,j)=>{
      const z=centre+wide*.92+(mode===6?19:12)*q;
      return front(z,cy-high*.84+high*1.68*q+[-4,0,3,5,0,-4,-4][j],arc(z)+[14,1,-10,-8,1,14,14][j]);
    }).name='Outer aero blade';
   }
   for(let level=0;level<c.canards;level++){
    const sec=[[0,0],[.75,.2],[.963,.72],[.998,.955],[1,.92],[.98,.67],[.74,.16],[0,-.04],[0,0]];
    skin(air,carbon,32,8,(q,r,i,j)=>{
     const u=level?.09+.82*q:q,[a,h]=sec[j],scale=(level?.72:1)*Math.pow(max(.00001,sin(PI*q)),.64);
     const x=255+172*u,y=215+32*q+104*q*q+level*95,z=803+176*u-57*u*u+level*4;
     return [x-a*scale*(73-46*q),y+h*scale*29-(j>3?4:0),s*(z+dw*(.4+.42*u)+a*scale*(39+54*q))]
    })
   }
  }
 }
 function extension(c){
  const moulded=c.splitter===4;
  clear(race);lip.visible=!!c.splitter;lip.material=moulded?piano:c.splitter===2?body:originalLipMat;
  const pos=lip.geometry.attributes.position,dist=c.reach-28;
  for(let i=0;i<pos.array.length;i+=3){
   const x=lipX[i],z=abs(lipX[i+2]),taper=smooth((923-z)/294);
   const edge=-28+.00031*z*z+.00000000019*z*z*z*z;
   // Swept outer blades project beyond the central lip. Keep the fixing edge stationary.
   const leading=smooth((edge+180-x)/148);
   const blade=moulded?smooth((z-340)/180)*smooth((910-z)/170)*leading:0;
   pos.array[i]=x-dist*taper*leading-22*blade;
   pos.array[i+1]=lipX[i+1]-6*blade
  }
  pos.needsUpdate=true;lip.geometry.boundingSphere=lip.geometry.boundingBox=null;
  if(c.splitter!==3)return;
  for(const s of [-1,1]){
   skin(race,carbon,30,7,(q,r,i,j)=>{
    const z=724+q*185,x=mix(177,405,q)-32*sin(q*PI)-dist*smooth((923-z)/294);
    const height=14+82*smooth(q)*smooth((1-q)/.25);
    return [x,123+[0,4,height-1,height+3,height,5,0,0][j],s*(z+mix(.18,.78,q)*(c.fw-47.5)+[-7,0,22,21,17,-6,-10,-7][j])]
   })
  }
 }
 let prev={};
 return function(c){
  const width=prev.fw!==c.fw;
  if(c.drl!==prev.drl)for(const m of drls){
   const glow=m.material.transparent;
   m.visible=!!c.drl;
   m.material.color.set([0,glow?0xffb408:0xffe400,0xf3f8ff,0xff8004,0x85dcff][c.drl]);
  }
  if(c.grille!==prev.grille)kidneys.material=[[grilleMat,chrome,gloss,carbon][c.grille],c.grille===2?satin:grilleMat];
  const paint=byId(217).material;
  body.color.copy(paint.color);
  for(const k of ['metalness','roughness','clearcoat','clearcoatRoughness','iridescence','iridescenceIOR'])body[k]=paint[k];
  body.iridescenceThicknessRange=paint.iridescenceThicknessRange;
  if(c.nose!==prev.nose)shapeBumper(c.nose);
  if(c.bonnet!==prev.bonnet)profile(c.bonnet);
  if(c.bonnet!==prev.bonnet||c.vents!==prev.vents)extract(c.vents);
  if(width||c.canards!==prev.canards||c.nose!==prev.nose||c.frontIntakeWidth!==prev.frontIntakeWidth||c.frontIntakeHeight!==prev.frontIntakeHeight)airGuides(c);
  if(width||c.reach!==prev.reach||c.splitter!==prev.splitter)extension(c);
  prev={fw:c.fw,...Object.fromEntries(Object.keys(noseDefaults).map(k=>[k,c[k]]))}
 }
}
