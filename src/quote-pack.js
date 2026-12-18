// One document body for both the offline copy and the studio's print action.
const quotePackCSS = `
#f32-rfq{color-scheme:light;color:#18222c;background:white;overflow-wrap:anywhere;font:10pt/1.4 Arial,Helvetica,sans-serif;letter-spacing:normal;font-variant-numeric:tabular-nums}
#f32-rfq *{box-sizing:border-box}
#f32-rfq :is(p,h1,h2,h3,figure,dl,dd){display:block;margin:0;padding:0;font:inherit;letter-spacing:inherit}
#f32-rfq a{color:#125580;text-underline-offset:2px}
#f32-rfq .rf-mast{display:flex;align-items:center;gap:4mm;border-bottom:2px solid #162330;padding-bottom:3mm;margin-bottom:6mm}
#f32-rfq .rf-mast b{font:bold italic 17pt/1 Arial;letter-spacing:-.07em;border-left:3mm solid #e0aa18;padding-left:2mm}
#f32-rfq :is(.rf-tag,dt,th,figcaption){font:bold 7.7pt/1.4 Arial;letter-spacing:.09em;text-transform:uppercase;color:#495966}
#f32-rfq .rf-ref{margin-left:auto;text-align:right;font-size:9pt}
#f32-rfq h1{font:bold 29pt/1.08 Arial;letter-spacing:-.046em;margin-bottom:1.5mm}
#f32-rfq .rf-vehicle{font-size:13pt;color:#465462}
#f32-rfq .rf-pair{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm;break-inside:avoid}
#f32-rfq .rf-pair>div{border-top:1px solid #b2bdc6;padding-top:2mm;white-space:pre-line}
#f32-rfq dd{margin-top:1mm;font-weight:bold}
#f32-rfq img{display:block;width:100%;height:auto;max-height:60mm;object-fit:contain}
#f32-rfq figcaption{margin:1.6mm 0 .5mm}
#f32-rfq .rf-small{font-size:8pt;color:#505f6b}
#f32-rfq .rf-budget{margin:5mm 0;display:grid;grid-template-columns:2fr 1fr 1fr;padding:3mm 0;border-block:1.5px solid #1a2a34;break-inside:avoid}
#f32-rfq .rf-budget>div+div{border-left:1px solid #bac6ce;padding-left:4mm}
#f32-rfq .rf-budget dd{font:bold 18pt/1.1 Arial;letter-spacing:-.03em}
#f32-rfq .rf-hold{color:#85480d}
#f32-rfq h2{font:bold 18pt/1.2 Arial;letter-spacing:-.035em;border-top:2px solid #162330;padding-top:3mm;margin:7mm 0 2mm;break-after:avoid}
#f32-rfq h3{font:bold 12pt/1.2 Arial;letter-spacing:-.02em;margin:4.5mm 0 1.5mm;break-after:avoid}
#f32-rfq .rf-prose{white-space:pre-line;orphans:3;widows:3}
#f32-rfq .rf-brief{border-left:1mm solid #e0aa18;margin:5mm 0 0;padding-left:4mm;break-inside:avoid}
#f32-rfq .rf-brief p+p{margin-top:2mm}
#f32-rfq table{border-collapse:collapse;width:100%;table-layout:fixed;text-align:left;font-size:9pt;line-height:1.32;margin-top:3mm}
#f32-rfq thead{display:table-header-group}
#f32-rfq tr{break-inside:avoid}
#f32-rfq :is(td,th){border-bottom:1px solid #c8d1d7;padding:2mm;vertical-align:top;text-align:left}
#f32-rfq th{border-block:1px solid #7f919e;background:#f1f4f6;padding-block:2mm}
#f32-rfq :is(th,td):first-child{padding-left:0}
#f32-rfq :is(th,td):last-child{padding-right:0}
#f32-rfq :is(.rf-parts th,.rf-parts td):nth-child(n+3){text-align:right}
#f32-rfq .rf-parts th:nth-child(1){width:41%}
#f32-rfq .rf-parts th:nth-child(2){width:22%}
#f32-rfq .rf-parts th:nth-child(3){width:7%}
#f32-rfq td small{display:block;margin-top:.7mm;color:#4c5c68;font-size:8.4pt;white-space:pre-line}
#f32-rfq .rf-parts,#f32-rfq .rf-parts tr:last-child{break-after:avoid}
#f32-rfq .rf-sum{break-before:avoid;break-inside:avoid;text-align:right;padding:3mm 0;border-top:2px solid #18222c}
#f32-rfq .rf-sum strong{font-size:14pt;padding-left:3mm}
#f32-rfq .rf-spec td{padding-block:1.1mm}
#f32-rfq .rf-spec :is(td,th):first-child{width:16%}
#f32-rfq .rf-spec :is(td,th):nth-child(4){border-left:1px solid #c8d1d7}
#f32-rfq .rf-spec :is(td:nth-child(3),td:nth-child(5)){font-weight:bold}
#f32-rfq .rf-lead{break-after:avoid}
#f32-rfq .rf-answer{break-inside:avoid}
#f32-rfq .rf-write{display:grid;grid-template-columns:1fr 1fr;gap:3mm 6mm;margin-top:3mm}
#f32-rfq .rf-write div:last-child{grid-column:1/-1}
#f32-rfq .rf-write b{font:bold 8pt Arial;color:#495966}
#f32-rfq .rf-write span{border-bottom:1px solid #84929c;display:block;padding:1mm 0;white-space:pre-wrap;min-height:8mm;line-height:1.35}
#f32-rfq .rf-write div:last-child span{min-height:13mm}
#f32-rfq .rf-write span:focus{outline:2px solid #be8d00;background:#fffbed}
#f32-rfq .rf-spec{line-height:1.21;font-size:8.7pt}
#f32-rfq .rf-spec td{padding-block:.98mm}
@media screen and (max-width:500px){#f32-rfq .rf-write{grid-template-columns:1fr}}
@media print{
  @page{size:A4 portrait;margin:13mm 14mm 16mm;
    @bottom-left{content:"F32    /    REQUEST FOR QUOTE";font:bold 8pt Arial;color:#51606c}
    @bottom-right{content:counter(page) "    /    " counter(pages);font:9pt Arial;color:#51606c}}
  html,body{display:block!important;overflow:visible!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;background:white!important;color-scheme:light}
  body>*:not(#f32-rfq){display:none!important}
  #f32-rfq{display:block!important}
  #f32-rfq .rf-start{break-before:page;margin-top:0}
}
`;

