// Static glTF 2.0 export. Keep all geometry local so the parts remain editable.
// Snapshot geometry, materials and artwork before yielding to PNG encoding.
async function exportModel(M,c){
  const root=M.car.root;
  const source='https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188';
  const credit='Adapted from BMW M4 f82 by Black Snow (https://sketchfab.com/BlackSnow02), '+source+
    ' under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Rescaled, widened, regrouped and refinished with customised parts, wheels and lights.';
  const doc={
    asset:{version:'2.0',generator:'F32 Widebody Studio',copyright:credit},
    scene:0,scenes:[{name:'F32 design study',nodes:[]}],
    nodes:[],meshes:[],materials:[],bufferViews:[],accessors:[],buffers:[],
    extras:{units:'metres',description:'Visual concept only. Loaded panel graphics are baked into textures. Paint, glass and illumination are approximations. Studio lighting, reflections and wire overlay are omitted.'}
  };
  const parts=[],pending=[],textures=new Map(),images=new Map(),materials=new Map(),geometry=new Map();
  const unit=x=>Math.min(1,Math.max(0,x)),pad=n=>(4-n%4)%4;
  let size=0;
  function view(data,target){
    const byteLength=data.byteLength??data.size;
    const id=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength,target})-1;
    parts.push(data);
    if(pad(byteLength))parts.push(new Uint8Array(pad(byteLength)));
    size+=byteLength+pad(byteLength);
    return id;
  }
  function accessor(data,n,extra){
    const componentType=data instanceof Float32Array?5126:data instanceof Uint32Array?5125:5123;
    return doc.accessors.push({bufferView:view(data,n===1?34963:34962),componentType,
      type:['','SCALAR','VEC2','VEC3','VEC4'][n],count:data.length/n,...extra})-1;
  }
  function texture(t){
    if(textures.has(t))return textures.get(t);
    doc.images??=[];doc.textures??=[];doc.samplers??=[];
    const img=t.image;
    if(!images.has(img)){
      const item={mimeType:'image/png'};
      images.set(img,doc.images.push(item)-1);
      if(img.src?.startsWith('data:image/png;base64,')){
        const bytes=atob(img.src.slice(img.src.indexOf(',')+1));
        const data=new Uint8Array(bytes.length);
        for(let i=0;i<data.length;i++)data[i]=bytes.charCodeAt(i);
        item.bufferView=view(data);
      }else{
        const canvas=img.toBlob?img:document.createElement('canvas');
        if(canvas!==img){
          canvas.width=img.width;canvas.height=img.height;
          canvas.getContext('2d').drawImage(img,0,0);
        }
        pending.push(new Promise((resolve,reject)=>canvas.toBlob(blob=>{
          if(!blob)return reject(new Error('Unable to encode a GLB texture.'));
          item.bufferView=view(blob);
          resolve();
        },'image/png')));
      }
    }
    const wrap=w=>w===1000?10497:w===1002?33648:33071;
    const sampler=doc.samplers.push({wrapS:wrap(t.wrapS),wrapT:wrap(t.wrapT)})-1;
    const index=doc.textures.push({source:images.get(img),sampler})-1;
    textures.set(t,index);
    return index;
  }
  function material(m,map,baked){
    if(!baked&&materials.has(m))return materials.get(m);
    const rgb=m.color.toArray().map(unit);
    const pbr={baseColorFactor:[...(baked?[1,1,1]:rgb),m.transparent?unit(m.opacity):1],
      metallicFactor:unit(m.metalness??0),roughnessFactor:unit(m.roughness??1)};
    if(map)pbr.baseColorTexture={index:texture(map)};
    const item={name:m.name||'Finish '+(doc.materials.length+1),pbrMetallicRoughness:pbr,doubleSided:m.side!==0};
    if(m.transparent)item.alphaMode='BLEND';
    else if(m.alphaTest>0){item.alphaMode='MASK';item.alphaCutoff=m.alphaTest}
    if(m.isMeshBasicMaterial)item.emissiveFactor=rgb;
    else if(m.emissiveIntensity&&m.emissive)item.emissiveFactor=m.emissive.toArray().map(x=>unit(x*m.emissiveIntensity));
    const index=doc.materials.push(item)-1;
    if(!baked)materials.set(m,index);
    return index;
  }
  // Convert the live panel shader's second texture to a single base-colour map.
  // No upload URL or original configuration is stored in the file.
  function panelMap(m,uv){
    const style=c.decals?.[m.name]??c.decals?.All;
    if(!+style?.style||!uv||m.customProgramCacheKey()!=='livery-1')return;
    const uniforms={};
    m.onBeforeCompile({uniforms,vertexShader:'',fragmentShader:''});
    if(!uniforms.artwork?.value)return;
    const art=uniforms.artwork.value.image;
    const tile=m.map?.image;
    const pixels=img=>img.getContext('2d').getImageData(0,0,img.width,img.height).data;
    const ink=uniforms.ink.value.toArray(),base=m.color.toArray(),decal=pixels(art),paint=tile&&pixels(tile);
    const a=uniforms.uAxis.value,b=uniforms.vAxis.value,origin=uniforms.originMm.value;
    const plate=uniforms.numberPlate.value;
    let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      u0=Math.min(u0,u);v0=Math.min(v0,v);u1=Math.max(u1,u);v1=Math.max(v1,v);
    }
    const du=u1-u0||1,dv=v1-v0||1,scale=1024/Math.max(du,dv);
    const canvas=document.createElement('canvas');
    const w=canvas.width=Math.max(32,Math.round(du*scale)),h=canvas.height=Math.max(32,Math.round(dv*scale));
    const ctx=canvas.getContext('2d'),out=ctx.createImageData(w,h);
    const linear=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
    const srgb=Uint8ClampedArray.from({length:4097},(_,i)=>255*(i<13?12.92*i/4096:1.055*(i/4096)**(1/2.4)-.055));
    const wrap=(x,n)=>Math.floor((x-Math.floor(x))*n);
    for(let y=0,j=0;y<h;y++){
      const v=v1-(y+.5)/h*dv;
      const row=tile&&wrap(-v*m.map.repeat.y,tile.height)*tile.width;
      for(let x=0;x<w;x++){
        const u=u0+(x+.5)/w*du;
        const s=.5+(u-origin.x)*a.x+(v-origin.y)*a.y,t=.5-(u-origin.x)*b.x-(v-origin.y)*b.y;
        const p=4*(Math.floor(t*art.height)*art.width+Math.floor(s*art.width));
        const f=s>=0&&s<1&&t>=0&&t<1?decal[p+3]/255:0;
        const q=tile&&4*(row+wrap(u*m.map.repeat.x,tile.width));
        for(let k=0;k<3;k++){
          let val=base[k]*(paint?linear[paint[q+k]]:1);
          if(f){
            const colour=plate?ink[k]+(.99-ink[k])*linear[decal[p]]:ink[k]*linear[decal[p+k]];
            val+=f*(colour-val);
          }
          out.data[j++]=srgb[Math.round(unit(val)*4096)];
        }
        out.data[j++]=255;
      }
    }
    ctx.putImageData(out,0,0);
    return {image:canvas,transform:[1/du,0,0,-1/dv,-u0/du,v1/dv]};
  }
  function primitives(o){
    const g=o.geometry, multi=Array.isArray(o.material);
    const {position,normal,color,uv}=g.attributes;
    if(!position?.count)return [];
    const count=g.index?.count??position.count;
    const groups=multi?g.groups:[{start:0,count}];
    const result=[];
    if(!geometry.has(g))geometry.set(g,{uv:new Map(),index:new Map()});
    const cache=geometry.get(g);
    for(const group of groups){
      const m=multi?o.material[group.materialIndex]:o.material;
      const start=Math.max(group.start,g.drawRange.start);
      const end=Math.min(count,group.start+group.count,g.drawRange.start+g.drawRange.count);
      const length=end-start-(end-start)%3;
      if(!m?.visible||length<3)continue;
      if(cache.position==null){
        const pos=new Float32Array(position.count*3);
        const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
        for(let i=0;i<pos.length;i++){
          const k=i%3;
          pos[i]=position.array[i]/1000;
          min[k]=Math.min(min[k],pos[i]);max[k]=Math.max(max[k],pos[i]);
        }
        cache.position=accessor(pos,3,{min,max});
        if(normal){
          const ns=new Float32Array(pos.length);
          for(let i=0;i<normal.count;i++){
            const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i),len=Math.sqrt(x*x+y*y+z*z);
            ns[i*3]=len?x/len:0;ns[i*3+1]=len?y/len:1;ns[i*3+2]=len?z/len:0;
          }
          cache.normal=accessor(ns,3);
        }
      }
      const attributes={POSITION:cache.position,NORMAL:cache.normal};
      if(m.vertexColors&&color){
        if(cache.color==null){
          const values=new Float32Array(color.count*color.itemSize);
          for(let i=0;i<color.count;i++)for(let k=0;k<color.itemSize;k++)
            values[i*color.itemSize+k]=unit(color.getComponent(i,k));
          cache.color=accessor(values,color.itemSize);
        }
        attributes.COLOR_0=cache.color;
      }
      const baked=panelMap(m,uv),map=baked||(uv&&m.map);
      if(map){
        if(!cache.uv.has(map)){
          const coords=new Float32Array(uv.count*2);
          let matrix=map.transform;
          if(!matrix){
            if(map.matrixAutoUpdate)map.updateMatrix();
            const e=map.matrix.elements;
            matrix=[e[0],e[1],e[3],e[4],e[6],e[7]];
          }
          const [a,b,d,f,x,y]=matrix;
          for(let i=0;i<uv.count;i++){
            const u=uv.getX(i),v=uv.getY(i),t=b*u+f*v+y;
            coords[2*i]=a*u+d*v+x;
            coords[2*i+1]=map.flipY?1-t:t;
          }
          cache.uv.set(map,accessor(coords,2));
        }
        attributes.TEXCOORD_0=cache.uv.get(map);
      }
      const primitive={attributes,material:material(m,map,baked)};
      if(g.index||start||length!==count){
        const key=start+':'+length;
        if(!cache.index.has(key)){
          const Type=position.count>=65535?Uint32Array:Uint16Array;
          const indices=new Type(length);
          if(g.index)indices.set(g.index.array.subarray(start,start+length));
          else for(let i=0;i<length;i++)indices[i]=start+i;
          cache.index.set(key,accessor(indices,1));
        }
        primitive.indices=cache.index.get(key);
      }
      result.push(primitive);
    }
    return result;
  }
  function visit(o){
    if(!o.visible)return;
    const children=o.children.map(visit).filter(v=>v!==undefined);
    const name=o.name||(o===root?'F32':o.isMesh?'Part '+(doc.meshes.length+1):'Assembly');
    const node={name};
    if(o.isMesh){
      const p=primitives(o);
      if(p.length)node.mesh=doc.meshes.push({name,primitives:p})-1;
    }
    if(children.length)node.children=children;
    if(!children.length&&node.mesh==null)return;
    if(o.matrixAutoUpdate)o.updateMatrix();
    const matrix=o.matrix.toArray();
    for(let i=12;i<=14;i++)matrix[i]/=1000;
    if(matrix.some((v,i)=>v!==(i%5===0?1:0)))node.matrix=matrix;
    return doc.nodes.push(node)-1;
  }
  const id=visit(root);
  if(id===undefined)throw new Error('No visible car to export. Open the car view first.');
  doc.scenes[0].nodes.push(id);
  await Promise.all(pending);
  doc.buffers.push({byteLength:size});
  const json=new TextEncoder().encode(JSON.stringify(doc)),blank=new Uint8Array(pad(json.length)).fill(32);
  const length=json.length+blank.length;
  const header=new Uint32Array([0x46546c67,2,28+length+size,length,0x4e4f534a]);
  return new Blob([header,json,blank,new Uint32Array([size,0x004e4942]),...parts],{type:'model/gltf-binary'});
}
