"""Produce the A3 landscape F32 studio edition.
Run 'python book.py' after rendering the PNG views to renders/.
Source paths are reused as vectors, without rasterising the drawings.
"""
from pathlib import Path
from io import BytesIO
import re, sys, os, functools
import fitz
from PIL import Image
import numpy as np
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from reportlab.lib.pagesizes import A3,landscape
from reportlab.lib.units import mm
from reportlab import rl_config
rl_config.useA85=0
HERE=Path(__file__).resolve().parent
os.chdir(HERE)
tmp=Path("tmp/pdfs");tmp.mkdir(parents=True,exist_ok=True)
draft='--draft' in sys.argv
src=fitz.open("src/drawing-source.pdf")
dst=tmp/"draft.pdf" if draft else Path("F32-Widebody-Studio.pdf")
fonts=Path('src/fonts')
for name,fp in {'reg':fonts/'inter/Inter_400Regular.ttf','bold':fonts/'inter/Inter_700Bold.ttf','mono':fonts/'dm-mono/DMMono_400Regular.ttf','draw':'src/fonts/DejaVuSansMono.ttf'}.items():
 fm.registerFont(TTFont(name,str(fp)))
W,H=landscape(A3); L=50; R=W-L
name="F32 widebody concept"; doc=canvas.Canvas(str(dst),pagesize=(W,H),pageCompression=1,pdfVersion=(1,6))
doc.setTitle(name);doc.setSubject("Alpine Wide  /  Exterior design and modelling specification");doc.setAuthor("F32 design study");doc.setCreator("F32 studio")
ink='#090C10'; white='#F7F8FA';muted='#B5C1CE';blue='#8BD2FF';line='#34414A';yellow='#FFDC52'; red='#FA6372'
def rect(x,y,w,h,col):
 doc.setFillColor(HexColor(col));doc.rect(x,H-y-h,w,h,fill=1,stroke=0)
def rule(x,y,x2,y2=None,col=line,w=.7):
 doc.setStrokeColor(HexColor(col));doc.setLineWidth(w);doc.line(x,H-y,x2,H-(y if y2==None else y2))
def txt(s,x,y,z=13,c=white,f='reg',a='left',k=0,mw=None):
 s=str(s); width=fm.stringWidth(s,f,z)+k*(len(s)-1)
 if mw is not None and width>mw+.2: print('WIDTH',s,width,mw)
 if a=='right': x-=width
 if a=='centre':x-=width*.5
 if x<5 or x+width>W-5: print('OUTSIDE',s,x,width)
 t=doc.beginText(x,H-y);t.setFillColor(HexColor(c));t.setFont(f,z);t.setCharSpace(k);t.textOut(s);doc.drawText(t)
 return x+width
def title(s,x,y,z=42,mw=None): return txt(s,x,y,z,white,'bold',k=-.048*z,mw=mw)
def label(s,x,y,c=blue,a='left',z=10.3): return txt(re.sub(r"\bMM\b","mm",s.upper()),x,y,z,c,'mono',a,k=.85)
def para(s,x,y,w,z=15,c=muted,lead=None):
 lead=lead or 1.43*z;row=''
 for word in s.split():
  cand=(row+" "+word).strip()
  if row and fm.stringWidth(cand,'reg',z)>w:
   txt(row,x,y,z,c);y+=lead; row=word
  else:row=cand
 txt(row,x,y,z,c);return y
def link(txtval,url,x,y,z=12):
 end=txt(txtval,x,y,z,blue)
 doc.linkURL(url,(x,H-y-3,end,H-y+z),relative=0,thickness=0)
 rule(x,y+3,end,col='#5486A6',w=.6);return end
def pgref(pno,s,x,y):
 end=label(s,x,y); doc.linkRect('',f'p{pno}',(x,H-y-3,end,H-y+12),relative=0,thickness=0)
