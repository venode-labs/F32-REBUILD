const paintDefaults={paints:{All:{color:'#e9eaec',finish:0}},decals:{},tint:45};
const finishes=['Gloss','Metallic','Satin','Matte','Pearl','Carbon','Forged carbon','Chrome','Iridescent'];
const graphics=['None','Twin stripe','Tricolour','Roundel 32','Custom','Speed lines','Chequer','Hex fade'];
const paintNames=['All','Bonnet','Roof','Boot lid','Front bumper','Rear bumper','Left guard','Right guard','Left door','Right door','Left quarter','Right quarter','Sills','Handles','Mirror caps','Aerial'];

function makePaint(E,car,byId){
  const panels=[],tiles=new Map(),art=new Map(),uploads=new Map();
  let lastConfig;
  // Project in millimetres. Positive U runs right as seen from outside each panel.
  // Give the bumper returns extra room and unfold the boot's top into its rear face.
  const side=(x,y,z)=>[Math.sign(z)*x,y], top=(x,y,z)=>[z,x];
  const bumper=s=>(x,y,z)=>[s*(z+Math.sign(z)*Math.max(0,(s>0?x:4638-x)-180)*.82),y];
  const boot=(x,y,z)=>[-z,y+Math.max(0,4520-x)];
  function project(mesh,fn){
    const g=mesh.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++)uv.set(fn(p.getX(i),p.getY(i),p.getZ(i)),2*i);
    g.setAttribute('uv',new E.Attribute(uv,2));
  }
  function material(index,w,h,u,v,orientation=0){
    const name=paintNames[index],m=car.paint.clone(),uniforms={
      artwork:{value:null},ink:{value:new E.Color()},originMm:{value:new E.Vector2()},
      uAxis:{value:new E.Vector2()},vAxis:{value:new E.Vector2()},numberPlate:{value:0}
    };
    m.name=name;
    // Keep the paint and wrap independently editable. Decals are sampled on the
    // actual panel before its baked occlusion, Fresnel reflection and clear coat.
    m.customProgramCacheKey=()=>uniforms.artwork.value?'livery-1':'paint-1';
    m.onBeforeCompile=shader=>{
      if(!uniforms.artwork.value)return;
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=`varying vec2 artUv;
        uniform vec2 originMm,uAxis,vAxis;
      `+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
        vec2 localMm = uv-originMm;
        artUv = vec2(dot(localMm,uAxis),dot(localMm,vAxis)) + .5;`);
      shader.fragmentShader=`varying vec2 artUv;
        uniform sampler2D artwork;
        uniform vec3 ink;
        uniform float numberPlate;
      `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec4 artPixel=texture2D(artwork,artUv);
        vec2 inBounds=step(abs(artUv-.5),vec2(.5));
        vec3 printColor=mix(artPixel.rgb*ink,mix(ink,vec3(.99),artPixel.r),numberPlate);
        diffuseColor.rgb=mix(diffuseColor.rgb,printColor,artPixel.a*inBounds.x*inBounds.y);`);
    };
    panels.push({name,m,w,h,u,v,orientation,uniforms});
    return m;
  }
  function panel(index,ids,fn,w,h,u,v,orientation=0){
    const mat=material(index,w,h,u,v,orientation);
    for(const id of ids){
      const obj=byId(id);
      project(obj,fn);
      obj.userData.paintName=mat.name;
      obj.material=mat;
      if(index===14||index===15)obj.userData.paintMaterial=mat;
    }
  }
  panel(1,[224],top,1630,1350,0,805);
  panel(2,[227],top,1092,1440,0,2717);
  panel(3,[119],boot,1242,825,0,1045);
  panel(4,[217],bumper(1),2060,603,0,433);
  panel(5,[221],bumper(-1),2200,555,0,487);
  // Bias the centre towards intact sheet metal above the wheel cut-outs.
  for(const s of [1,-1]){
    const left=s>0;
    panel(left?6:7,left?[168,167]:[165,164],side,1275,721,s*1050,802,90);
    panel(left?8:9,left?[160]:[205],side,1430,686,s*2105,614,90);
  }
  const body=byId(193),geo=body.geometry,idx=geo.index.array,halves=[[],[]];
  for(let i=0;i<idx.length;i+=3){
    const group=geo.attributes.position.getZ(idx[i])<0?1:0;
    halves[group].push(idx[i],idx[i+1],idx[i+2]);
  }
  idx.set(halves[0]);idx.set(halves[1],halves[0].length);geo.index.needsUpdate=true;
  geo.clearGroups();geo.addGroup(0,halves[0].length,0);geo.addGroup(halves[0].length,halves[1].length,1);
  project(body,side);
  body.material=[material(10,1700,1030,3350,893,90),material(11,1700,1030,-3350,893,90)];
  body.userData.paintName=body.material.map(m=>m.name);
  const paired=(x,y,z)=>[Math.sign(z)*(x-2205),y];
  panel(12,[59],paired,2050,202,0,214,90);
  panel(13,[16,17],(x,y,z)=>[Math.sign(z)*(x-2604),y],241,44,0,851,90);
  panel(14,[30,34],(x,y,z)=>[Math.sign(z)*(x-1772),y+Math.abs(z)*.2],158,135,0,1194,90);
  panel(15,[81],top,92,219,0,3288);
  const glass=[203,215,218,229,230,231].map(id=>{
    const o=byId(id);
    o.material=o.material.clone();
    return o;
  });
  // One tile per finish shared across all panels. Fixed seeds keep saved looks repeatable.
  function finishTexture(id){
    if(![1,4,5,6].includes(id))return null;
    if(tiles.has(id))return tiles.get(id);
    let seed=632;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const size=id===6?512:256;
    const tex=E.texture(size,size,(ctx,w,h)=>{
      if(id===6){
        ctx.fillStyle='#1c1c1f';ctx.fillRect(0,0,w,h);
        for(let n=0;n<1300;n++){
          const x=random()*w,y=random()*h,l=10+random()*44,d=2+random()*13,a=random()*Math.PI;
          const shade=16+Math.round(random()**2*83);
          ctx.fillStyle='rgb('+shade+','+shade+','+(shade+3)+')';
          for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
            const X=x+i*w,Y=y+j*h;
            if(X< -60||X>w+60||Y< -60||Y>h+60)continue;
            ctx.save();ctx.translate(X,Y);ctx.rotate(a);
            ctx.beginPath();ctx.moveTo(-l*.45,0);ctx.lineTo(-l*.3,-d*.55);ctx.lineTo(l*.47,-d*.31);
            ctx.lineTo(l*.41,d*.37);ctx.lineTo(-l*.5,d*.42);ctx.closePath();ctx.fill();
            ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(-l*.3,0,l*.68,.65);ctx.restore();
          }
        }
      }else{
        const img=ctx.createImageData(w,h),p=img.data;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=4*(y*w+x),a=x/8,b=y/8,warp=((Math.floor(a)+Math.floor(b))&3)<2;
          const q=warp?a:b,light=Math.sin(Math.PI*(q%1));
          const value=id===5?12+light*(warp?53:27)+(Math.floor(q*8)%2)*10+random()*5:
            (id===1?212:232)+random()*(id===1?43:23);
          p[i]=p[i+1]=value;p[i+2]=value+(id===5?3:0);p[i+3]=255;
        }
        ctx.putImageData(img,0,0);
      }
    });
    tex.wrapS=tex.wrapT=E.Repeat;
    tex.repeat.setScalar(1/(id===5?188:id===6?290:345));
    tiles.set(id,tex);return tex;
  }
  function graphic(style,src){
    if(style===4){
      if(!/^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,/i.test(src||''))return null;
      if(!uploads.has(src)){
        const img=new Image(),item={tex:null};
        uploads.set(src,item);
        img.onload=()=>{
          if(uploads.get(src)!==item||!img.naturalWidth)return;
          const k=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight));
          item.tex=E.texture(Math.max(1,Math.round(k*img.naturalWidth)),Math.max(1,Math.round(k*img.naturalHeight)),
            (ctx,w,h)=>ctx.drawImage(img,0,0,w,h));
          if(lastConfig)apply(...lastConfig);
          window.repaint?.();
        };
        img.src=src;
      }
      return uploads.get(src).tex;
    }
    if(!graphics[style]||!style)return null;
    if(art.has(style))return art.get(style);
    const tex=E.texture(1024,style<=2?16:style===3?1024:384,(ctx,w,h)=>{
      ctx.fillStyle='white';
      if(style===1){
        for(const x of [0,108,560,988])ctx.fillRect(x,0,x===0||x===988?36:356,h);
      }else if(style===2){
        ['#64c0f2','#1940a2','#e52234'].forEach((c,i)=>{
          ctx.fillStyle=c;ctx.fillRect(i*344,0,336,h);
        });
      }else if(style===3){
        ctx.beginPath();ctx.arc(w/2,h/2,507,0,2*Math.PI);ctx.fill();
        ctx.strokeStyle='black';ctx.lineWidth=22;ctx.beginPath();ctx.arc(w/2,h/2,473,0,2*Math.PI);ctx.stroke();
        ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='italic 900 592px Arial,sans-serif';
        ctx.fillStyle='black';ctx.fillText('32',492,551,790);
      }else if(style===5){
        ctx.transform(1,0,-.52,1,201,0);
        for(const [x,t] of [[0,75],[98,56],[177,36],[236,17]])ctx.fillRect(x,0,t,h);
        for(let n=0;n<4;n++){
          ctx.beginPath();ctx.moveTo(286,35+n*83);ctx.lineTo(822-58*n,35+n*83);
          ctx.lineTo(286,92+78*n);ctx.fill();
        }
      }else if(style===6){
        for(let y=0;y<6;y++)for(let x=0;x<16;x++)if((x+y)%2===0)ctx.fillRect(x*64,y*64,64,64);
      }else if(style===7){
        for(let x=0;x<25;x++)for(let y=0;y<8;y++){
          const r=23*(1-x/25)**.68;
          ctx.beginPath();
          for(let k=0;k<6;k++){
            const a=Math.PI/6+k*Math.PI/3;
            ctx.lineTo(21+40*x+(y%2)*20+r*Math.cos(a),43+43*y+r*Math.sin(a));
          }
          ctx.closePath();ctx.fill();
        }
      }
    });
    art.set(style,tex);return tex;
  }

  // Metalness, base roughness, clearcoat, coat roughness and interference.
  const recipes=[
    [.29,.245,1,.095,0],[.66,.27,1,.115,0],[.27,.5,.48,.33,0],
    [.13,.81,.04,.71,0],[.32,.265,1,.09,.38],[.56,.38,.95,.135,0],
    [.51,.36,1,.13,0],[.985,.092,.36,.07,0],[.82,.215,.88,.12,1]
  ];
  function apply(c,wire=false){
    lastConfig=[c,wire];
    const inUse=new Set();
    for(const panel of panels){
      const {m,w,h,u,v,orientation,name,uniforms:U}=panel;
      m.polygonOffset=!!wire;m.polygonOffsetUnits=m.polygonOffsetFactor=1;
      const p=c.paints?.[name]||c.paints?.All||paintDefaults.paints.All;
      const d=c.decals?.[name]||c.decals?.All||{};
      const style=+d.style||0,f=+p.finish||0;
      if(style===4)inUse.add(d.image);
      const img=graphic(style,d.image);
      const key=[p.color,f,style,d.x,d.y,d.angle,d.scale,d.color,img?.uuid].join('/');
      if(panel.key===key)continue;
      panel.key=key;
      const map=finishTexture(f);
      if(!!map!==!!m.map||!!img!==!!U.artwork.value)m.needsUpdate=true;
      m.map=map;
      [m.metalness,m.roughness,m.clearcoat,m.clearcoatRoughness,m.iridescence]=recipes[f]||recipes[0];
      m.iridescenceIOR=f===4?1.32:1.68;
      m.iridescenceThicknessRange=[100,f===4?290:510];
      m.color.set(p.color||'#e9eaec');
      if(f===5||f===6)m.color.lerp(new E.Color(0xffffff),.27);
      if(f===1||f===4)m.color.multiplyScalar(f===1?1.2:1.1);
      U.artwork.value=img;
      if(!img)continue;
      const scale=Math.max(.01,(d.scale??60)/100),stripe=style<=2;
      const theta=((+d.angle||0)+(stripe?orientation:0))*Math.PI/180;
      const aspect=img.image.width/img.image.height;
      const width=scale*(stripe?(orientation?h:w)*.4:style===3?Math.min(w,h):style===4?Math.min(w,h*aspect):w);
      const height=stripe?Math.hypot(w,h)*3:width/aspect;
      U.uAxis.value.set(Math.cos(theta)/width,-Math.sin(theta)/width);
      U.vAxis.value.set(Math.sin(theta)/height,Math.cos(theta)/height);
      U.originMm.value.set(u+w*((d.x??50)/100-.5),v-h*((d.y??50)/100-.5));
      U.ink.value.set(style===2||style===4?'#ffffff':d.color||'#121212');
      U.numberPlate.value=+(style===3);
    }
    for(const [key,entry] of uploads)if(!inUse.has(key)){
      entry.tex?.dispose();
      uploads.delete(key);
    }
    const t=Math.max(0,Math.min(1,(c.tint??45)/100));
    for(const o of glass){
      const front=o.userData.id===218;
      o.material.opacity=front?.29+.67*(1-(1-t)**2):.36+.62*(1-(1-t)**2.5);
      o.material.color.set(front?0x131e28:0x101824).multiplyScalar(1.25-t);
      o.material.envMapIntensity=.64-.23*t;
    }
  }
  return apply;
}
