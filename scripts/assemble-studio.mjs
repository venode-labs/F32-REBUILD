import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
// Rebuild the self-contained F32 studio directly from tracked source modules.
// The restored legacy HTML is kept byte-exact as a separate rollback route.
export function assembleStudio(){
 const src=f=>readFileSync('src/'+f,'utf8').replace(/\r\n/g,'\n');
 let engine=src('engine.js').replace('function R(E,M=!0){a?', 'function R(E,M=!0){h=a||E.ortho?s:t.camera;a||E.ortho?').replace('h.position.setFromSphericalCoords(a?12500','h.position.setFromSphericalCoords(a||E.ortho?12500').replace('h.updateProjectionMatrix(),a?', 'h.updateProjectionMatrix(),a||E.ortho?');
 const modules=['paint','nose','side','tail','wheels','core','view','finish','export','transfer','donors','ui','catalogue','budget','expenses','quote-pack','quote-archive','project','rebuild'];
 let html=src('head.html').replace('FONT_HERE',()=>src('type.css')).replace('REBUILD_CSS',()=>src('rebuild.css')).replace('DONOR_CSS',()=>src('donor.css')).replace('MLOGO',()=>src('m.svg')).replace('CREDITS_HERE',()=>src('credits.html'));
 const media=n=>'data:image/webp;base64,'+readFileSync('src/'+n+'.webp').toString('base64');
 html=html.replace('POSTER_HERE',media('poster'));
 const js=[engine,...modules.map(n=>src(n+'.js'))].join('\n;\n').replace('THUMBNAILS_HERE', ['hero','reference','sprint','heritage','graphite','max'].map(n=>JSON.stringify(media(n))).join(','));
 new Script(js,{filename:'F32-studio-inline.js'});
 return html+'<script type="application/json" id="data">'+src('geometry.json')+'</script>\n<script>\n'+js+'\n</script></body></html>';
}