def draw_path(d,dx,dy,scale=1):
 doc.saveState();doc.setLineCap(1);doc.setLineJoin(1)
 doc.setLineWidth(max(.26,(d['width'] or .1)*scale))
 if d['dashes'] and d['dashes']!='[] 0':doc.setDash([float(u)*scale for u in re.findall('[0-9.]+',d['dashes'].split(']')[0])])
 stroke,fill=d['color'],d['fill']
 if stroke:doc.setStrokeColorRGB(*stroke)
 if fill:doc.setFillColorRGB(*fill)
 path=doc.beginPath();last=None
 def pt(p):return p[0]*scale+dx,H-(p[1]*scale+dy)
 for item in d['items']:
  typ=item[0]
  if typ!='l' and typ!='c':raise Exception(typ)
  if last!=item[1]: path.moveTo(*pt(item[1]))
  if typ=='l':path.lineTo(*pt(item[2]))
  else:path.curveTo(*pt(item[2]),*pt(item[3]),*pt(item[4]))
  last=item[-1]
 if d['closePath']:path.close()
 doc.drawPath(path,stroke=int(bool(stroke)),fill=int(bool(fill)))
 doc.restoreState()
@functools.lru_cache(None)
def paths(page):return src[page-1].get_drawings()
def logo(x=R,y=815,w=64):
 sc=w/70.016
 for d in paths(2)[-4:]:draw_path(d,x-796.53546*sc,y-1153.418*sc,sc)
def vec(page,x,y):
 orig=src[page-1];isarch=page in (9,10)
 dx=x-(315.21 if isarch else 64.4 if page in (2,6) else 76.1 if page==8 else 79.8)
 dy=y-(668 if isarch else 665 if page in (2,6) else 674 if page==8 else 671)
 for d in paths(page)[6 if isarch else 4:-12]: draw_path(d,dx,dy)
 for b in orig.get_text("dict",flags=0)['blocks']:
  for l in b["lines"]:
   for s in l["spans"]:
    px,py=s["origin"]; st=s['text'].strip()
    if py<661 or py>1097 or (isarch and px<295) or (page in (3,5) and py>927) or (page==8 and py>1000):continue
    col='#%06x'%s['color']
    txt(st,px+dx,py+dy,s["size"],col,'draw')
@functools.lru_cache(None)
def fade(w,h,top,right,bot,left):
 x=np.arange(w); y=np.arange(h).reshape(-1,1); a=np.ones((h,w),dtype=np.float32)
 for t,s in [(y,top),(w-1-x,right),(h-1-y,bot),(x,left)]:
  if s:
   u=np.clip(t/s,0,1)
   a*=u*u*(3-2*u)
 buf=np.empty((h,w,4),dtype=np.uint8);buf[:,:,:3]=[9,12,16];buf[:,:,3]=np.round(255*(1-a)).astype('uint8')
 return ImageReader(Image.fromarray(buf))
def overlay(x,y,w,h,edges):
 if any(edges):doc.drawImage(fade(round(w),round(h),*edges),x,H-y-h,w,h,mask='auto')
def image(id,x,y,w,h,edge=(50,55,60,55),zoom=1,offx=0,offy=0,contain=False):
 path=Path('renders')/(id+'.png')
 if id in ('fr','rl','heritage') and (tmp/path.name).exists() and (tmp/path.name).stat().st_mtime>path.stat().st_mtime: path=tmp/path.name
 if id in ('section9','section10'):
  pg=int(id[7:]);xref,smask=src[pg-1].get_images()[0][:2]
  pix=fitz.Pixmap(fitz.Pixmap(src,xref),fitz.Pixmap(src,smask))
  raw=ImageReader(BytesIO(pix.tobytes('png')))
 elif path.exists():
  # Use full-pixel 4:4:4 JPEG streams only for RGB renders, leaving the linework vector.
  stream=BytesIO()
  with Image.open(path) as rgb:
   rgb.convert('RGB').save(stream,format='JPEG',quality=97,subsampling=0)
  stream.seek(0);raw=ImageReader(stream)
 elif draft:rect(x,y,w,h,'#2A303A');overlay(x,y,w,h,edge);return
 else:raise FileNotFoundError(path)
 rw,rh=raw.getSize(); r=(min if contain else max)(w/rw,h/rh)*zoom
 iw=rw*r;ih=rh*r
 doc.saveState();clip=doc.beginPath();clip.rect(x,H-y-h,w,h);doc.clipPath(clip,stroke=0)
 doc.drawImage(raw,x+(w-iw)/2+offx,H-y-(h+ih)/2-offy,iw,ih,mask='auto')
 doc.restoreState();overlay(x,y,w,h,edge)
