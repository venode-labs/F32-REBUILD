// Visual fitment in millimetres. Rim size varies independently of the rolling diameter.
const wheelsDefaults={
  wheel:0,frontWheel:0,rearWheel:0, rim:'#2b2b2d', frontD:19, rearD:19, frontTyre:225, rearTyre:255,
  frontOffset:0, rearOffset:0, caliper:'#0073c9', caps:0, badges:0
};
const wheelsSchema={'Wheels':[
  ['wheel','Shared style','G80 cross-spoke|Split five|Split seven|Five blade|Mesh ten|Motorsport six|Y-spoke'],
  ['frontWheel','Front design','Follow shared style|G80 cross-spoke|Split five|Split seven|Five blade|Mesh ten|Motorsport six|Y-spoke'],
  ['rearWheel','Rear design','Follow shared style|G80 cross-spoke|Split five|Split seven|Five blade|Mesh ten|Motorsport six|Y-spoke'],
  ['rim','Rim colour','color'],
  ['frontD','Front rim',18,21,1,'in'],['rearD','Rear rim',18,21,1,'in'],
  ['frontTyre','Front tyre',205,305,1,'mm'],['rearTyre','Rear tyre',225,335,1,'mm'],
  ['frontOffset','Front push-out',-40,40,1,'mm'],['rearOffset','Rear push-out',-40,40,1,'mm'],
  ['caliper','Brake calipers','color'],
  ['caps','Centre caps','Monochrome|BMW blue'],
  ['badges','Nose and boot badges','Monochrome|BMW blue']
]};
function makeWheels(E,car,byId){
  const tau=Math.PI*2;
  // Same upright enamel artwork on the nose, deck and four wheel centres.
  const artwork=blue=>E.texture(512,512,(ctx)=>{
    ctx.translate(256,256);
    ctx.fillStyle='#090909';ctx.fillRect(-256,-256,512,512);
    function disk(r,c){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle=c;ctx.fill()}
    disk(249,'#e6e6e6');disk(242,'#949494');disk(239,'#080808');
    disk(163,'#fafafa');disk(157,blue?'#0066b1':'#080808');
    for(const angle of [-Math.PI/2,Math.PI/2]){
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,157,angle,angle+Math.PI/2);
      ctx.closePath();ctx.fillStyle='#fff';ctx.fill();
    }
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 73px Arial, sans-serif';
    for(let j=0;j<3;j++){
      ctx.save();ctx.rotate((j-1)*.724);ctx.fillText('BMW'[j],0,-197);ctx.restore();
    }
  });
  const enamel=[false,true].map(blue=>new E.Standard({
    name:blue?'BMW • blue enamel':'BMW • monochrome enamel',map:artwork(blue),color:0xffffff,
    metalness:.12,roughness:.245,side:E.DoubleSide,envMapIntensity:.52}));
  const obsolete=new Set(),badges=[];
  for(const id of [246,248]){
    const badge=byId(id);
    const {position,uv}=badge.geometry.attributes;
    // The original artwork was rotated a few degrees on the nose.
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const v=id===248?(x-78.16)*.819+(y-701.25)*.574:(x-4541.5)*.218+(y-923.1)*.976;
      uv.setXY(i,.5+(id===248?z:-z)/76.3,.5+v/75.5);
    }
    uv.needsUpdate=true;
    obsolete.add(badge.material);badges.push(badge);badge.material=enamel[0];
    badge.userData.roundel=id===246?'Boot':'Nose';
  }
  const forged=new E.Physical({name:'Forged alloy',color:wheelsDefaults.rim,vertexColors:true,
    metalness:.74,roughness:.24,clearcoat:.76,clearcoatRoughness:.145});
  const groups=[false,true].map(rear=>['left','right'].map((side,index)=>{
    const part=car.parts[(rear?'Rear':'Front')+' '+side+' wheel'];
    const wheel=part.children[0], [tyre,barrel,centre,rotor,brake,cap]=wheel.children;
    obsolete.add(cap.material);cap.material=enamel[0];cap.userData.roundel=wheel.name;
    obsolete.add(centre.material);centre.material=barrel.material=forged;
    return {wheel,tyre,barrel,centre,rotor,brake,cap,sign:index?-1:1};
  }));
  // All stock wheels shared these objects. Keep the reusable geometry only.
  for(const m of obsolete){
    if(m.map)m.map.dispose();
    m.dispose();
  }
  const stock=groups[0][0], originalTyre=stock.tyre.geometry, originalCentre=stock.centre.geometry;
  const tyreCoords=originalTyre.attributes.position.array.slice();
  const brakeColours=stock.brake.geometry.attributes.color, originalBrake=brakeColours.array.slice();
  // Convert baked metal tints to linear shading factors to support arbitrary finishes.
  function metal(geo){
    const c=geo.attributes.color;
    for(let i=0;i<c.count;i++){
      const tone=Math.min(1.6,(c.getX(i)*.27+c.getY(i)*.62+c.getZ(i)*.11)/.036);
      c.setXYZ(i,tone,tone,tone);
    }
    c.needsUpdate=true;
  }
  metal(stock.barrel.geometry);
  function tintBrakes(hex){
    const col=new E.Color(hex);
    const a=brakeColours.array;
    for(let i=0;i<a.length;i+=3){
      const [r,g,b]=[originalBrake[i],originalBrake[i+1],originalBrake[i+2]];
      // Leave the M tricolour, fasteners and the raised lettering untouched.
      if(r>.005||b<g*1.4||b<.008||(r>.0002&&stock.brake.geometry.attributes.position.array[i+2]>-55))continue;
      const k=Math.min(1.18,b/.57);
      a[i]=col.r*k;a[i+1]=col.g*k;a[i+2]=col.b*k;
    }
    brakeColours.needsUpdate=true;
  }
  function forge(style,inches){
    const e=new E.Forge(), ratio=inches/19;
    const array=(count,fn)=>{for(let i=0;i<count;i++)fn(tau*i/count+Math.PI/2,i)};
    // Preserve the 5-lug pattern, badge and hub size as the outer hoop changes.
    e.lathe([[.1,-52,0x13151a],[32,-52,0x15171c],[34,-51,0x35373c],
      [36,-49,0x393b40],[39,-50,0x28292f],[45,-53,0x1d1e24],[60,-53,0x181a20],
      [70,-51,0x22242b],[75,-52,0x1c1e24],[79,-60,0x101216],[74,-75,0x14161b],
      [73,-94,0x0e0f12],[.1,-95,0x101114]],80);
    function arm(angle,sign,stations){
      e.arm(angle,stations.map(([r,x,z,w,cant])=>{
        const s=1+(ratio-1)*Math.max(0,Math.min(1,(r-70)/152));
        return [r*s,x*s,z,w,cant];
      }),sign);
    }
    if(style===0){
      // Alternating deep and shallow pockets with ten paired, tapered tips.
      // Photographs 5089 and 5091 show the small transverse webs at each fork.
      array(10,(axis,j)=>{
        for(const h of [-1,1]){
          const root=j%2
            ? [[45,2.6,-54,3.2,0],[60,2.9,-42,3.1,.25],[66,3.8,-38,3.15,.3],
               [97,20,-25,3.3,.45],[100,21,-24,3.6,.45]]
            : [[37,14,-53,3.4,.15],[43,16,-48,3.2,.25],[61,18.3,-39,3.25,.3],
               [98,21,-24,3.3,.4],[103,21.4,-23,3.6,.44]];
          arm(axis,h,[...root,[107,21.2,-21.8,3.4,.48],[118,19.6,-19.4,3.5,.55],
            [159,12.4,-13.2,3.9,.6],[191,6.6,-10.9,4.5,.6],[200,5.3,-10.3,5.3,.5],
            [217,5.3,-10.35,5.3,.4],[227,5.7,-11,5.7,.28],[235,6.9,-14,7,.25]]);
        }
        const joint=axis+tau/20;
        arm(joint+Math.PI/2,1,[[-13,-104,-23.5,3.2],[0,-104,-23.7,3.1],[13,-104,-23.5,3.2]]);
        if(j%2===0){
          arm(axis+Math.PI/2,1,[[-20,-78,-32,2.7],[0,-79,-32,2.55],[20,-78,-32,2.7]]);
        }
      });
    }else if(style===1){
      array(5,a=>{
        for(const h of [-1,1])arm(a+tau/10,h,
          [[53,9,-55,8],[69,12,-47,13,1],[82,14,-39,14.8,1.5],
           [104,18,-29,12.5,2],[134,27,-18,11,2],[173,42,-12,10.2,1.8],
           [202,55,-10,10.7,1.5],[218,62,-11,12.4,.6],[229,67,-14,15]]);
      });
    }else if(style===2){
      array(7,a=>{
        for(const h of [-1,1])arm(a,h,
          [[49,9,-54,9.3],[60,12,-49,12.3,.3],[70,12.7,-44,13,.8],[85,10.4,-36,10.7,1],
           [100,9,-29,9.3,1.1],[107,9.01,-26,9,1.1],[113,9.8,-23,8.8,1.2],
           [134,15,-17,7.9,1.5],[165,23,-13,7.1,1.8],[198,31,-11,7.1,1.4],
           [218,36,-11,7.5,1],[227,38,-12,8.9,1],[233,39,-14,11,.5]]);
      });
    }else if(style===3){
      array(5,a=>arm(a+tau/10,1,[[51,0,-54,19],[65,0,-49,24,1],[80,1,-42,30,2],
        [118,5,-24,30,3],[168,13,-13,26,4],[203,19,-10,24,3],[223,22,-12,27,1],[235,24,-16,31]]));
    }
    if(style===4)array(10,a=>{for(const h of [-1,1])arm(a,h,[[48,7,-55,4],[75,12,-44,7],[111,20,-29,6],[158,22,-17,5],[202,15,-10,5],[235,12,-14,8]])});
    if(style===5)array(6,a=>arm(a,1,[[48,0,-54,13],[72,0,-44,19,1],[105,4,-32,23,2],[160,8,-18,18,1],[207,13,-10,16],[235,18,-14,19]]));
    if(style===6)array(5,a=>{for(const h of [-1,1])arm(a,h,[[45,1,-54,7],[80,5,-43,11],[112,8,-29,9],[145,18,-18,9,2],[192,36,-12,8,1],[235,48,-14,10]])});
    array(5,a=>{
      const x=60*Math.cos(a),y=60*Math.sin(a);
      e.lathe([[.1,-40,0x121317],[8.5,-40,0x222429],[10,-41,0x3e4046],
        [10,-47,0x1f2127],[10,-52,0x0b0c0f]],6,x,y);
      e.lathe([[9.5,-48,0x141519],[11.5,-47,0x09090c],[12,-38,0x13151a],
        [13.5,-37,0x383a3e],[15,-38,0x24262b],[16,-44,0x15171a],[16,-55,0x15171a]],24,x,y);
    });
    e.lathe([[31.5,-48,0x414347],[32.5,-47,0x626467],[33.5,-47.5,0x2b2d31],[34.2,-51,0x14161a]],64);
    const geom=e.mesh(forged,'Forged wheel face').geometry;
    metal(geom);
    return geom;
  }
  const liner=new E.Standard({name:'Wheel arch liner',color:0x080809,roughness:.96,side:E.DoubleSide});
  const ring=new E.Forge();
  ring.lathe([[342,0,0xffffff],[372,0,0xffffff]],96);
  const lip=ring.mesh(liner,'Inner arch edge').geometry;
  const lipVertices=lip.attributes.position;
  for(let i=0;i<lipVertices.count;i++)lipVertices.setY(i,Math.max(-198,lipVertices.getY(i)));
  const drum=new E.Cylinder(370,370,3,80);
  const panel=drum.attributes.position;
  for(let i=0;i<panel.count;i++)panel.setZ(i,Math.min(211,panel.getZ(i)));
  for(const pair of groups)for(const obj of pair){
    const {wheel,sign}=obj;
    const back=new E.Mesh(drum,liner);
    back.rotation.x=Math.PI/2;
    back.position.set(wheel.position.x,337,sign*634);
    back.name='Inner wheel arch';
    const edge=new E.Mesh(lip,liner);
    edge.name='Wheel well edge';edge.position.copy(back.position);
    car.parts.Body.add(back,edge);obj.liner=edge;
  }
  // One tyre buffer and one face per axle, reused for both sides.
  const axles=groups.map((pair,i)=>{
    const tyre=i?originalTyre.clone():originalTyre;
    for(const w of pair)w.tyre.geometry=tyre;
    return {pair,tyre,face:null,style:-1,diameter:0};
  });
  originalCentre.dispose();
  function sizeTyre(geometry,inches){
    const p=geometry.attributes.position;
    const increase=12.7*(inches-19);
    for(let i=0;i<p.count;i++){
      const x=tyreCoords[3*i],y=tyreCoords[3*i+1],r=Math.hypot(x,y);
      // Vary sidewall height alone, preserving the tread crown and grooves.
      const s=1+increase*Math.min(1,Math.max(0,(322-r)/(322-251)))/r;
      p.setXYZ(i,x*s,y*s,tyreCoords[3*i+2]);
    }
    p.needsUpdate=true;
    geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.computeBoundingBox();
  }
  let lastCaliper='';
  function update(c){
    for(const badge of badges)badge.material=enamel[c.badges===1?1:0];
    forged.color.set(c.rim);
    if(lastCaliper!==c.caliper){tintBrakes(c.caliper);lastCaliper=c.caliper}
    axles.forEach((axle,i)=>{
      const d=+(i?c.rearD:c.frontD), width=+(i?c.rearTyre:c.frontTyre);
      const outer= +(i?c.rw:c.fw)+902.5+(i?+c.rearOffset:+c.frontOffset);
      const style=(i?c.rearWheel:c.frontWheel)?+(i?c.rearWheel:c.frontWheel)-1:+c.wheel;
      if(d!==axle.diameter)sizeTyre(axle.tyre,d);
      if(style!==axle.style||d!==axle.diameter){
        const face=forge(style,d);
        for(const w of axle.pair){
          w.centre.geometry=face;
          w.centre.name=['G80 cross-spoke','Split five','Split seven','Five blade','Mesh ten','Motorsport six','Y-spoke'][style]+' • forged face';
          w.barrel.name=d+'-inch forged barrel';
        }
        if(axle.face)axle.face.dispose();
        axle.face=face;axle.style=style;axle.diameter=d;
      }
      for(const w of axle.pair){
        w.cap.material=enamel[c.caps===1?1:0];
        w.wheel.position.z=w.sign*outer;
        w.liner.position.z=w.sign*(855+(i?+c.rw:+c.fw));
        w.tyre.scale.z=width/260;
        w.barrel.scale.set(d/19,d/19,width/260);
        // The outboard lip remains just inside the sidewall.
        w.barrel.position.z=9*(width/260-1);
        w.tyre.name=width+' mm performance tyre';
      }
    });
  }
  return update;
}