function quotePackBody(q){
  const escape=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const aud=new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
  const price=n=>Number.isSafeInteger(n)?aud.format(n/100):'—';
  function link(url,label){
    try{
      const u=new URL(url);
      if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password){
        return `<a href="${escape(u.href)}" target="_blank" rel="noopener noreferrer">${escape(label||u.hostname)}</a>`;
      }
    }catch{}
    return escape(label||'To confirm');
  }
  const images=(q.photos||[]).map((src,i)=>{
    if(typeof src!=='string'||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(src))return '';
    const angle=['Front three-quarter','Rear three-quarter'][i]||'Detail '+(i+1);
    return `<figure><img src="${src}" alt="${angle} view of the proposed build"><figcaption>${angle}</figcaption></figure>`;
  }).join('');
  const credit='Adapted from '+link('https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188','BMW M4 f82')+
    ' by '+link('https://sketchfab.com/BlackSnow02','Black Snow')+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0');
  const held=q.lines.filter(line=>line.total==null);
  const rows=q.lines.map(line=>`<tr>
    <td><b>${escape(line.label)}</b>${line.category?`<small>${escape(line.category)}</small>`:''}${line.note?`<small>${escape(line.note)}</small>`:''}</td>
    <td>${link(line.url,line.vendor)}<small>${escape(line.status)}</small></td>
    <td>${escape(line.qty)}</td><td>${price(line.unit)}</td>
    <td><b${line.total==null?' class="rf-hold"':''}>${line.total==null?'Unpriced':price(line.total)}</b></td></tr>`).join('');
  const groups=new Map();
  for(const s of q.specs){
    const key=s.group||'General';
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(s);
  }
  let settings='';
  for(const [group,items] of groups){
    const cells=s=>`<td>${escape(s?.label)}</td><td>${escape(s?.value)}</td>`;
    for(let i=0;i<items.length;i+=2)settings+=`<tr><td>${escape(group)}</td>${cells(items[i])}${cells(items[i+1])}</tr>`;
  }
  const scope=q.notes?.trim()||'Please quote the listed work and flag any additional items needed to achieve the proposed finish.';
  // Let unusually long free text continue naturally instead of forcing a second cover page.
  const start=images&&scope.length<480&&scope.split('\n').length<9?'rf-start':'';
  return `<div class="rf-mast"><b>F32</b><span class="rf-tag">Request for quote</span><div class="rf-ref"><strong>${escape(q.id)}</strong><br>${escape(q.date)}</div></div>
    <h1>${escape(q.name||'F32 build')}</h1><p class="rf-vehicle">${escape(q.vehicle)}</p>
    <dl class="rf-pair"><div><dt>Workshop</dt><dd>${escape(q.shop||'To be confirmed')}</dd></div><div><dt>Reply to</dt><dd>${escape(q.contact||'Requesting owner')}</dd></div></dl>
    ${images?`<div class="rf-pair">${images}</div><p class="rf-small">Concept views only. ${credit}</p>`:''}
    <dl class="rf-budget"><div><dt>Priced subtotal · AUD</dt><dd>${price(q.total)}</dd></div>
      <div><dt>Priced lines</dt><dd>${q.lines.length-held.length}</dd></div><div><dt>Unpriced lines</dt><dd class="rf-hold">${held.length}</dd></div></dl>
    ${held.length?`<p class="rf-hold"><b>On hold pending price</b> &nbsp; ${held.slice(0,3).map(line=>escape(line.label)).join(' · ')}${held.length>3?' and '+(held.length-3)+' more' :''}.</p>`:''}
    <h3>Scope of work</h3><p class="rf-prose">${escape(scope)}</p>
    <div class="rf-brief">
      <p><b>Quote only.</b> Please confirm supply, freight and lead times. Identify owner-supplied items, exclusions and any work requiring inspection. Wait for written approval before ordering or starting work.</p>
      <p><b>Labour allowance.</b> Show hours and rates for strip-down, trial fit, fabrication, prep, paint and refit where applicable. List consumables separately and flag any overlap with the schedule.</p>
      <p><b>Return price.</b> State the GST treatment, total payable in AUD and quote validity. No additional GST has been applied to the figures here.</p>
    </div>
    <h2 class="${start}">Itemised estimate</h2>
    ${rows?`<p class="rf-lead">Confirm each supplier price and fitment. The subtotal excludes unpriced lines.</p>
      <table class="rf-parts"><thead><tr><th>Item / scope</th><th>Supplier / status</th><th>Qty</th><th>Unit AUD</th><th>Total AUD</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="rf-sum">Priced subtotal · AUD <strong>${price(q.total)}</strong><p class="rf-small">${held.length} unpriced · No GST added</p></div>`:
      '<p>No items selected. Please itemise parts and labour against the scope above.</p>'}
    <div class="rf-answer"><h2>Workshop response</h2>
    <p>Return a written estimate against reference <b>${escape(q.id)}</b>. Use the fields below or attach an itemised quote.</p>
    <div class="rf-write">${['Workshop / estimator','Quotation number','Parts and materials · AUD','Labour · hours and hourly rate','Freight and other charges · AUD','Total payable incl. GST · AUD','Earliest start / turnaround','Quote valid until','Exclusions, assumptions and additional work'].map(label=>'<div><b>'+label+'</b><span contenteditable="plaintext-only" aria-label="'+label+'" role="textbox"></span></div>').join('')}</div>
    </div>
    <h2 class="rf-start">Build specification</h2>
    <p class="rf-lead">Use these settings as design targets only. Verify measurements on the vehicle before quoting fabrication.</p>
    ${settings?`<table class="rf-spec"><thead><tr><th>Area</th><th>Setting</th><th>Target</th><th>Setting</th><th>Target</th></tr></thead><tbody>${settings}</tbody></table>`:''}
    <div class="rf-brief"><p><b>Paint and finish.</b> Verify the vehicle paint code and agree a spray-out sample, gloss level and blend areas. Screen colours are visual references only.</p>
    <p><b>Fitment.</b> Check part numbers against the VIN and confirm mounting points, panel gaps, wheel and tyre clearance, and sensor provisions. Identify any cutting, welding or additional checks separately.</p></div>`;
}