def start(n,ttl,cat='',head=True):
 global num
 num=n;doc.bookmarkPage(f'p{n}');doc.addOutlineEntry(f'{n:02d}   {ttl}',f'p{n}',0)
 rect(0,0,W,H,ink)
 if head:
  txt(name,L,46,13.5,white,'bold',k=-.39)
  label(cat,R-70,46,muted,'right')
  rule(R-49,36,R-49,47,'#6B7983')
  txt(f'{n:02d}',R,46,12,white,'mono','right')
  rule(L,65,R)
  title(ttl,L,126,45)
def bottom(scale=None):
 rule(L,775,R)
 if scale:
  rule(L,807,L+50*mm,col=muted,w=.8)
  for i in range(6):
   x=L+10*mm*i; r=4.3 if i in (0,5) else 2.3
   rule(x,807-r,x,807+r,muted,.8)
  label('50 mm',L+50*mm+12,810,white,z=9.4)
  label('A3   /   PRINT AT 100%',283,810,muted,z=9.4)
  label('2D   /   '+scale+'   /   mm',R-102,810,muted,'right',9.4)
 else:
  label('F32   /   COUPÉ',L,810,muted,z=10)
  label('Alpine Wide' if num!=13 else 'Exterior studies',R-102,810,muted,'right',10)
 logo();doc.showPage()
def hero(back=False):
 pg=14 if back else 1
 start(pg,'Rear three-quarter' if back else name,head=False)
 image('back' if back else 'hero',0,77,W,700,(103,0,107,0))
 if back:
  title('Alpine Wide',L,110,60)
  label('REAR THREE-QUARTER',R,104,muted,'right')
  txt(name,L,796,17,white,'bold',k=-.55)
 else:
  end=title('F32',L-4,146,124)
  title('widebody concept',end+20,146,49)
  label('ALPINE WIDE',R,142,white,'right',12)
  label('EXTERIOR DESIGN     /     MODELLING SPECIFICATION',L,795,muted,z=10.7)
 logo(y=809,w=88);doc.showPage()
def endview(rear=False):
 n=6 if rear else 2
 start(n,'Rear elevation' if rear else 'Front elevation','Exterior')
 id='rear' if rear else 'front'
 image(id,0,212,502,357,(49,39,48,40))
 label('3D   /   ALPINE WIDE',L,172)
 label('2D   /   REFERENCE ELEVATION',510,172)
 label('1:10',R,172,muted,'right')
 vec(n,495,198)
 rule(L,641,R)
 for i,(title1,body) in enumerate([
  ('Tail lights','Smoked lenses frame the red light bars. The black and white boot emblem sits on the centreline.'),
  ('Rear quarter','The rear arches add 72.5 mm on each side. The bumper returns follow the wider quarters.'),
  ('Lower bumper','Two pairs of round exhaust tips sit either side of the carbon diffuser.')] if rear else [
  ('Headlamps','Yellow daytime running lights frame the black grille. The bonnet emblem is black and white.'),
  ('Front guards','The front arches add 47.5 mm on each side. The target span across both crowns is 1,920 mm.'),
  ('Lower bumper','The carbon splitter projects past the nose. The 4,638 mm body reference excludes the extension.')]):
  x=L+372*i;label(title1,x,675)
  para(body,x,703,329,14.2,white)
 bottom('1:10')
def profile(n):
 top=n==8;left=n==3
 start(n,{3:'Left profile',5:'Right profile',8:'Roof plan'}[n],'Exterior')
 # Two matching projections with a registration gap for the centreline markers.
 image({3:'left',5:'right',8:'top'}[n],32 if top else 0,132,736 if top else 790,304 if top else 323,(14,41,14,41) if top else (40,48,40,48))
 vec(n,50,440 if top else 483)
 label('2D' if top else '2D   /   1:20',L,451 if top else 474)
 label('3D',L,165)
 x=801
 note,head,value,body,subbody,ttl,ref,pg={
 3:('FRONT GUARD','Front crown','+47.5','Carry the flare into the vent behind the wheel. Taper the lower edge into the sill without breaking the door shut line.','Keep the black M Performance graphic parallel to the skirt extension. Check the door clears the new lower edge.','Side trim','SECTION A-A   /   09',9),
 5:('REAR QUARTER','Rear crown','+72.5','Blend the rear shoulder into the bumper return. Keep the fuel flap flush and check its full opening arc.','Follow the sill graphic back to the rear wheel. Check the inner return against the tyre at full compression.','Lower return','SECTION B-B   /   10',10),
 8:('DISTANCE BETWEEN AXLES','Wheelbase','2,810','Set the front axle 787 mm behind the reference nose. The rear axle sits 3,597 mm behind the same datum.','The rear crowns sit 25 mm further out on each side than the front crowns. Measure both sides from the vehicle centreline.','Crown spacing','ARCH SECTIONS   /   09-10',9)
 }[n]
 label(note,x,212)
 end=title(value,x-3,283,65)
 txt('mm' if top else 'mm per side',end+13,282,16,muted,'reg',mw=136)
 para(body,x,329,318,16.2,white)
 if top:
  rule(x,459,R)
  label(ttl,x,497)
  para(subbody,x,531,320,16.2,white)
 else:
  image('hero' if left else 'rl',765,424,413,211,(24,24,28,24))
  para(subbody,x,652,329,14.3,muted)
 pgref(pg,ref,x,739)
 bottom('1:20')
