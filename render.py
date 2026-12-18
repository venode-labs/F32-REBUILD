from runner import *
import time
# Horizontal scale is set per composition. Coordinates are in the nose reference frame.
shots={
 'hero':(0,0,0,-43,9),'back':(0,0,3,43,10),'max':(5,0,3,40,13),'sprint':(2,0,0,-38,9),'heritage':(3,0,0,-143,10),
 'front':(0,1,1,-90,0,2440),'rear':(0,1,4,90,0,2440),'left':(0,1,2,0,0,5340),'right':(0,1,5,180,0,5340),'top':(0,1,6,0,89.999,5340),
 'light':(0,0,7,-55,8,1700,340,602,616),'wheel':(0,0,8,-18,6,2360,790,400,900),'sill':(0,0,2,-21,5,3290,1650,250,935),'tail':(0,0,9,58,8,1810,4400,808,656),'diffuser':(0,0,4,72,2,2920,4545,251,190),
 'exploded':(0,2,0,-36,25),'fr':(0,0,0,-137,12),'rl':(0,0,3,138,14),'badge':(0,0,1,-85,27,740,88,690,9),
 'graphite':(4,0,3,49,10),'reference':(1,0,0,-43,9),'maximum-front':(5,0,0,-46,10)
}
def render(pg,keys,quality=1):
 for name in keys:
  item=shots[name]
  w=round((2500 if name in ['hero','back','left','top','right','exploded'] else 1780)*quality);h=round(w*(.7 if name in ['front','rear'] else .5625))
  t=time.time()
  b=pg.evaluate('''([w,h,[n,t,k,a,b,d,x,y,z]])=>{
    M.prepare(0);M.theme(0);M.resize(w,h,1);wire=false;
    c=buildSet(n);assembly=t===2?.77:0;applyModel();
    let p=M.preset(k,[.90,.76]);p.a=a;p.b=b;
    if(x!=null){Object.assign(p,{x:x-2319,y,z,d,px:0,py:0})}
    else if(t===1)Object.assign(p,{x:0,y:k===6?680:695,z:0,d:d*h/w,px:0,py:0,ortho:true})
    else{p.d*=1.045;p.px*=.91;p.py*=.91}
    M.draw(p,t===0);return canvas.toDataURL('image/png').split(',')[1]
  }''',[w,h,item])
  Path(('renders/' if quality==1 else '/tmp/preview-')+name+'.png').write_bytes(base64.b64decode(b))
  print(name,round(time.time()-t,2),len(b))
if __name__=='__main__':
 pg,br=launch(940,640)
 render(pg,sys.argv[1:] or shots)
 br.close()
