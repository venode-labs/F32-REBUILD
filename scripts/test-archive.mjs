import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const modelData=JSON.parse(readFileSync('garage/models.json','utf8')), models=modelData.models;
assert(models.length>=60,'Broad catalogue coverage');
assert.equal(new Set(models.map(m=>m.uid)).size,models.length,'No duplicate models');
for (const series of ['1','2','3','4','5','6','7','8','X','i','Z','Classic'])assert(models.some(m=>m.series===series),'Missing '+series);
for(const m of models){
  assert(/^[a-f0-9]{32}$/.test(m.uid),m.title);
  assert.equal(m.embed,'https://sketchfab.com/models/'+m.uid+'/embed');
  assert(m.source.startsWith('https://sketchfab.com/'));
  assert(m.poster.startsWith('https://media.sketchfab.com/'));
  assert(m.thumbnail.startsWith('https://media.sketchfab.com/'));
  for(const key of ['title','author','licence','series','body','chassis'])assert(m[key],m.uid+': '+key);
  if(m.licence.startsWith('CC '))assert(m.licenceUrl?.startsWith('https://creativecommons.org/'));
}
assert.equal(models[0].uid,'bb7bb241118344e393164cd00fa7681a','Reference model is featured');
const manifest=JSON.parse(readFileSync('payload/manifest.json','utf8'));
for(const {path,parts,size,sha256} of manifest){const buf=Buffer.concat(parts.map(p=>readFileSync(p)));assert.equal(buf.length,size,path);assert.equal(createHash('sha256').update(buf).digest('hex'),sha256,path)}
for(const file of ['index.html','studio.html','F32-Widebody-Studio.html','legacy-studio.html','references.html','downloads.html','garage/app.js','garage/style.css','garage/models.json','garage/f32.webp','garage/inter.ttf','garage/inter-bold.ttf','garage/inter-licence.txt','Models/My-F32.glb','F32-Widebody-Studio.pdf','F32-Quote-Pack.pdf','F32-Parts-Calculator.html'])assert(existsSync('dist/'+file),'Missing route: '+file);
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
assert.equal(hash('dist/index.html'),hash('dist/studio.html'),'Homepage is the current F32 studio');
assert.equal(hash('dist/F32-Widebody-Studio.html'),hash('dist/studio.html'),'Studio file route matches homepage');
assert.equal(hash('dist/legacy-studio.html'),manifest[0].sha256,'Byte-exact legacy studio rollback route');
assert(readFileSync('dist/index.html','utf8').includes('data-tab="Build"'),'New Build panel in main studio');
assert.equal(hash('dist/garage/models.json'),hash('garage/models.json'));
console.log('PASS: '+models.length+' unique models, series coverage, references, credits, official embed URLs, original asset checksums and static routes.');