def detail(rear=False):
 n=7 if rear else 4
 start(n,'Rear details' if rear else 'Front details','Finish study')
 shots=[('tail','Smoked lenses','Red light bars and a carbon boot lip'),('diffuser','Carbon diffuser','Quad outlets with chrome tips'),('sill','M Performance','Black sill graphic and skirt extension')] if rear else [('wheel','G80-style wheels','Black 19-inch cross-spokes with blue calipers'),('light','Headlamps','Yellow daytime running lights'),('badge','Monochrome emblems','Bonnet, boot and all four centre caps')]
 for i, (id,t,b) in enumerate(shots):
  if not i:
   x=L; y=693
   image(id,0,145,643,530,(62,66,75,0))
  else:
   x=685; y=392+311*(i-1)
   if id=='sill':
    image(id,643,138+311*(i-1),W-643,241,(51,0,51,62),zoom=2.1,offx=-(W-643)*.55,offy=-15)
   else:
    image(id,643,138+311*(i-1),W-643,241,(40,0,51,62))
  label('0'+str(i+1),x,y,red if rear else yellow,z=11)
  title(t,x+39,y,24 if i else 29)
  txt(b,x+39,y+27,15,muted)
 bottom()
def section(rear=False):
 n=10 if rear else 9; let='B-B' if rear else 'A-A'
 start(n,'Rear quarter' if rear else 'Front guard','Arch sections')
 label('SECTION   /   '+let,R,121,blue,'right',12)
 image('section'+str(n),39,176,420,420,(0,0,0,0))
 label('3D   /   CUTAWAY',L,178)
 label('2D   /   SECTION '+let,473,178)
 label('1:5',905,178,muted,'right')
 vec(n,475,206)
 # Narrow right-hand column for the arch specification
 rule(941,171,941,614)
 x=966
 label('CROWN OFFSET',x,223)
 title('+72.5' if rear else '+47.5',x-2,283,52)
 txt('mm per side',x,311,15,muted)
 label('TARGET SPAN',x,381)
 title('1,970' if rear else '1,920',x-1,425,35)
 txt('mm across crowns',x,453,15,muted)
 label('AXLE STATION',x,529)
 txt('X = 3,597 mm' if rear else 'X = 787 mm',x,560,17,white,'mono')
 rule(L,652,R)
 for i,(a,b) in enumerate([('Surface transition','Blend the upper quarter into the original shoulder and keep a clean return at the bumper.' if rear else 'Blend the outer skin into the vent and bumper. Check the liner attachment behind the new lip.'),('Trial fit','Check the inner wheelhouse and bumper return through suspension travel. Confirm fuel flap clearance.' if rear else 'Check the tyre shoulder against the liner and return at both steering locks through suspension travel.'),('Section key','The blue line marks the reference profile. Only the dimensioned crown offset is a design target.')]):
  x=L+371*i;label(a,x,680);para(b,x,707,339,13.7,white)
 bottom('1:5')
