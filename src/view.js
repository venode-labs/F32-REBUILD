let viewW=0,viewH=0,viewRAF=0,viewIdle=0,viewSpin=false,viewLast=0,viewFree=false;
const viewList=()=>E.views[mode || +ortho];
function viewResize(fast){
  const density=Math.min(devicePixelRatio||1,fast?1:2,Math.sqrt((fast?520000:3450000)/(viewW*viewH)));
  M.resize(viewW,viewH,density);
}
function viewDraw(fast){
  viewResize(fast);
  M.draw(pose,!fast&&!ortho);
}
function redraw(fast=false){
  if(!viewW||!pose)return;
  clearTimeout(viewIdle);
  if(!fast&&!viewSpin){
    cancelAnimationFrame(viewRAF);viewRAF=0;
    viewDraw(false);return;
  }
  if(!viewRAF)viewRAF=requestAnimationFrame(t=>{
    viewRAF=0;
    if(viewSpin){
      pose.a+=Math.min(80,t-viewLast)*.018;viewLast=t;
      viewFree=true;
    }
    viewDraw(true);
    if(viewSpin)redraw(true);
    else viewIdle=setTimeout(()=>redraw(),185);
  });
}
function viewRotate(value){
  viewSpin=value;viewLast=performance.now();
  const button=el('rotate');
  if(typeof icon==='function')button.innerHTML=icon(value?'pause':'play');
  button.setAttribute('aria-pressed',value);
  button.classList.toggle('iconOn',value);
  button.title=value?'Pause turntable':'Turntable';
  if(value)redraw(true);
}
function viewFit(fast=false){
  const stage=el('stage');
  viewW=Math.max(1,stage.clientWidth);viewH=Math.max(1,stage.clientHeight);
  viewResize(fast);
  const top=stage.querySelector('.legend').getBoundingClientRect().bottom-stage.getBoundingClientRect().top;
  const bottom=stage.getBoundingClientRect().bottom-stage.querySelector('.dock').getBoundingClientRect().top;
  const width=viewW<550?.94:.887,height=clamp(1-(top+bottom+18)/viewH,.42,.73);
  let p;
  if(!mode&&ortho){
    const [name,a,b]=viewList()[index],wide=assembly*2200;
    let w=4680+wide,h=1440+assembly*520,depth=2050+wide;
    if(name==='Front'||name==='Rear')w=depth;
    else if(name==='Top')h=depth;
    else if(name==='Oblique'){w=w*.79+depth*.62;h=h*.85+w*.54}
    p={a,b,x:0,y:690+assembly*150,z:0,d:Math.max(h/height,w*viewH/(width*viewW)),px:0,py:0,ortho:true};
  }else p=M.preset(index,[width,height]);
  p.py+=clamp((bottom-top)/viewH,-.14,.1);
  return p;
}
function frame(idx=index){
  if(viewSpin)viewRotate(false);
  const list=viewList();
  index=(idx%list.length+list.length)%list.length;
  el('camera').value=index;
  viewFree=false;pose=viewFit();redraw();
}
function viewButtons(){
  const stage=el('stage');
  stage.dataset.ref=mode?'1':'0';
  stage.classList.toggle('day',!mode&&theme===1);
  el('light').querySelector('span').textContent=['Studio','Daylight','Night'][theme];
  el('light').disabled=!!mode;
  for(const [id,on] of [['three',!mode&&!ortho],['two',!mode&&ortho],['mesh',!mode&&wire],['focus',document.body.classList.contains('focus')]]){
    el(id).classList.toggle('on',on);el(id).setAttribute('aria-pressed',on);
  }
}
function setMode(n){
  const previous=viewList()[index]?.[0];
  mode=n;viewRotate(false);M.prepare(n);
  viewButtons();
  const list=viewList();
  el('camera').replaceChildren(...list.map(([label],i)=>new Option(label,i)));
  syncStats();
  frame(n?0:Math.max(0,list.findIndex(([name])=>name===previous)));
}
function applyExplode(v){
  assembly=clamp(+v,0,1);explode(comparing?buildSet(1):c);
  if(mode)setMode(0);
  else{
    if(!viewFree)pose=viewFit(true);
    redraw(true);
  }
}
function viewPick(x,y){
  if(mode)return;
  const r=canvas.getBoundingClientRect(),nx=(x-r.left)*2/r.width-1,ny=1-(y-r.top)*2/r.height;
  const origin=new E.Vector(nx,ny,-1).unproject(M.camera);
  const direction=new E.Vector(nx,ny,1).unproject(M.camera).sub(origin).normalize();
  const hits=[],caster={ray:new E.Ray(origin,direction),near:0,far:Infinity};
  M.car.root.traverseVisible(m=>{if(m.isMesh)m.raycast(caster,hits)});
  const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
  if(!hit)return;
  const names=hit.object.userData.paintName;
  const panel=Array.isArray(names)?names[hit.face.materialIndex]:names;
  if(panel)pickPanel(panel);
}
function initView(){
  const stage=el('stage'),pointers=new Map();
  let tap=null;
  function zoom(factor){
    pose.d=clamp(pose.d*factor,mode?45:ortho?160:400,mode||ortho?32000:68000);
    viewFree=true;redraw(true);
  }
  function pan(dx,dy){
    pose.px=clamp(pose.px+2*dx/viewW,-6,6);
    pose.py=clamp(pose.py-2*dy/viewH,-6,6);
    viewFree=true;redraw(true);
  }
  function orbit(dx,dy){
    pose.a-=dx*250/viewW;pose.b=clamp(pose.b+dy*150/viewH,-89.99,89.99);
    viewFree=true;redraw(true);
  }
  el('camera').onchange=e=>frame(+e.target.value);
  el('prev').onclick=()=>frame(index-1);el('next').onclick=()=>frame(index+1);
  el('fit').onclick=()=>frame();
  el('out').onclick=()=>zoom(1.2);el('in').onclick=()=>zoom(1/1.2);
  el('rotate').onclick=()=>{viewRotate(!viewSpin);if(!viewSpin)redraw()};
  el('focus').onclick=()=>{document.body.classList.toggle('focus');viewButtons()};
  el('light').onclick=()=>{theme=(theme+1)%3;M.theme(theme);viewButtons();redraw()};
  el('mesh').onclick=()=>{wire=!wire;applyModel(comparing?buildSet(1):c);if(mode)setMode(0);else{viewButtons();redraw()}};
  for(const key of ['three','two'])el(key).onclick=()=>{
    const before=viewList()[index][0];
    ortho=key==='two';
    if(!mode)index=Math.max(0,viewList().findIndex(([s])=>s===before));
    if(ortho&&!mode&&index===0&&before!=='Oblique')index=2;
    setMode(0);
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.00145,-.34,.34)))};
  canvas.onpointerdown=e=>{
    if(e.button>2||pointers.size>=2)return;
    viewRotate(false);
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    tap=pointers.size===1&&!e.button&&!e.shiftKey?e:null;
  };
  const dist=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId);if(!last)return;
    if(tap&&dist(tap,e)<4)return;
    tap=null;
    const dx=e.clientX-last.clientX,dy=e.clientY-last.clientY;
    pointers.set(e.pointerId,e);
    if(pointers.size===2){
      const other=[...pointers.values()].find(p=>p!==e);
      zoom(Math.max(4,dist(last,other))/Math.max(4,dist(e,other)));pan(dx/2,dy/2);
    }else if(e.shiftKey||(e.buttons&6))pan(dx,dy);
    else orbit(dx,dy);
  };
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(tap&&e.type==='pointerup'&&dist(tap,e)<4)viewPick(e.clientX,e.clientY);
    tap=null;
    if(!pointers.size)redraw();
  };
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,24],ArrowDown:[0,-24]}[e.key];
    if(delta)(e.shiftKey?pan:orbit)(...delta);
    else if(e.key==='Home')frame();
    else if(['+','='].includes(e.key))zoom(.85);
    else if(e.key==='-')zoom(1/.85);
    else return;
    e.preventDefault();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!el('modal').open&&!el('rebuildDesk').open&&document.body.classList.contains('focus'))el('focus').click();
  });
  setMode(mode);stage.classList.add('ready');
  new ResizeObserver(()=>{
    if(stage.clientWidth===viewW&&stage.clientHeight===viewH)return;
    const old=viewH/viewW,framed=viewFit(true);
    if(!viewFree)pose=framed;
    else if(mode||ortho)pose.d*=viewH/viewW/old;
    redraw(true);
  }).observe(stage);
}
