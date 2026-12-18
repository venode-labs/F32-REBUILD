import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
const root = process.cwd();
const hash = b => createHash('sha256').update(b).digest('hex');
const path = p => { const r = resolve(root,p); if (!r.startsWith(root+sep)) throw Error('Invalid asset path'); return r; };
const manifest = JSON.parse(readFileSync('payload/manifest.json','utf8'));
for (const item of manifest) {
 const target=path(item.path);
 const current=existsSync(target)?readFileSync(target):null;
 if(current?.length===item.size && hash(current)===item.sha256) continue;
 const data=Buffer.concat(item.parts.map(p=>readFileSync(path(p))));
 if(data.length!==item.size||hash(data)!==item.sha256) throw Error('Asset integrity failure: '+item.path);
 mkdirSync(dirname(target),{recursive:true});writeFileSync(target,data);
}
console.log('Verified '+manifest.length+' reconstructed assets');