def exploded():
 start(11,'Exploded assembly','Body and trim')
 image('exploded',0,139,810,455,(47,78,46,35))
 x=827
 label('3D   /   PANEL GROUPS',x,191)
 para('The separated panels show how the guards, doors, bumpers and wheels relate to the shell. The gaps are exaggerated.',x,231,307,15.7,white)
 label('TRIAL ASSEMBLY',x,386)
 para('Set the centreline and axle stations on the repaired body. Check the panel gaps, mounts and return edges on both sides before cutting.',x,425,303,15.7,white)
 rule(L,584,R)
 label('FACTORY REFERENCE    /    F32 COUPÉ',L,617)
 for j,(size,ttl) in enumerate([('4,638','Body length'),('2,810','Wheelbase'),('1,362','Height'),('1,825','Body width'),('2,017','Including mirrors')]):
  x=L+j*222
  r=title(size,x,670,34)
  txt('mm',r+10,669,13.5,muted)
  txt(ttl,x,698,14.3,white)
 link('BMW Group, The new BMW 4 Series Coupé, June 2013, dimension drawing, p. 36','https://www.press.bmwgroup.com/global/article/attachment/T0142634EN/256334#page=36',L,749,11.7)
 pgref(12,'MODELLING SPECIFICATION   /   12',882,748)
 bottom()
def table(x,y,w,rows,ratios,dy=26,z=13.6,emph=()):
 for i,row in enumerate(rows):
  ty=y+dy*i
  if i>0: rule(x,ty-dy+.29*dy+2,x+w,col='#303943',w=.5)
  if i in emph:rect(x,ty-dy*.6,1.8,dy*.54,blue)
  for j,(s,q) in enumerate(zip(row,ratios)):
   tx=x+q*w; a='right' if j else 'left'
   if i==0:label(s,tx,ty,muted,a,9.6)
   else:txt(s,tx+(8 if i in emph and j==0 else 0),ty,z,blue if i in emph else white,'mono' if j else 'reg',a)
def spec():
 start(12,'Engineering modelling specification','Alpine Wide   /   mm')
 x=638
 label('AXLE GEOMETRY   /   MODEL INPUTS AND TARGETS',L,171)
 table(L,205,515,[
 ('Parameter','Front  /  A-A','Rear  /  B-B'),
 ('Axle centre X, Y','787, 337','3,597, 337'),
 ('Tyre width × radius','260 × 337','286 × 337'),
 ('Rim diameter','19 in','19 in'),
 ('Track between tyre centres','1,640','1,664'),
 ('Tyre centre Z','±820','±832'),
 ('Crown offset per side, d','+47.5','+72.5'),
 ('Half-span to crown, h','960','985'),
 ('Target crown span, W','1,920','1,970'),
 ('Maximum offset per side','+125','+155'),
 ('Maximum target span','2,075','2,135')
 ],[0,.737,1],24.8,13.6,(6,8))
 label('BODY COORDINATES',x,171)
 para('The origin is at ground level below the centre of the reference nose. X runs aft, Y upwards and Z to the vehicle’s left. The body sits 9 mm lower than the reference stance.',x,201,489,13.6,white)
 txt('h = 912.5 + d       W = 2h',x,278,15.3,blue,'mono')
 para('These targets start from the 1,825 mm body width. They exclude the mirrors, added arch trim and external hardware.',x,304,489,13.6,muted)
 label('LONGITUDINAL BLEND',x,364)
 # The curve is dimensionless. X here denotes distance from the local axle.
 xx=x+21; yy=442; width=184
 rule(xx,yy,xx+width,col=muted);rule(xx,yy,xx,yy-52,muted)
 rule(xx+175/850*width,yy,xx+175/850*width,yy-52,line)
 for i in range(101):
  v=i/100; f=max(0,min(1,(850*v-175)/675)); q=(xx+v*width,yy-(1-f*f*(3-2*f))*48)
  if i:rule(*prev,*q,blue,1.55)
  prev=q
 for val in (0,175,850):txt(str(val),xx+val/850*width,yy+16,10.8,muted,'mono','centre')
 txt('1',xx-13,yy-45,10.8,muted,'mono')
 txt('0',xx-13,yy+3,10.8,muted,'mono')
 para('The base arch profile holds its full offset within 175 mm of each axle. A cubic curve tapers it to zero at 850 mm. Separate vertex weights control each axle.',x+230,392,266,12.8,white,17.6)
 rule(L,480,R)
 label('TRIM AND AERO   /   STUDIO SETTINGS',L,510)
 table(L,540,515,[('Component','Setting','Value'),
  ('Carbon front splitter','Extension','65'),
  ('Satin black skirts','Projection / drop','42 / 22'),
  ('Carbon boot lip','Rise','32'),
  ('Rear diffuser','Fin depth','70'),
  ('Quad round tips','Diameter / extension','94 / 38'),
  ('Exhaust pair centres','From centreline','±307')],[0,.755,1],25.5,13.1)
 label('MODEL LIMITS AND FIT CHECKS',x,510)
 para('The 3D body uses a modified F82 mesh as an approximate F32 reference. The original 2D outlines and cutaways show design intent. Trim and wheel details can differ from the renders.',x,540,490,13.6,white)
 para('Verify both axle positions, wheel travel, steering clearance, panel gaps and the fuel flap on the vehicle. The model does not specify material thickness, mounts, tolerances or fasteners.',x,620,490,13.6,white)
 rule(L,711,R)
 urls=[lk['uri'] for lk in src[11].get_links() if 'uri' in lk]
 a=txt('Adapted from ',L,738,12.2,muted)
 a=link('BMW M4 f82',urls[0],a,738,12.2)
 a=txt(' by ',a,738,12.2,muted)
 a=link('Black Snow',urls[1],a,738,12.2)
 a=txt(' under ',a,738,12.2,muted)
 a=link('CC BY 4.0',urls[2],a,738,12.2)
 txt('. The model was rescaled, widened and refinished with new wheels, lighting and trim.',a,738,12.2,muted)
 label('NOT FOR FABRICATION',R,738,blue,'right',10.1)
 bottom()
