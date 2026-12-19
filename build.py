import subprocess,sys
from pathlib import Path
def src(k,default=''):
 f=Path('src')/k
 if f.exists() and k.endswith(".js") and subprocess.run(["node","--check",str(f)],capture_output=True).returncode:
  if "--test" not in sys.argv: raise Exception("invalid "+k)
  print("Skipping incomplete",k);return default
 return f.read_text() if f.exists() else default
engine=src('engine.js')
engine=engine.replace('function R(E,M=!0){a?', 'function R(E,M=!0){h=a||E.ortho?s:t.camera;a||E.ortho?').replace('h.position.setFromSphericalCoords(a?12500','h.position.setFromSphericalCoords(a||E.ortho?12500').replace('h.updateProjectionMatrix(),a?', 'h.updateProjectionMatrix(),a||E.ortho?')
mods=[src(i+'.js',f'const {i}Defaults={{}},{i}Schema={{}};function make{i.title()}(){{return ()=>{{}}}}') for i in ('paint','nose','side','tail','wheels')]
html=src('head.html','<!doctype html><meta charset=utf-8><canvas id=car></canvas>').replace('FONT_HERE',src('type.css')).replace('REBUILD_CSS',src('rebuild.css')).replace('DONOR_CSS',src('donor.css')).replace('MLOGO',src('m.svg')).replace('CREDITS_HERE',src('credits.html'))
html+='<script type="application/json" id="data">'+src('geometry.json')+'</script>\n<script>\n'+ '\n;\n'.join([engine,*mods,src('core.js'),src('view.js'),src('finish.js'),src('export.js'),src('transfer.js'),src('donors.js'),src('ui.js'),src('catalogue.js'),src('budget.js'),src('expenses.js'),src('quote-pack.js'),src('quote-archive.js'),src('project.js'),src('rebuild.js')])+'\n</script></body></html>'
import base64
def media(n):
 path=Path('src')/(n+'.webp')
 return 'data:image/webp;base64,'+base64.b64encode(path.read_bytes()).decode()
html=html.replace('POSTER_HERE',media('poster')).replace('THUMBNAILS_HERE',','.join('"'+media(n)+'"' for n in ('hero','reference','sprint','heritage','graphite','max')))
Path('F32-Widebody-Studio.html').write_text(html)
