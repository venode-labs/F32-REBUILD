// The shell and all the additional sections below use local millimetres.
const tailDefaults = {
  boot:1, lipRise:32, wingSpan:1530, wingHeight:215, wingAngle:8,
  rearKit:1, diffuser:1, finDepth:70, exhaust:3, tipFinish:0,
  tipSize:94, tipPos:307, tipReach:38, tailLens:1, tailLED:1
};
const tailSchema = {
  Spoilers:[
    ['boot','Spoiler','Off|Carbon lip|Ducktail|GT wing'],
    ['lipRise','Lip height',15,85,1,'mm',c=>c.boot===1||c.boot===2],
    ['wingSpan','Wingspan',1000,1850,10,'mm',c=>c.boot===3],
    ['wingHeight','Wing height',105,355,5,'mm',c=>c.boot===3],
    ['wingAngle','Wing angle',-5,22,1,'°',c=>c.boot===3]
  ],
  Rear:[
    ['rearKit','Bumper','Standard|Sport|Track|Executive sculpted|Competition side vent|GT boxed'],
    ['diffuser','Diffuser','Standard|Carbon|Race|Gloss black quad|Deep seven-strake|Street twin-channel'],
    ['finDepth','Fin depth',20,105,5,'mm',c=>c.diffuser!==0],
    ['exhaust','Exhaust','Off|Twin left|Dual round|Quad round|Quad oval'],
    ['tipFinish','Tip finish','Chrome|Black|Titanium|Carbon',c=>!!c.exhaust],
    ['tipSize','Tip diameter',70,106,2,'mm',c=>!!c.exhaust],
    ['tipPos','From centre',220,320,1,'mm',c=>!!c.exhaust],
    ['tipReach','Tip extension',0,90,1,'mm',c=>!!c.exhaust],
    ['tailLens','Rear lenses','Red|Smoked|Dark'],
    ['tailLED','Light bars','Off|On']
  ]
};
function makeTail(E,car,byId){
  const {abs,min,max,sin,cos,PI}=Math;
  const std=(name,color,m,r,extra={})=>new E.Standard({name,color,metalness:m,roughness:r,side:E.DoubleSide,...extra});
  const weave=E.texture(128,128,(ctx,w,h)=>{
    const a=ctx.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const x=(i%w)/16,y=(i/w|0)/16,warp=(((x|0)-(y|0)+8)%4)<2;
      const u=warp?x:y, v=(warp?32:20)+18*sin((u%1)*PI)+4*sin(u*12*PI);
      a.data.set([v,v+2,v+5,255],4*i);
    }
    ctx.putImageData(a,0,0);
  });
  if(weave) weave.wrapS=weave.wrapT=E.Repeat;
  const carbon=new E.Physical({name:'Rear carbon twill',color:weave?0xffffff:0x24272a,map:weave,roughness:.36,metalness:.36,clearcoat:.8,clearcoatRoughness:.22,side:E.DoubleSide,envMapIntensity:.82});
  const satin=carbon.clone();
  satin.name='Satin carbon lower trim';
  satin.clearcoat=.26;
  satin.roughness=.44;
  satin.envMapIntensity=.41;
  const black=std('Black anodised',0x17191c,.58,.31);
  const piano=new E.Physical({name:'Rear diffuser · piano black',color:0x101114,metalness:.16,roughness:.145,clearcoat:1,clearcoatRoughness:.08,side:E.DoubleSide});
  const shadow=std('Valance lining',0x08090b,.11,.75,{envMapIntensity:.2});
  const chrome=std('Polished steel',0xb5bac0,.96,.24,{envMapIntensity:1.1});
  const hot=std('Heated titanium',0x4367a8,.86,.25,{envMapIntensity:1.4});
  const soot=std('Exhaust bore',0x111112,.23,.63,{envMapIntensity:.12});
  const ends=new E.Basic({color:0x020204,side:E.DoubleSide});
  const duck=byId(119).material;
  const side=(parent,name)=>{
    const root=new E.Group();
    root.name=name;
    car.parts[parent].add(root);
    return root;
  };
  const aero=side('Boot lid','Boot spoiler'),rear=side('Rear bumper','Rear aero'),pipes=side('Body','Exhaust');
  for(const i of [23,24,25,87]) byId(i).visible=false;
  const lens=byId(0).material.clone();
  for(const i of [0,1,2,3]) byId(i).material=lens;
  const bars=[],rims=[];
  car.root.traverse(m=>{
    if(m.material?.userData?.tail)bars.push(m);
    if(m.name==='Dark red light guide surround')rims.push(m);
  });
  const ruby=new E.Basic({name:'LED light guides',color:0xff1a10,side:E.DoubleSide,toneMapped:false});
  bars.forEach(m=>m.material=ruby);
  const memo=new Map();
  function change(root,key,build){
    key=key.join('|');
    if(memo.get(root)===key)return;
    root.traverse(o=>o.geometry?.dispose());
    root.clear();
    build();
    memo.set(root,key);
  }
  function add(root,g,mat,name){
    const m=new E.Mesh(g,mat);
    m.name=name;m.castShadow=m.receiveShadow=true;root.add(m);
    return m;
  }
  // Sweep a profile along the shell. The two texture axes follow the path and section.
  function loft(root,name,mat,points,section,closed=false,cap=false){
    const p=[],ix=[],uv=[];
    let n,dist=0,prev;
    for(let j=0;j<points.length;j++){
      const line=section(points[j]);
      n=line.length;
      if(prev)dist+=Math.hypot(...line[0].map((v,k)=>v-prev[k]));
      prev=line[0];
      let h=0;
      for(let i=0;i<n;i++){
        p.push(...line[i]);
        if(i)h+=Math.hypot(...line[i].map((v,k)=>v-line[i-1][k]));
        uv.push(dist/32,h/32);
        if(j&&(i||closed)){
          const b=j*n+i,a=i?b-1:b+n-1;
          ix.push(a-n,b-n,a,b-n,b,a);
        }
      }
    }
    if(cap)for(const off of [0,p.length/3-n])for(let i=1;i<n-1;i++){
      if(off===0)ix.push(0,i+1,i);
      else ix.push(off,off+i,off+i+1);
    }
    const geo=new E.Geometry();
    geo.setAttribute('position',new E.Attribute(new Float32Array(p),3));
    geo.setAttribute('uv',new E.Attribute(new Float32Array(uv),2));
    geo.setIndex(ix);geo.computeVertexNormals();
    return add(root,geo,mat,name);
  }
  const span=(n,l,r)=>Array.from({length:n+1},(_,j)=>l+j*(r-l)/n);
  function plate(root,name,mat,coords,z,width,r=.9){
    const s=new E.Shape(coords.map(([x,y])=>new E.Vector2(x,y)));
    const g=new E.Extrude(s,{depth:width,bevelThickness:r,bevelSize:r,bevelSegments:2,steps:1});
    g.translate(0,0,z-width*.5);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/32,uv.getY(i)/32);
    return add(root,g,mat,name);
  }
  const sample=(list,z)=>{
    const i=list.findIndex(([u])=>u>=z);
    if(i<=0)return list[i<0?list.length-1:0].slice(1);
    const a=list[i-1],b=list[i],f=(z-a[0])/(b[0]-a[0]);
    return b.slice(1).map((v,k)=>a[k+1]+f*(v-a[k+1]));
  };
  function spoiler(c){
    if(!c.boot)return;
    if(c.boot<3){
      const painted=c.boot===2;
      // Upper trailing edge sampled from boot shell 119.
      const edge=[[0,4575,1010],[100,4572,1009],[200,4563,1006],[300,4546,1001],[400,4523,994],[460,4504,989],[500,4490,984],[540,4471,979],[575,4451,973],[588,4441,971]];
      const lip=loft(aero,painted?'Integrated ducktail':'Carbon kick lip',painted?duck:carbon,span(108,-586,586),z=>{
        const u=abs(z),[x,y]=sample(edge,u),fade=1-.85*(u/586)**8;
        const h=9+fade*(c.lipRise+(painted?26:0)+(painted?0:8*min(1,max(0,(u-190)/55))));
        const l=(painted?125:61)*(.48+.52*fade),d=(painted?24:16)*fade;
        return [[-l,-5],[-l,4],[-l+2,8],[-l*.84,9],[-l*.57,9+(h-9)*.18],[-l*.3,9+(h-9)*.47],[d-5,h-1],[d,h],[d+2,h-2],[d+2,h-5],[3,3],[0,-4],[-4,-8]].map(([a,b])=>[x+a,y+b,z]);
      },true,true);
      if(painted){
        // Match the lid's projection so that wrap finishes and stripes continue over the lip.
        const {position:p,uv}=lip.geometry.attributes;
        lip.geometry.setAttribute('color',new E.Attribute(new Uint8Array(3*p.count).fill(255),3,true));
        for(let i=0;i<p.count;i++) uv.setXY(i,-p.getZ(i),p.getY(i)+max(0,4520-p.getX(i)));
        lip.userData.paintName='Boot lid';
      }
      return;
    }
    const w=c.wingSpan/2,h=1004+c.wingHeight,angle=c.wingAngle*PI/180;
    const centre=z=>[4510+29*(z/w)**2,h+18*(z/w)**2];
    function project(z,u,v){
      const [x,y]=centre(z);
      return [x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle)];
    }
    const profile=[[-108,1],[-105,5],[-94,8],[-65,10],[-31,7],[0,5],[36,3],[69,3],[94,5],[109,7],[109,3],[84,-2],[54,-7],[18,-13],[-19,-16],[-59,-16],[-92,-10],[-104,-5]];
    loft(aero,'GT wing',carbon,span(40,-w,w),z=>profile.map(([u,v])=>[...project(z,u,v),z]),true,true);
    for(const dir of [-1,1]){
      const z=dir*355;
      const [fx,fy]=project(z,-33,-14),[rx,ry]=project(z,36,-6);
      plate(aero,'Wing foot',black,[[4334,999],[4338,1007],[4352,1012],[4465,1009],[4474,1004],[4472,998]],z,49,2);
      plate(aero,'Wing support',black,[[4355,1007],[fx-9,fy],[rx+8,ry],[rx+5,ry-19],[fx+42,fy-24],[4442,1007]],z,11,1.5);
      plate(aero,'Wing bracket',black,[[-50,-13],[49,-5],[40,-24],[-40,-31]].map(p=>project(z,...p)),z,30);
      plate(aero,'Wing endplate',carbon,[[-121,-37],[-123,24],[-99,35],[126,57],[136,49],[109,-32],[87,-45],[-90,-45]].map(p=>project(w,...p)),dir*w,6,1.4);
      for(const [pos,u,v] of [[z,-25,-22],[z,25,-15],[w,-68,0],[w,55,0]]){
        const [x,y]=project(pos,u,v);
        const bolt=add(aero,new E.Cylinder(4,4,3,12),chrome,'Wing fastener');
        bolt.position.set(x,y,dir*(abs(pos)+(pos===w?4.5:16.5)));bolt.rotation.x=PI/2;
      }
    }
  }
  function outlets(c,make){
    const list=[];
    const r=c.tipSize/2, ry=c.exhaust===4?r*.72:r;
    for(const dir of [-1,1]){
      if(!c.exhaust||c.exhaust===1&&dir<0)continue;
      const half=c.exhaust===2?0:r+5;
      list.push([dir*c.tipPos,half,r,ry]);
      if(!make)continue;
      for(const delta of half?[-half,half]:[0]){
        const z=dir*(c.tipPos+delta),x=4604+c.tipReach-.00021*z*z;
        function lathe(name,m,rings){
          loft(pipes,name,m,rings,([dx,rad])=>span(60,0,2*PI).map(t=>[
            x+dx+sin(t)*rad*.145,271+ry/r*rad*sin(t),z+rad*cos(t)
          ]));
        }
        lathe('Exhaust neck',black,[[4270-x,r*.63],[-103,r*.64],[-87,r*.95],[-70,r*.98]]);
        const jacket=[chrome,black,hot,carbon][c.tipFinish];
        lathe('Double wall tip',jacket,[[-92,r-4],[-89,r-1],[-85,r],[-15,r],[-4,r],[-2,r-.7]]);
        lathe('Rolled edge',c.tipFinish===3?chrome:jacket,[[-4,r+.1],[-2,r+.1],[0,r-1.8],[0,r-4],[-2,r-5.2],[-12,r-5.5]]);
        if(c.tipFinish===2)lathe('Heat tint',chrome,[[-86,r+.35],[-43,r+.35],[-37,r+.25]]);
        lathe('Inner sleeve',soot,[[-11,r-5.4],[-24,r-5.4],[-34,r-9],[-48,r-12],[-110,r-12]]);
        lathe('Pipe shadow',ends,[[-69,r-11.8],[-69,0]]);
      }
    }
    return list;
  }
  function valance(c){
    const race=c.diffuser===2||c.diffuser===4,gloss=c.diffuser===3;
    const ports=outlets(c,false);
    const shell=gloss?piano:c.diffuser?carbon:black;
    const crown=[[0,4634,381],[100,4631,381],[200,4628,380],[270,4622,379],[330,4616,378],[378,4609,375],[400,4603,369],[416,4596,362],[440,4585,340],[475,4551,289],[500,4503,272]];
    // Recess each pair as a single aperture with radiused shoulders.
    loft(rear,'Diffuser surround',shell,span(250,-500,500),z=>{
      const [x,y]=sample(crown,abs(z));
      let y0=233+min(1,(abs(z)/496)**8)*28;
      for(const [a,h,r,b] of ports){
        const d=max(0,abs(z-a)-h);
        if(d<=r+13)y0=max(y0,271+(b+14)*Math.sqrt(1-(d/(r+13))**2));
        else if(d<r+21)y0=max(y0,271-(d-r-13)*5);
      }
      y0=min(y-10,y0);
      const rise=y-y0,dx=min(52,rise*.44);
      return [[x-20,y+2],[x-2,y+1],[x+1,y-2],[x+1,y-8],[x-2,y-11],[x-9,y-13],[x-dx*.6,y0+rise*.53],[x-dx,y0+7],[x-dx+3,y0+2],[x-dx,y0],[x-dx-23,y0-4],[min(4420,x-dx-70),y0-14]].map(([X,Y])=>[X,Y,z]);
    });
    loft(rear,'Inset backing',shadow,span(20,-495,495),z=>[[4448,380,z],[4448,225,z],[4378,208,z]]);
    const half=c.exhaust?c.tipPos-(c.exhaust===2?0:c.tipSize/2+5)-c.tipSize/2-23:365;
    if(c.diffuser){
      const run=c.diffuser===4?4690:race?4672:gloss?4644:c.diffuser===5?4640:4628;
      loft(rear,'Lower diffuser blade',shell,span(20,-half,half),z=>{
        const curve=17*(z/half)**2;
        return [[4310,188],[4450,200],[run-12,225+curve],[run,224+curve],[run+2,218+curve],[run-5,214+curve],[4450,183],[4310,173]].map(([x,y])=>[x,y,z]);
      },true,true);
      const n=c.diffuser===4?7:c.diffuser===5?2:race?6:gloss?5:4;
      for(const z of span(n-1,-half+4,half-4)){
        const x=run+6+abs(z/half)*15,h=223-c.finDepth;
        plate(rear,'Diffuser strake',gloss?piano:satin,[[4302,198],[4470,246],[4580,271],[x,222],[x-23,h+19],[x-55,h],[4471,h+3],[4320,154]],z,7,1.2);
      }
    }
    if(c.rearKit){
      const track=c.rearKit===2||c.rearKit===5,executive=c.rearKit===3,competition=c.rearKit===4;
      const outline=[[468,4557,270,0],[500,4544,267,0],[550,4528,265,.01],[620,4505,263,.025],[685,4485,259,.05],[735,4460,257,.07],[772,4423,257,.1],[803,4368,253,.18],[838,4269,242,.32],[862,4140,227,.5],[887,4035,215,.65],[899,3990,211,.73]];
      for(const dir of [-1,1]){
        loft(rear,'Rear corner extension',gloss?piano:satin,outline,([z,x,y,f])=>{
          const zz=z+(c.rw-72.5)*f,depth=c.rearKit===5?73:track?55:competition?43:executive?34:26;
          const lean=(z-455)/427;
          const flare=(c.rearKit===5?58:track?42:competition?37:executive?34:24)*lean;
          return [[-100,6,-35],[-27,8,-13],[3,8,1],[9,1,5],[10,-depth+10,flare],[13,-depth+7,flare+4],[13,-depth,flare+4],[7,-depth-2,flare],[-38,-depth-3,-22],[-50,-depth+5,-40]].map(([u,v,w])=>[x+u,y+v,dir*(zz+w)]);
        },true,true);
        if(track||competition)loft(rear,'Corner winglets',satin,outline.slice(4,10),([z,x,y,f])=>{
          const zz=z+(c.rw-72.5)*f,top=(competition?68:c.rearKit===5?124:102)*Math.sin((z-685)*PI/184);
          return [[-35,-31,-17],[4,top,6],[10,top+1,12],[22,-37,33],[18,-42,27]].map(([u,v,w])=>[x+u,y+v,dir*(zz+w)]);
        },true,true);
      }
    }
  }
  return function(c){
    lens.color.set([0x8e080e,0x131519,0x050608][c.tailLens]);
    lens.opacity=[.44,.29,.60][c.tailLens];
    lens.envMapIntensity=.82;
    ruby.color.set(c.tailLED?0xff241b:0x6b0d11);
    rims.forEach(m=>{m.material.emissive.set(0xff0910);m.material.toneMapped=false;m.material.emissiveIntensity=c.tailLED ? 1 : 0;});
    change(aero,[c.boot,c.lipRise,c.wingSpan,c.wingHeight,c.wingAngle],()=>spoiler(c));
    change(rear,[c.rearKit,c.diffuser,c.finDepth,c.exhaust,c.tipPos,c.tipSize,c.rw],()=>valance(c));
    change(pipes,[c.exhaust,c.tipPos,c.tipSize,c.tipFinish,c.tipReach],()=>outlets(c,true));
  };
}