def builds():
 start(13,'Width and finish studies','Studio presets')
 label('CROWN OFFSETS PER SIDE   /   mm',R,120,muted,'right')
 designs=[
   ('reference','My F32',0,0,'Gloss white, reference width'),
   ('heritage','Heritage',31,50,'Deep green, bronze split spokes'),
   ('fr','Alpine Wide',47.5,72.5,'Gloss white, carbon aero'),
   ('sprint','Sprint',62,88,'Metallic blue, ducktail spoiler'),
   ('graphite','Graphite',82,114,'Satin grey, moulded arches'),
   ('max','Maximum',125,155,'Red, riveted arches, 1,700 mm wing')
 ]
 for i,(pic,ttl,f,b,descr) in enumerate(designs):
  x=L+371.7*(i%3);y=148+283*(i//3)
  image(pic,x-13,y,373,194,(17,13,18,13))
  title(ttl,x,y+221,22)
  label('+'+str(f)+'  /  +'+str(b) if i else '0  /  0',x+343,y+219,blue,'right',10.5)
  txt(descr,x,y+245,13.4,muted)
 rule(L,706,R)
 txt('Offsets are shown front / rear. The Maximum preset targets 2,075 mm across the front crowns and 2,135 mm across the rear, before arch trim.',L,742,14.1,white,mw=R-L)
 bottom()
if __name__=='__main__':
 hero();endview();profile(3);detail();profile(5);endview(True);detail(True);profile(8);section();section(True);exploded();spec();builds();hero(True)
 doc.save()
 with fitz.open(dst) as result:
  assert len(result)==14 and all(p.rect.width>p.rect.height for p in result)
  pages=[p.get_text() for p in result]
  assert all('428i' not in s.lower() for s in pages)
  assert len(result.get_toc())==14
  print(dst,dst.stat().st_size,'bytes',len(pages),'pages',sum(len(p.get_links()) for p in result),'links')
  for index,expected in {2:[50],3:[50,140.5,231.9],5:[50,140.5,231.9],6:[50],8:[50],9:[50,9.5],10:[50,14.5]}.items():
   paths_seen=result[index-1].get_drawings()
   widths=[obj['rect'].width/mm for obj in paths_seen if obj['rect'].height<.01]
   assert all(min(abs(k-exp) for k in widths)<.015 for exp in expected)
   if index in (2,6):
    witness=[d['rect'].x0/mm for d in paths_seen if d['rect'].width<.01 and d['rect'].height>100]
    assert min(abs(abs(u-v)-201.7) for u in witness for v in witness)<.015
  assert all(abs(p.rect.width-420*mm)<.01 and abs(p.rect.height-297*mm)<.01 for p in result)
  print('Checked A3 sheets, 50 mm calibration marks and 1:5, 1:10 and 1:20 dimensions.')