function makeQuotePack(q){
  return `<!doctype html><html lang="en-AU"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-oaVfbFW53rEDVCODyGs5CABHSl0N8iC8avR3jD4fu2Q='; base-uri 'none'; form-action 'none'">
    <title>F32 · Request for quote</title><style>${quotePackCSS}
    @media screen{
      body{margin:0;background:#e5e9ed}
      #rfq-tools{background:#101821;color:white;display:flex;justify-content:center;align-items:center;gap:16px;padding:12px;font:14px Arial}
      #rfq-print{background:#ffdb57;border:0;border-radius:5px;padding:12px 16px;cursor:pointer;font:bold 14px Arial}
      #f32-rfq{max-width:182mm;padding:13mm 14mm;margin:6mm auto;box-shadow:0 1mm 5mm #17253118}
    }
    @media screen and (max-width:650px){
      #f32-rfq{padding:5mm;margin:0}
      #f32-rfq h1{font-size:22pt}
      #f32-rfq .rf-pair{grid-template-columns:1fr}
      #f32-rfq .rf-budget dd{font-size:14pt}
      #f32-rfq :is(table,thead,tbody,tr){display:block}
      #f32-rfq thead{display:none}
      #f32-rfq tr{border-top:1px solid #bac6ce;padding:2mm 0}
      #f32-rfq :is(.rf-parts,.rf-spec) :is(td,td:first-child,td:nth-child(n)){display:block;text-align:left;border:0;width:auto;padding:.5mm 0}
      #f32-rfq .rf-parts td:nth-child(3):before{content:'Quantity  ·  '}
      #f32-rfq .rf-parts td:nth-child(4):before{content:'Unit  ·  '}
      #f32-rfq .rf-parts td:last-child:before{content:'Total  ·  '}
      #f32-rfq .rf-spec td:first-child{color:#526373;text-transform:uppercase;font-size:8pt}
    }</style></head><body><div id="rfq-tools">Type into Workshop response, then print to keep a copy. Entries are not saved.<button id="rfq-print" type="button">Print / Save as PDF</button></div>
    <article id="f32-rfq">${quotePackBody(q)}</article>
    <script>document.getElementById('rfq-print').addEventListener('click',()=>window.print())<\/script></body></html>`;
}

async function mountQuotePrint(q){
  const root=document.createElement('article');
  root.id='f32-rfq';
  root.style.display='none';
  root.innerHTML=`<style media="print">${quotePackCSS}</style>`+quotePackBody(q);
  document.getElementById(root.id)?.remove();
  document.body.append(root);
  // A second request may replace this snapshot while its images are decoding.
  await Promise.all([...root.querySelectorAll('img')].map(img=>img.decode().catch(()=>img.remove())));
  if(!root.isConnected)return;
  const cleanup=()=>{
    clearTimeout(timer);
    window.removeEventListener('afterprint',cleanup);
    root.remove();
  };
  const timer=setTimeout(cleanup,120000);
  window.addEventListener('afterprint',cleanup,{once:true});
  try{window.print()}catch(error){cleanup();throw error}
}
