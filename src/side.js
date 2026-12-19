const sideDefaults={
  vent:0,ventSize:100,flare:0,flareBand:48,flareDepth:15,frontArch:0,rearArch:0,frontArchBand:76,rearArchBand:88,frontArchDepth:16,rearArchDepth:20,skirt:1,skirtReach:42,skirtDrop:22,
  skirtFinish:0,sillGraphic:2,roof:0,mirrors:1,aerial:0
};
const sideSchema={
  Guards:[
    ['vent','Air breather','F32|M4|Blade|Louvres|Delete'],
    ['ventSize','Breather size',80,110,1,'%',c=>c.vent!==4],
    ['flare','Arch trim','Smooth|Moulded|Riveted|Carbon'],
    ['flareBand','Arch band',30,67,1,'mm',c=>!!c.flare],
    ['flareDepth','Extra projection',6,35,1,'mm',c=>!!c.flare],
    ['frontArch','Front arch profile','Follow shared trim|Flush roll|Sculpted shoulder|Boxed race|GT stepped lip|Bolted overfender|Carbon lip'],
    ['frontArchBand','Front shoulder blend',30,115,1,'mm',c=>!!c.frontArch],
    ['frontArchDepth','Front extra depth',3,45,1,'mm',c=>!!c.frontArch],
    ['rearArch','Rear arch profile','Follow shared trim|Flush roll|Sculpted shoulder|Boxed race|GT stepped lip|Bolted overfender|Carbon lip'],
    ['rearArchBand','Rear shoulder blend',30,125,1,'mm',c=>!!c.rearArch],
    ['rearArchDepth','Rear extra depth',3,55,1,'mm',c=>!!c.rearArch]
  ],
  Skirts:[
    ['skirt','Extension','Stock|Performance|Blade|Track|Executive swept|GT stepped'],
    ['skirtFinish','Finish','Satin black|Gloss black|Carbon|Body',c=>!!c.skirt],
    ['skirtReach','Projection',15,100,1,'mm',c=>!!c.skirt],
    ['skirtDrop','Drop',8,55,1,'mm',c=>!!c.skirt],
    ['sillGraphic','Sill graphic','Off|Black|M Performance|Motorsport']
  ],
  Roof:[
    ['roof','Roof panel','Standard|Sunroof|Panoramic'],
    ['mirrors','Mirror caps','Painted|Gloss black|Carbon|M style|M carbon'],
    ['aerial','Shark fin','Body|Black|Carbon|Delete']
  ]
};
function makeSide(E,car,byId){
  const {cos,sin,PI,min,max,abs,sqrt}=Math;
  const lerp=(a,b,t)=>a+(b-a)*t, unit=t=>max(0,min(t,1)),smooth=t=>unit(t)**2*(3-2*unit(t));
  const panel=(side,part)=>car.parts[(side===1?'Left ':'Right ')+part];
  const body=car.parts.Body;
  for(const m of body.children)if(m.isMesh&&m.geometry.type==='ExtrudeGeometry'&&!m.name)m.visible=false;
  const finish=(color,roughness=.3,metalness=.3,extra={})=>new E.Standard({color,roughness,metalness,side:E.DoubleSide,...extra});
  const black=finish(0x101116,.18,.42),satin=finish(0x131418,.45,.26),seal=finish(0x07080b,.75,.02,{envMapIntensity:.13}),
    bright=finish(0xc3c8cd,.24,.92),glass=finish(0x101923,.075,.36,{envMapIntensity:1.2});
  const carbonMap=E.texture(256,256,g=>{
    g.fillStyle='#0e1013';g.fillRect(0,0,256,256);
    for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      g.save();g.translate(i*16+8,j*16+8);
      const crossing=((i+j)%4)<2;
      if(crossing)g.rotate(PI/2);
      for(let k=0;k<16;k++){
        const value=Math.round((crossing?41:26)+6*sin(k*.205)+3*sin(k*2.35));
        g.fillStyle='rgb('+value+','+(value+1)+','+(value+4)+')';g.fillRect(-8,k-8,16,1);
      }
      g.restore();
    }
  });
  if(carbonMap){carbonMap.wrapS=carbonMap.wrapT=E.Repeat;carbonMap.rotation=.48;}
  const carbon=finish(0xffffff,.21,.48,{map:carbonMap});
  const bodyPaint=car.paint.clone();bodyPaint.vertexColors=false;
  const capCarbon=carbon.clone();
  if(carbonMap){capCarbon.map=carbonMap.clone();capCarbon.map.repeat.setScalar(1/72);capCarbon.map.needsUpdate=true;}
  const mLogo=(g,x,y,h)=>{
    g.save();g.translate(x,y);g.scale(h,h);g.transform(1,0,-.48,1,.48,0);
    for(const [i,col] of ['#57b5ee','#2544a9','#ec2440'].entries()){g.fillStyle=col;g.fillRect(i*.34,0,.325,1);}
    g.fillStyle='#fbfbfb';g.beginPath();g.moveTo(1.04,1);g.lineTo(1.04,0);g.lineTo(1.47,0);g.lineTo(1.6,.57);g.lineTo(1.89,0);g.lineTo(2.29,0);g.lineTo(2.29,1);g.lineTo(1.99,1);g.lineTo(1.99,.43);g.lineTo(1.71,1);g.lineTo(1.42,1);g.lineTo(1.32,.43);g.lineTo(1.32,1);g.fill();g.restore();
  };
  const badge=finish(0xffffff,.28,.32,{map:E.texture(360,128,g=>{g.fillStyle='#111318';g.fillRect(0,0,360,128);mLogo(g,26,9,110);})});
  function draw(parent,name,material,positions,faces,uv,normals){
    const geo=new E.Geometry();
    for(const [key,arr,size] of [['position',positions,3],['uv',uv,2],['normal',normals,3]])if(arr&&arr.length)geo.setAttribute(key,new E.Attribute(new Float32Array(arr),size));
    geo.setIndex(faces);if(!normals)geo.computeVertexNormals();
    const mesh=new E.Mesh(geo,material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  }
  function grid(parent,name,material,n,m,fn,reverse=false){
    const xyz=[],uv=[],tri=[];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      let [x,y,z,u,v]=fn(i/n,j/m,i,j);
      xyz.push(x,y,z);uv.push(u??(x+.5*z)/72,v??(y+.5*z)/72);
      if(i&&j){let c=i*(m+1)+j,a=c-m-2,b=c-1,d=a+1;tri.push(a,b,c,a,c,d);}
    }
    if(reverse)tri.reverse();
    return draw(parent,name,material,xyz,tri,uv);
  }
  const records={};
  function rebuild(name,key,build){
    const prev=records[name];
    if(prev&&prev.key===key)return;
    if(prev)for(const node of prev.nodes){node.removeFromParent();node.traverse(m=>m.geometry?.dispose());}
    const nodes=[],slot=parent=>{const node=new E.Group();node.name=name;parent.add(node);nodes.push(node);return node;};
    build(slot);records[name]={key,nodes};
  }
  // Reconstruct the skin under the donor air breather. The perimeter indexes
  // follow the untouched stamped edges. Samples interpolate the original
  // curvature and the guard widening weights, in mm and signed 127ths.
  const sample=[[1294.0,529.0,913.84,65.3,0.16,-0.07],[1340.0,529.0,907.51,52.34,0.11,-0.1],[1156.0,569.0,941.67,101.45,0.21,0.05],[1202.0,569.0,931.99,90.18,0.21,0.03],[1248.0,569.0,923.22,78.11,0.17,-0.0],[1294.0,569.0,916.32,65.41,0.13,-0.05],[1340.0,569.0,911.4,52.49,0.09,-0.08],[1156.0,609.0,938.88,100.88,0.2,0.09],[1202.0,609.0,929.98,89.84,0.18,0.07],[1248.0,609.0,922.46,77.91,0.14,0.05],[1294.0,609.0,917.07,65.35,0.09,0.01],[1340.0,609.0,913.59,52.5,0.06,-0.02],[1110.0,649.0,943.53,110.54,0.19,0.13],[1156.0,649.0,934.57,100.5,0.19,0.13],[1202.0,649.0,926.25,89.57,0.17,0.11],[1248.0,649.0,919.56,77.71,0.12,0.1],[1294.0,649.0,915.16,65.22,0.07,0.08],[1340.0,649.0,912.61,52.45,0.05,0.07],[1110.0,689.0,937.78,110.74,0.2,0.16],[1156.0,689.0,928.95,100.61,0.18,0.15],[1202.0,689.0,921.02,89.53,0.16,0.14],[1248.0,689.0,914.61,77.57,0.11,0.14],[1294.0,689.0,910.53,65.06,0.07,0.14],[1340.0,689.0,908.05,52.3,0.05,0.15],[1202.0,729.0,915.19,89.56,0.15,0.14],[1248.0,729.0,908.51,77.45,0.12,0.15],[1294.0,729.0,904.32,64.9,0.07,0.16],[1340.0,729.0,901.21,52.15,0.07,0.18]],
    net=[21,22,20,30,1,31,22,46,20,51,46,47,0,30,26,30,0,1,6,33,5,8,9,44,51,52,15,16,51,15,30,29,26,29,25,26,25,29,34,24,39,23,25,39,24,39,25,34,40,39,34,7,8,44,33,4,5,28,4,33,4,28,3,1,27,31,27,1,2,3,27,2,28,27,3,38,7,44,6,38,33,7,38,6,52,14,15,14,53,13,53,14,52,9,50,44,50,9,10,39,45,23,45,22,23,45,46,22,27,32,31,11,54,10,54,50,10,13,54,12,54,11,12,53,54,13,16,17,51,17,46,51,46,17,20,18,19,20,17,18,20,41,48,47,48,41,42,48,52,47,52,51,47,49,48,42,43,49,42,35,29,30,29,35,34,35,40,34,40,35,41,40,41,47,46,40,47,37,38,43,43,38,44,53,52,48,49,53,48,50,49,43,50,43,44,41,36,42,35,36,41,36,35,30,36,30,31,36,43,42,36,37,43,45,40,46,40,45,39,32,38,37,38,32,33,32,28,33,32,27,28,32,36,31,36,32,37,54,53,49,50,54,49];
  function filterFaces(g,cut){
    const a=g.index.array,indices=[];
    for(let k=0;k<a.length;k+=3)if(!cut(a[k])&&!cut(a[k+1])&&!cut(a[k+2]))indices.push(a[k],a[k+1],a[k+2]);
    return indices;
  }
  const skins=[];
  for(const id of [157,158,149,150,164,167])if(byId(id))byId(id).visible=false;
  const trim=byId(172).geometry;
  trim.setIndex(filterFaces(trim,k=>trim.attributes.position.getX(k)<1400));
  for(const side of [1,-1]){
    const g=byId(side===1?168:165).geometry,{position:p,normal,color,uv}=g.attributes;
    const ring=side===1?[350,351,349,376,394,454,477,486,515,512,498,430,421,419,415,428,427,433,153,150,151,134,396,365,567,568,569]:
      [351,352,350,377,396,466,488,496,525,521,508,434,425,423,419,431,432,437,146,145,148,129,397,365,584,585,586];
    const cut=k=>{const x=p.getX(k),y=p.getY(k);return y>529&&y<744&&x>max(1112,1188-(y-526)*.5)&&x<1374;};
    const ids=Array.from({length:p.count},(_,i)=>i).filter(cut).slice(0,sample.length),index=filterFaces(g,cut),full=ring.concat(ids);
    g.setIndex(index.concat((side===1?net:[...net].reverse()).map(i=>full[i])));
    sample.forEach(([x,y,z,w,nx,ny],i)=>{
      let k=ids[i],a=1/sqrt(1+nx*nx+ny*ny);
      p.setXYZ(k,x,y,side*z);normal.setXYZ(k,a*nx,a*ny,a*side);color.setXYZ(k,1,1,1);
      if(uv){
        const [a,b,d]=[ring[0],ring[6],ring[23]];
        const dx=p.getX(b)-p.getX(a),dy=p.getY(b)-p.getY(a),ex=p.getX(d)-p.getX(a),ey=p.getY(d)-p.getY(a);
        const u=((x-p.getX(a))*ey-(y-p.getY(a))*ex)/(dx*ey-dy*ex),v=((y-p.getY(a))*dx-(x-p.getX(a))*dy)/(dx*ey-dy*ex);
        uv.setXY(k,...['getX','getY'].map(fn=>uv[fn](a)*(1-u-v)+uv[fn](b)*u+uv[fn](d)*v));
      }
    });
    // Continue the door's shoulder line as a fading crease over the guard.
    for(const id of new Set(g.index.array)){
      const x=p.getX(id),y=p.getY(id);
      if(x<1060||x>1395||y<700||y>801||abs(normal.getZ(id))<.82)continue;
      const rise=y-(752+.092*(x-1165)),blend=smooth((x-1090)/204);
      const shoulder=.18-.255*smooth((rise+34)/24)+.47*smooth((rise+10)/10)+.11*smooth(rise/31);
      const nx=.153-.092*unit((x-1070)/333);
      const ny=lerp(.176+.0034*(y-700),shoulder,blend),k=1/sqrt(1+nx*nx+ny*ny);
      normal.setXYZ(id,nx*k,ny*k,side*k);color.setXYZ(id,1,1,1);
    }
    skins.push(fw=>sample.forEach(([x,y,z,w],i)=>p.setZ(ids[i],side*(z+w*(fw-47.5)/127))));
  }
  // Spatial buckets accelerate panel projections while fitting the user's width.
  function surface(ids,side=1,top=false){
    const bins=new Map(),hash=(x,y)=>x*1024+y;
    for(const id of ids){
      const {attributes:{position:p},index:{array:f}}=byId(id).geometry;
      for(let k=0;k<f.length;k+=3){
        const a=f[k],b=f[k+1],c=f[k+2],x=p.getX(a),y=top?p.getZ(a):p.getY(a),z=top?p.getY(a):side*p.getZ(a);
        if(z<590)continue;
        const dx=p.getX(b)-x,ex=p.getX(c)-x,dy=(top?p.getZ(b):p.getY(b))-y,ey=(top?p.getZ(c):p.getY(c))-y;
        const det=dx*ey-dy*ex;if(abs(det)<.0001)continue;
        const dz=(top?p.getY(b):side*p.getZ(b))-z,ez=(top?p.getY(c):side*p.getZ(c))-z;
        const rec=[x,y,z,ey/det,-ex/det,-dy/det,dx/det,dz,ez];
        for(let i=Math.floor((x+min(0,dx,ex))/60);i<=Math.floor((x+max(0,dx,ex))/60);i++)
        for(let j=Math.floor((y+min(0,dy,ey))/60);j<=Math.floor((y+max(0,dy,ey))/60);j++){
          let h=hash(i,j);if(!bins.has(h))bins.set(h,[]);bins.get(h).push(rec);
        }
      }
    }
    return (x,y)=>{
      let z=0;
      for(const r of bins.get(hash(Math.floor(x/60),Math.floor(y/60)))||[]){
        const a=x-r[0],b=y-r[1],u=a*r[3]+b*r[4],v=a*r[5]+b*r[6];
        if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)z=max(z,r[2]+u*r[7]+v*r[8]);
      }
      return z;
    };
  }
  function vents(c,slot){
    if(c.vent===4)return;
    for(const s of [1,-1]){
      const parent=slot(panel(s,'guard')),at=surface([s===1?168:165],s);
      function strip(points,material,name='Air breather',depth=9){
        const section=[[-1,-1],[-1,.25],[-.88,.8],[-.7,1],[.6,1],[.86,.75],[1,.35],[1,-1]];
        grid(parent,name,material,(points.length-1)*4,section.length-1,(t,v,i,j)=>{
          const k=min(points.length-2,i>>2),r=i*.25-k;
          const blend=n=>lerp(points[k][n],points[k+1][n],r);
          const x0=blend(0),y0=blend(1),[u,f]=section[j],scale=c.ventSize/100;
          const x=1250+(x0-1250+blend(2)*u)*scale,y=603+(y0-603+blend(3)*u)*scale;
          return [x,y,s*(at(x,y)+depth*(f<0?-.2:f)+1)];
        },s<0);
      }
      if(c.vent===0){
        strip([[1254,438,.7,.1],[1252,440,7,1],[1246,446,11,1],[1237,486,14,2],[1228,543,16,3],[1221,594,19,1],[1220,622,21,0],[1223,638,19,-5],[1231,650,14,-11],[1243,657,8,-15],[1259,661,4,-18],[1280,663,1,-18],[1334,665,0,-17],[1349,668,-4,-15],[1357,674,-3,-9],[1362,682,.5,.4]],black);
      }else if(c.vent===1){
        strip([[1123,727,1,1],[1125,720,10,6],[1138,684,15,6],[1165,637,15,7],[1196,593,14,8],[1224,564,10,6],[1254,552,.5,1]],seal);
        strip([[1145,651,1,.5],[1157,651,-8,14],[1220,654,-7,14],[1347,659,8,12],[1362,668,1,1]],black,'Gill',10);
        strip([[1160,655,0,.1],[1171,655,-1,3],[1345,662,2,3],[1357,667,0,.1]],bright,'Gill edge',12);
      }else if(c.vent===2){
        strip([[1172,706,1,1],[1177,698,6,9],[1212,639,36,37],[1253,551,40,34],[1303,474,21,10],[1326,446,1,1]],seal);
        strip([[1167,713,1,1],[1174,706,-6,8],[1211,635,-10,14],[1265,536,-9,12],[1322,447,1,1]],carbon,'Carbon blade',15);
      }else{
        for(let j=0;j<4;j++){
          const x=1133+30*j,y=695-51*j;
          for(const edge of [false,true])strip([[x,y-7,0,.1],[x+12,y-7,4,edge?3:15],[1332,y-1,7,edge?3:14],[1355,y+9,0,.1]],edge?carbon:seal,'Louvre',edge?15:5);
        }
      }
      grid(parent,'M badge',badge,9,3,(u,v)=>{
        let x=1307+s*(u-.5)*49,y=732+(v-.5)*18+.04*(x-1307);
        return [x,y,s*(at(x,y)+2),u,v];
      });
    }
  }
  const graphics=[null,...[1,2,3].map(mode=>finish(0xffffff,.48,.15,{alphaTest:.43,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    map:E.texture(4096,384,(g,w,h)=>{
      g.scale(w/2100,h/215);g.translate(-1160,320);g.scale(1,-1);
      g.beginPath();g.moveTo(1182,110);g.lineTo(1182,241);g.bezierCurveTo(2100,251,2520,266,2854,281);
      g.bezierCurveTo(3042,288,3110,249,3168,115);g.closePath();g.fillStyle='#131416';g.fill();
      if(mode===3){
        g.save();g.clip();
        for(const [i,color] of ['#5cb4eb','#2041a5','#dd283c'].entries()){
          g.fillStyle=color;g.beginPath();const x=1350+i*100;
          g.moveTo(x,100);g.lineTo(x+140,320);g.lineTo(x+235,320);g.lineTo(x+95,100);g.fill();
        }
        g.restore();
      }
    })}))];
  const emblem=finish(0xffffff,.35,.12,{map:E.texture(1024,128,g=>{
    mLogo(g,13,18,90);g.fillStyle='#ffffff';g.font='bold 102px Arial, sans-serif';g.fillText('Performance',280,101,725);
  }),alphaTest:.32,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-2});
  function sills(c,slot){
    const g=byId(59).geometry, {position:p,normal}=g.attributes;
    for(const s of [1,-1]){
      const parent=slot(body),at=surface([59],s);
      if(c.sillGraphic){
        const idx=filterFaces(g,i=>s*p.getZ(i)<600),xyz=[],uv=[],logo=[];
        for(let i=0;i<p.count;i++){
          let x=p.getX(i),y=p.getY(i);xyz.push(x,y,p.getZ(i)+s*.52);
          uv.push((x-1160)/2100,(y-105)/215);
          logo.push(.5+s*(x-2820)/232,.5+(y-215-.04*(x-2820))/29);
        }
        draw(parent,'Sill vinyl',graphics[c.sillGraphic],xyz,idx,uv,Float32Array.from(normal.array,n=>n/32767));
        if(c.sillGraphic>=2){
          const m=draw(parent,'M Performance',emblem,xyz,idx,logo,Float32Array.from(normal.array,n=>n/32767));m.position.z=s*.52;
        }
      }
      if(!c.skirt)continue;
      const profile=[[-1,0],[-1,.75],[-.95,1],[.58,1],[.92,.86],[1,.72],[1,.37],[.92,.21],[.63,.18],[-.16,.33],[-.33,.02],[-1,0]];
      const mat=[satin,black,carbon,bodyPaint][c.skirtFinish];
      const point=(t,j)=>{
        const x=1186+2038*t,base=at(x,139)||at(x,143)||872;
        const outer=c.skirtReach*(.91+.16*Math.pow(abs(t-.5)*2,2))*(.52+.48*smooth(min(t,1-t)*35));
        const [q,v]=profile[j],z=base+q*(q<0?80:outer);
        let y=116+11*t+7*smooth((t-.82)/.18)-c.skirtDrop*v;
        if(c.skirt===2)y+=max(0,q)*13*smooth((t-.55)/.44);
        if(c.skirt===3)y+=max(0,q)*25*smooth((t-.67)/.29);
        if(c.skirt===4)y+=max(0,q)*(14*sin(PI*t)-11*smooth((t-.75)/.25));
        if(c.skirt===5)y+=max(0,q)*(20*smooth((t-.50)/.40)+8*sin(PI*t));
        return [x,y,s*z];
      };
      grid(parent,'Rocker extension',mat,105,profile.length-1,(t,v,i,j)=>point(t,j),s<0);
      for(const t of [0,1])grid(parent,'End cap',mat,1,profile.length-1,(u,v,i,j)=>i?point(t,j):point(t,0),t===1);
      if(c.skirt===3||c.skirt===5)grid(parent,'Rear flick',mat,32,6,(t,v,i,j)=>{
        const [x,y,z]=point(.83+t*.15,6),h=1+(c.skirt===5?75:106)*smooth(t)*smooth((1-t)*12);
        const [a,b]=[[0,-6],[0,0],[.88,5],[1,1],[1,-4],[.84,-6],[0,-6]][j];
        return [x-13*a,y+h*a,z+s*(a*h*.17+b)];
      });
    }
  }
  const frontRadius=[440,424,411,402,395,390,386,383,381,379,379,379,378,377,377,377,376,376,376,374,374,373,372,372,371,371,371,370,369,370,368,368,367,366,365,365,364,363,364,364,366,368,371,376,383,392,405];
  const rearRadius=[404,395,388,382,378,374,372,370,369,369,368,368,367,367,366,365,365,363,362,362,360,360,359,359,360,359,360,360,360,360,360,359,360,360,359,360,361,362,364,367,368,374,382,393,407];
  const flarePaint=Array.from({length:4},()=>bodyPaint.clone());
  function arches(c,slot){
    for(const s of [1,-1])for(const rear of [false,true]){
      const style=rear?c.rearArch:c.frontArch;
      if(!style&&!c.flare)continue;
      const band=style?(rear?c.rearArchBand:c.frontArchBand):c.flareBand;
      const projection=style?(rear?c.rearArchDepth:c.frontArchDepth):c.flareDepth;
      const parent=slot(rear?body:panel(s,'guard')),radius=rear?rearRadius:frontRadius;
      const at=surface(rear?[193,221,59]:[s>0?168:165,217,59],s);
      const mat=(style===6||(!style&&c.flare===3))?carbon:flarePaint[(s>0?0:2)+Number(rear)];
      const path=[];
      for(let j=0;j<=(radius.length-1)*3;j++){
        const t=j/3,i=min(radius.length-2,Math.floor(t)),u=t-i,r=lerp(radius[i],radius[i+1],u);
        const angle=(5*t-(rear?15:25))*PI/180,dx=cos(angle),dy=sin(angle),x=(rear?3597:787)+r*dx,y=337+r*dy;
        const z=at(x+dx*6,y+dy*6)||at(x+dx*12,y+dy*12)||path.at(-1)?.z||900;
        const w=band*(.32+.68*smooth(min(j,(radius.length-1)*3-j)/10));
        const outer=at(x+dx*w,y+dy*w)||at(x+dx*(w-6),y+dy*(w-6))||z-12;
        path.push({x,y,dx,dy,z,w,outer});
      }
      const shapes=[
        [[0,-9],[0,0],[.018,.79],[.067,.98],[.14,1],[.31,.94],[.53,.79],[.70,.68],[.82,.54],[.95,.37],[1,.17],[1.018,-5]],
        [[0,-6],[0,0],[.035,.55],[.1,.85],[.22,.8],[.45,.48],[.72,.2],[1,0],[1.02,-4]],
        [[0,-8],[0,.09],[.025,.56],[.12,.95],[.24,1.12],[.40,1.09],[.56,.88],[.73,.48],[.88,.17],[1,0],[1.015,-5]],
        [[0,-8],[0,0],[.04,.95],[.13,1.1],[.48,1.1],[.57,.98],[.60,.45],[.85,.12],[1,0],[1.015,-6]],
        [[0,-8],[0,0],[.06,1],[.18,1.05],[.30,.64],[.38,.65],[.50,.9],[.62,.82],[.78,.35],[1,0],[1.015,-5]]
      ];
      const shape=shapes[style]||shapes[0];
      function position(i,q,d){
        const {x,y,dx,dy,z,w,outer}=path[i];
        const taper=.37+.63*smooth(min(i,path.length-1-i)/8);
        const f=w*q,depth=d<0?d:(d*projection+1)*taper;
        return [x+dx*f,y+dy*f,s*(lerp(z,outer,q*q)+depth)];
      }
      grid(parent,['Overfender','Flush rolled shoulder','Sculpted wide shoulder','Boxed arch shoulder','GT stepped arch','Bolted overfender','Carbon arch'][style],mat,path.length-1,shape.length-1,(t,v,i,j)=>position(i,...shape[j]),s>0);
      for(const i of [0,path.length-1])grid(parent,'Arch return',mat,1,shape.length-1,(t,v,k,j)=>position(i,shape[j][0],k?shape[j][1]:-9));
      if(style===5||(!style&&c.flare===2)){
        const points=[],tri=[];
        for(let i=6;i<path.length-5;i+=12){
          const [x,y,z]=position(i,.70,.68),rings=[[6,-4],[6,.65],[4.8,1.5],[4.1,2.4],[2.4,2.4],[2.4,-.25],[0,-.25]];
          for(let j=0;j<rings.length;j++)for(let k=0;k<12;k++){
            const a=k*PI/6,[r,h]=rings[j],l=points.length/3;
            points.push(x+r*cos(a),y+r*sin(a),z+h*s);
            if(j){const n=k===0?l+11:l-1;tri.push(n-12,l-12,l,n-12,l,n);}
          }
        }
        draw(parent,'Arch hardware',bright,points,s<0?tri.reverse():tri);
      }
    }
  }
  const mirrors=[30,34].map(id=>[byId(id),byId(id).material]);
  const fin=byId(81),originalFin=fin.material;
  function canopy(c,slot){
    if(c.roof){
      const parent=slot(body),pano=c.roof===2;
      for(const [mat,inset,h] of [[seal,0,0],[glass,9,1.35]]){
        const x0=(pano?2100:2170)+inset,x1=(pano?3190:2780)-inset,width=(pano?459:403)-inset;
        grid(parent,'Tinted glass insert',mat,80,52,(u,v)=>{
          const z=(v*2-1)*width,k=max(0,abs(z)-width+54),corner=54-sqrt(max(0,54*54-k*k));
          const x=lerp(x0+corner,x1-corner,u)+21*(1-2*u)*(z/width)**2;
          // Fit the smooth glass above the stamped ribs in the painted panel.
          const a=(x-2650)/500,d=(z/500)**2;
          const crown=1364.5+a*(-2.63+a*(-29.63+a*(5.23-6.26*a)))-d*(4+.94*a+2*a*a+25*d);
          const edge=min(u*(x1-x0),(1-u)*(x1-x0),2*width*min(v,1-v));
          return [x,crown+h-(inset===0?12*(1-smooth(edge/10)):0),z];
        },true);
      }
    }
    if(c.mirrors>=3)for(const s of [1,-1]){
      const parent=slot(panel(s,'door'));
      grid(parent,'Mirror wing',c.mirrors===4?carbon:black,28,16,(t,v)=>{
        const r=Math.PI*2*v,w=(1-t)**.83,dy=sin(r)*w*17;
        return [1769-94*t+cos(r)*w*39,1036+46*t+10*sin(t*PI)+dy,s*(882-139*t+dy*.45+cos(r)*w*20)];
      },s<0);
    }
  }
  for(const [m] of [...mirrors,[fin]]){
    const g=m.geometry,p=g.attributes.position,uv=[];
    for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.66)/72,(p.getY(i)+p.getZ(i)*.4)/72);
    if(!g.attributes.uv)g.setAttribute('uv',new E.Attribute(new Float32Array(uv),2));
  }
  return function(c){
    const paint=name=>c.paints[name]?.color||c.paints.All.color;
    bodyPaint.color.set(paint('Sills'));
    ['Left guard','Left quarter','Right guard','Right quarter'].forEach((name,i)=>flarePaint[i].color.set(paint(name)));
    for(const skin of skins)skin(c.fw);
    for(const [m,original] of mirrors)m.material=[m.userData.paintMaterial||original,black,capCarbon,black,capCarbon][c.mirrors];
    fin.visible=c.aerial!==3;fin.material=[fin.userData.paintMaterial||originalFin,black,capCarbon,black][c.aerial];
    rebuild('Breathers',[c.fw,c.vent,c.ventSize].join(),slot=>vents(c,slot));
    rebuild('Overfenders',[c.fw,c.rw,c.flare,c.flareDepth,c.flareBand,c.frontArch,c.rearArch,c.frontArchBand,c.rearArchBand,c.frontArchDepth,c.rearArchDepth].join(),slot=>arches(c,slot));
    rebuild('Side skirts',[c.fw,c.rw,c.skirt,c.skirtReach,c.skirtDrop,c.skirtFinish,c.sillGraphic].join(),slot=>sills(c,slot));
    rebuild('Roof and mirrors',[c.roof,c.mirrors].join(),slot=>canopy(c,slot));
  };
}
