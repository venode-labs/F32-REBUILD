from runner import *
import json,struct
pg,br=launch(740,500)
path=Path("Models");path.mkdir(exist_ok=True)
for i in [0,5,1,2,3,4]:
  cfg=pg.evaluate('i=>({edition:3,build:buildSet(i)})',i)
  name=['Alpine-Wide','My-F32','Sprint','Heritage','Graphite','Maximum'][i]
  (path/(name+'.json')).write_text(json.dumps(cfg,indent=2))
  if i in [0,1,5]:
   with pg.expect_download(timeout=120000) as ev:
    pg.evaluate("""async i=>{c=buildSet(i);applyModel();const data=await exportModel(M,c);downloadBlob(data,'F32.glb')}""",i)
   f=path/(name+'.glb');ev.value.save_as(str(f))
   d=f.read_bytes();header=struct.unpack_from('<5I',d)
   assert header[:3]==(0x46546c67,2,len(d))
   doc=json.loads(d[20:20+header[3]]); print(name,len(doc['meshes']),len(doc['materials']))
br.close()
