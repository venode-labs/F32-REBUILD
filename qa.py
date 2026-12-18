from runner import *
import json,struct
from tempfile import TemporaryDirectory
from PIL import Image
pg,br=launch(880,575)
pg.evaluate("()=>{el('film').children[0].click();openTab('Parts')}")
errors=[]
pg.on('pageerror',lambda e:errors.append(str(e)))
pg.set_default_timeout(65000)
print('Loaded',pg.evaluate("({build:c.look,canvas:[canvas.width,canvas.height],presets:sets.map((s,i)=>readBuild({edition:3,build:buildSet(i)}).look)})"))
print('document',pg.evaluate('''()=>[...document.querySelectorAll('#edit, #film, .dock, #stage, aside,body')].map(x=>[x.id||x.tagName,x.clientWidth,x.scrollWidth])'''))
print('exercising edits')
pg.evaluate('''()=>{
 const set=(k,v)=>{let t=el(k);t.value=v;t.dispatchEvent(new Event(t.type==="range"?"input":"change"))}
 set('opt-part3',0);if(M.car.parts['Left guard'].visible)throw Error('remove guard');set('opt-part3',1);
 set("opt-fw",89.5); if(c.fw!==89.5)throw Error("front")
 el("undo").click();if(c.fw!==47.5)throw Error("undo");el("redo").click()
 openTab("Paint");set("coat-panel",8);set("coat-style",2)
 if(c.paints['Left door'].finish!==2)throw Error("finish")
 openTab("Decals");set("coat-style",3)
 if(c.decals['Left door'].style!==3)throw Error("decal")
}''')
print('edits processed',pg.evaluate('[c.fw,c.paints,c.decals]'))
with TemporaryDirectory() as td:
 dest=Path(td)
 def export(id):
  with pg.expect_download(timeout=90000) as ev: pg.evaluate('id=>{el("save").click();el(id).click()}',id)
  f=ev.value;target=dest/f.suggested_filename;f.save_as(str(target));print('Download',target.name,target.stat().st_size)
  return target
 j=export('json');raw=json.loads(j.read_text())['build']
 pg.evaluate("()=>el('reset').click()")
 pg.set_input_files('#file',str(j))
 for attempt in range(50):
  if pg.evaluate('c.fw===89.5'):break
  pg.wait_for_timeout(100)
 assert pg.evaluate('c')==raw
 print('reopened identical JSON including paint and graphic')
 sheet=export('csv');assert '89.5' in sheet.read_text()
 model=export('glb');d=model.read_bytes();head=struct.unpack_from('<5I',d)
 assert head[0]==0x46546c67 and head[1]==2 and head[2]==len(d)
 doc=json.loads(d[20:20+head[3]]);print('GLB',len(doc['meshes']),'meshes',len(doc['materials']),'materials')
 assert len(doc['meshes'])>100 and len(doc['nodes'])>0 and len(doc['buffers'])==1
 assert all(a.get('byteOffset',0)+a['byteLength']<=doc['buffers'][0]['byteLength'] for a in doc['bufferViews'])
 png=export('png');im=Image.open(png);im.verify();print('PNG resolution',im.size)
 print(pg.evaluate('''()=>{const out=[];for(let k of ['two','mesh','three','mesh','compare','compare']){el(k).click();out.push([k,ortho,wire,comparing])}return out}'''))
 print('WebGL error code',pg.evaluate('M.renderer.getContext().getError()'))
 print('Page errors',errors);assert not errors
br.close()
