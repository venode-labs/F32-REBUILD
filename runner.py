from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,sys,os,shutil
def launch(w=1440,h=880,touch=False):
 p=sync_playwright().start()
 br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM', shutil.which('chromium')),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'])
 pg=br.new_page(viewport=dict(width=w,height=h),has_touch=touch,is_mobile=touch)
 pg.on('pageerror',lambda e:print('ERROR',str(e)[:400]))
 pg.on('console',lambda m:print(m.type,m.text[:310]) if m.type in ('error','warning') else None)
 pg.goto((Path('dist/studio.html') if Path('dist/studio.html').exists() else Path('F32-Widebody-Studio.html')).absolute().as_uri(),wait_until='load')
 for i in range(900):
  if pg.evaluate('window.ready || window.failure'):break
  pg.wait_for_timeout(100)
 else:raise RuntimeError('Viewer load timed out')
 err=pg.evaluate('window.failure')
 if err: raise Exception(err[:850])
 return pg,br
if __name__=='__main__':
 pg,br=launch()
 print(pg.evaluate('Object.keys(M.car.parts)'))
 pg.screenshot(path='preview.png')
 br.close()
