// Values crossing the file and storage boundary are whole cents, including refunds.
const expenseTextLimits={id:128,date:10,kind:6,category:80,label:200,vendor:180,ref:120,note:1500,lineId:128};
const expenseMaxCents=999999999;
function normaliseExpenseDesk(entries,budget){
  const check=(ok,message)=>{if(!ok)throw new Error(message)};
  const money=v=>Number.isSafeInteger(v)&&v>=0&&v<=expenseMaxCents;
  check(money(budget),'Invalid expense budget');
  check(Array.isArray(entries)&&entries.length<=5000,'Invalid expense list or more than 5,000 entries');
  const ids=new Set(),expenses=[];
  for(const row of entries){
    const fail='Invalid expense '+(expenses.length+1)+' · ';
    check(row&&typeof row==='object'&&!Array.isArray(row)&&Object.keys(row).length===10,fail+'fields');
    const out={};
    for(const [key,limit] of Object.entries(expenseTextLimits)){
      const v=row[key];
      check(Object.prototype.hasOwnProperty.call(row,key)&&typeof v==='string'&&v.length<=limit,fail+key);
      check(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)&&(key==='note'||!/[\r\n\t]/.test(v)),fail+key);
      out[key]=v;
    }
    check(Object.prototype.hasOwnProperty.call(row,'amount')&&money(row.amount)&&row.amount>0,fail+'amount');
    out.amount=row.amount;
    check(out.id.trim()&&out.id===out.id.trim()&&!ids.has(out.id),fail+'missing or duplicate ID');
    ids.add(out.id);
    check(out.lineId===out.lineId.trim(),fail+'link');
    check(out.kind==='paid'||out.kind==='refund',fail+'type');
    check(out.label.trim()&&out.category.trim(),fail+'description or category');
    const date=new Date(out.date+'T00:00:00Z');
    check(/^[1-9]\d{3}-\d{2}-\d{2}$/.test(out.date)&&Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===out.date,fail+'date');
    expenses.push(out);
  }
  return {expenses,budget};
}

function renderExpenseDesk(root,ctx){
  let {expenses,budget}=normaliseExpenseDesk(ctx.expenses,ctx.budget);
  const lines=new Map(ctx.lines.map(l=>[String(l.id),l]));
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const format=new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
  const aud=c=>format.format(c/100);
  const displayDate=iso=>iso.split('-').reverse().join('/');
  const decimal=c=>(c/100).toFixed(2);
  const net=rows=>rows.reduce((n,r)=>n+(r.kind==='paid'?r.amount:-r.amount),0);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const option=(v,name)=>'<option value="'+esc(v)+'">'+esc(name)+'</option>';
  function cents(str){
    const raw=str.trim().replace(/^\$\s*/,'');
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw)&&!/^\.\d{1,2}$/.test(raw))return null;
    const [d,c='']=raw.replace(/,/g,'').split('.');
    const n=Number(d)*100+Number(c.padEnd(2,'0'));
    return Number.isSafeInteger(n)&&n<=expenseMaxCents?n:null;
  }
  function exportCSV(rows){
    // Text is never interpreted as a spreadsheet formula. Only computed cents can be signed numbers.
    const field=value=>{
      let s=String(value);
      if(/^[\s\p{White_Space}\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    const csv=['Date,Type,Description,Category,Vendor,Amount AUD,Net AUD,Receipt reference,Notes,Linked item,Line ID,Entry ID'];
    for(const r of rows)csv.push([
      ...[displayDate(r.date),r.kind,r.label,r.category,r.vendor].map(field),
      decimal(r.amount),decimal(net([r])),...[r.ref,r.note,lines.get(r.lineId)?.label||'',r.lineId,r.id].map(field)
    ].join(','));
    downloadBlob(new Blob(['\ufeff',csv.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'}),'F32-expenses-'+today()+'.csv');
  }

  const desk=document.createElement('div');
  desk.className='f32-ed';
  root.replaceChildren(desk);
  desk.innerHTML=`<style>
.f32-ed{font-size:14px;line-height:1.4;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;container-type:inline-size}
.f32-ed [hidden]{display:none!important}
.f32-ed :is(input,select,textarea){display:block;color:#f6f7fa;background:#1c1f24;border:1px solid #393d45;border-radius:6px;font:inherit;width:100%;max-width:100%;min-width:0;min-height:42px;padding:9px 10px}
.f32-ed textarea{resize:vertical}
.f32-ed :focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.f32-ed button,#options .f32-ed button{width:auto;padding:0 13px;margin:0;border:1px solid #41454e;font-size:13px;font-weight:600;min-height:41px;cursor:pointer}
.f32-ed button.ed-main,#options .f32-ed button.ed-main{background:var(--accent);color:#101216;border:0}
.f32-ed button.ed-main:hover{filter:brightness(1.09)}
.f32-ed button.ed-link,#options .f32-ed button.ed-link{padding:0 4px;border:0;color:#c9ced6;font-size:12px;text-align:left}
.f32-ed button.ed-link:hover{text-decoration:underline;color:white}
.f32-ed :is(button.ed-danger,.ed-danger),#options .f32-ed button.ed-danger{color:#ff9a91}
.f32-ed .ed-stats,.f32-ed .ed-grid,.f32-ed .ed-filters,.f32-ed .ed-record{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}
.f32-ed .ed-stats{gap:16px;background:#0e1013;border:1px solid var(--line);border-radius:9px;padding:18px}
.f32-ed .ed-stat>span{display:block;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.f32-ed .ed-stat strong{display:block;font-size:clamp(19px,3.1cqw,28px);letter-spacing:-.05em;margin:3px 0;font-weight:500}
.f32-ed .ed-stat:first-child strong,.f32-ed .ed-active{color:var(--accent)}
.f32-ed .ed-track{margin-top:8px;height:4px;border-radius:4px;background:#34383f;overflow:hidden}
.f32-ed .ed-track i{display:block;height:100%;background:var(--accent)}
.f32-ed small,.f32-ed .ed-copy{display:block;color:var(--muted);font-size:12px;line-height:1.5}
.f32-ed .ed-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:14px 0}
.f32-ed .ed-bar .ed-end,#options .f32-ed .ed-bar .ed-end{margin-left:auto}
.f32-ed .ed-title{font-size:17px;font-weight:600;letter-spacing:-.03em;margin:0}
.f32-ed .ed-filters{grid-template-columns:1.45fr 1fr .82fr 1.2fr;gap:8px}
.f32-ed .ed-record{grid-template-columns:minmax(0,1fr) auto auto;align-items:center;border-top:1px solid var(--line);padding:13px 0;gap:8px 16px}
.f32-ed .ed-record b{font-size:15px;font-weight:600}
.f32-ed .ed-record small{margin-top:3px}
.f32-ed .ed-record .ed-amount{text-align:right}
.f32-ed .ed-credit{color:#88d9b5}
.f32-ed .ed-record .ed-history{margin:4px 0 0;padding:4px 0;min-height:30px;font-weight:400;color:var(--accent)}
.f32-ed .ed-note{white-space:pre-wrap}
.f32-ed .ed-empty{border-top:1px solid var(--line);padding:28px 8px;text-align:center}
.f32-ed .ed-empty small{margin-top:5px}
.f32-ed .ed-form{padding:14px 0 0;border-top:1px solid var(--line)}
.f32-ed .ed-grid{margin-top:13px}
.f32-ed .ed-grid label,.f32-ed .ed-budget{color:#caced6;font-size:13px;display:block;min-width:0}
.f32-ed label :is(input,select,textarea){margin-top:5px;color:#fff;font-size:14px}
.f32-ed .ed-wide{grid-column:1/-1}
.f32-ed .ed-pair{grid-column:span 2}
.f32-ed .ed-form .ed-copy{margin:7px 0}
.f32-ed .ed-form [role=alert]:not(:empty){color:#ffa295;margin-top:9px}
.f32-ed .ed-budget{max-width:340px;margin:14px 0}
.f32-ed .ed-message{background:#ffffff08;padding:10px;border-left:2px solid var(--accent);margin:8px 0;font-size:13px}
@container (max-width:690px){
 .f32-ed .ed-stats,.f32-ed .ed-grid,.f32-ed .ed-filters{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .f32-ed .ed-stats{padding:14px}
 .f32-ed .ed-stat:first-child{grid-column:1/-1;padding-bottom:10px;border-bottom:1px solid var(--line)}
 .f32-ed .ed-stat:first-child strong{font-size:27px}
 .f32-ed .ed-grid label,.f32-ed .ed-grid .ed-pair{grid-column:1/-1}
 .f32-ed :is(input,select,textarea),.f32-ed label :is(input,select,textarea){font-size:16px;min-height:44px}
 .f32-ed .ed-record{grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:4px 9px}
 .f32-ed .ed-record .ed-amount{grid-area:1/2}
 .f32-ed .ed-record .ed-edit{grid-area:2/2;min-height:40px}
 .f32-ed .ed-record .ed-details{grid-row:1/3}
 .f32-ed .ed-actions button,.f32-ed .ed-actions .ed-end{flex:1 auto;margin:0}
 .f32-ed .ed-actions .ed-main{order:-1;flex:1 0 100%}
}
@container (max-width:278px){
 .f32-ed .ed-filters{grid-template-columns:1fr}
 .f32-ed .ed-record .ed-amount{max-width:115px}
 .f32-ed .ed-bar .ed-title{flex-basis:100%}
}
</style>
<div class="ed-summary"></div>
<div class="ed-actions ed-bar">
 <button type="button" data-budget></button><button type="button" data-csv>Export CSV</button>
 <button type="button" class="ed-main ed-end" data-add>+ Add expense</button>
</div>
<div class="ed-editor"></div>
<div class="ed-ledger">
 <div class="ed-filters">
  <input type="search" aria-label="Search expenses" placeholder="Search" maxlength="200">
  <select aria-label="Filter by category" data-category></select>
  <select aria-label="Filter by payment type" data-type><option value="">All types</option><option value="paid">Payments</option><option value="refund">Refunds</option></select>
  <select aria-label="Filter by linked item" data-line></select>
 </div>
 <div class="ed-count ed-bar"></div>
 <div class="ed-linked"></div>
 <div class="ed-rows"></div>
 <div class="ed-pages ed-bar"></div>
</div>`;
  const $=s=>desk.querySelector(s);
  const editor=$('.ed-editor'),actions=$('.ed-actions'),ledger=$('.ed-ledger');
  const add=$('[data-add]'),setBudget=$('[data-budget]'),csv=$('[data-csv]');
  const search=$('[type=search]'),category=$('[data-category]'),kind=$('[data-type]'),line=$('[data-line]');
  const filters=[search,category,kind,line];
  const pageSize=30;
  let page=0;
  function summary(){
    const actual=net(expenses),paid=net(expenses.filter(e=>e.kind==='paid'));
    const left=budget-actual;
    const missing=!lines.size?'No items selected':ctx.unpriced?ctx.unpriced+' unpriced':'All items priced';
    const vs=Math.abs(ctx.estimate-actual);
    const delta=lines.size===ctx.unpriced?'':ctx.estimate===actual?'Matches priced total':aud(vs)+(ctx.estimate>actual?' below':' above')+' priced total';
    $('.ed-summary').innerHTML=`<div class="ed-stats">
      <div class="ed-stat"><span>Net spend · AUD</span><strong>${aud(actual)}</strong><small>${aud(paid)} paid · ${aud(paid-actual)} refunded</small></div>
      <div class="ed-stat"><span>Current estimate</span><strong>${aud(ctx.estimate)}</strong><small>${missing}${delta?' · '+delta:''}</small></div>
      <div class="ed-stat"><span>Build budget</span><strong>${budget?aud(budget):'Unset'}</strong>${budget?`<small class="${left<0?'ed-danger':''}">${aud(Math.abs(left))} ${left<0?'over budget':'remaining'}</small><div class="ed-track"><i style="width:${Math.max(0,Math.min(100,100*actual/budget))}%"></i></div>`:'<small>Set a target to track the balance.</small>'}</div>
    </div>`;
    setBudget.textContent=budget?'Edit budget':'Set budget';
  }
  function categories(){
    return [...new Set(expenses.map(r=>r.category))].sort((a,b)=>a.localeCompare(b));
  }
  function linkOptions(all){
    const ids=new Set(expenses.map(r=>r.lineId).filter(Boolean));
    if(all)for(const id of lines.keys())ids.add(id);
    return [...ids].map(id=>{
      const l=lines.get(id);
      return option(id,l?l.label+(l.total==null?' · unpriced':' · '+aud(l.total)):'Previous item · '+id);
    }).join('');
  }
  function linkStatus(id){
    const l=lines.get(id),history=expenses.filter(r=>r.lineId===id),sum=net(history);
    const quote=l?.total;
    const variance=quote==null?'No current price':aud(quote)+' estimated · '+(sum===quote?'matches estimate':aud(Math.abs(sum-quote))+(sum>quote?' above':' below')+' estimate');
    return (l?.label||'Previous item')+' · '+history.length+' '+(history.length===1?'entry':'entries')+' · '+aud(sum)+' net · '+variance;
  }
  function resetFilters(){
    for(const f of filters)f.value='';
    page=0;
  }
  function refresh(){
    $('.ed-filters').hidden=!expenses.length;
    if(!expenses.length)resetFilters();
    const cat=category.value,id=line.value;
    category.innerHTML=option('','All categories')+categories().map(c=>option(c,c)).join('');
    line.innerHTML=option('','All items')+linkOptions(false);
    category.value=cat;line.value=id;
    summary();historyView();
  }
  function historyView(){
    const term=search.value.trim().toLowerCase();
    const filtered=expenses.filter(r=>
      (!category.value||r.category===category.value)&&(!kind.value||kind.value===r.kind)&&(!line.value||r.lineId===line.value)&&
      (!term||[r.label,r.vendor,r.ref,r.note,r.category,r.date,displayDate(r.date),lines.get(r.lineId)?.label].join(' ').toLowerCase().includes(term))
    ).sort((a,b)=>b.date.localeCompare(a.date));
    csv.disabled=!filtered.length;
    csv.textContent=filters.some(f=>f.value)?'Export filtered CSV':'Export CSV';
    csv.onclick=()=>exportCSV(filtered);
    const count=$('.ed-count'),active=filters.some(f=>f.value);
    count.innerHTML=`<h4 class="ed-title">${active?'Filtered history':'History'}</h4><span class="ed-copy" role="status">${filtered.length} ${filtered.length===1?'entry':'entries'} · ${aud(net(filtered))} net</span>`+
      (active?'<button type="button" class="ed-link ed-end">Clear filters</button>':'');
    if(active)count.querySelector('button').onclick=()=>{resetFilters();historyView();search.focus()};
    $('.ed-linked').innerHTML=line.value?'<div class="ed-message">All linked payments and refunds · '+esc(linkStatus(line.value))+'</div>':'';
    const rows=$('.ed-rows'),pages=$('.ed-pages');
    page=Math.max(0,Math.min(page,Math.ceil(filtered.length/pageSize)-1));
    const slice=filtered.slice(page*pageSize,(page+1)*pageSize);
    rows.innerHTML=slice.length?slice.map((r,i)=>`
      <div class="ed-record">
       <div class="ed-details"><b>${esc(r.label)}</b>
        <small>${[displayDate(r.date),r.category,r.vendor,r.ref&&'Ref '+r.ref].filter(Boolean).map(esc).join(' · ')}</small>
        ${r.note?'<small class="ed-note">'+esc(r.note)+'</small>':''}
        ${r.lineId?`<button type="button" class="ed-link ed-history" data-history="${i}">View history · ${esc(lines.get(r.lineId)?.label||'Previous item')}</button>`:''}
       </div>
       <div class="ed-amount ${r.kind==='refund'?'ed-credit':''}"><b>${aud(net([r]))}</b><small>${r.kind==='paid'?'Payment':'Refund'}</small></div>
       <button type="button" class="ed-edit" data-edit="${i}" aria-label="Edit ${esc(r.label)}">Edit</button>
      </div>`).join(''):`<div class="ed-empty"><b>${expenses.length?'No matching entries':'No expenses recorded'}</b><small>${expenses.length?'Try another search or clear the filters.':'Add payments and refunds here. Linking an item leaves its estimate unchanged.'}</small></div>`;
    rows.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.edit!=null)entryForm(slice[button.dataset.edit]);
      if(button.dataset.history!=null){resetFilters();line.value=slice[button.dataset.history].lineId;historyView();line.focus()}
    };
    pages.innerHTML=filtered.length>pageSize?`<button type="button" ${!page?'disabled':''}>Previous</button><small>${page+1} of ${Math.ceil(filtered.length/pageSize)}</small><button type="button" class="ed-end" ${(page+1)*pageSize>=filtered.length?'disabled':''}>Next</button>`:'';
    pages.onclick=e=>{
      if(e.target.tagName!=='BUTTON')return;
      page+=e.target===pages.firstElementChild?-1:1;
      historyView();count.scrollIntoView({block:'nearest'});
    };
  }
  for(const f of filters)f.addEventListener(f===search?'input':'change',()=>{page=0;historyView()});
  function closeEditor(){
    editor.replaceChildren();ledger.hidden=actions.hidden=false;
    add.focus({preventScroll:true});
  }
  function openEditor(title,fields,submit,canDelete=false){
    ledger.hidden=actions.hidden=true;
    editor.innerHTML=`<form class="ed-form" autocomplete="off">
      <h4 class="ed-title" tabindex="-1">${title}</h4>
      ${fields}
      <div role="alert"></div>
      <div class="ed-bar">
        ${canDelete?'<button type="button" class="ed-link ed-danger" data-delete>Delete</button>':''}
        <button type="button" class="ed-end" data-cancel>Cancel</button>
        <button type="submit" class="ed-main">${submit}</button>
      </div>
      <div class="ed-confirm" hidden></div>
    </form>`;
    $('[data-cancel]').onclick=closeEditor;
    $('.ed-title').focus({preventScroll:true});
    editor.scrollIntoView({block:'nearest'});
    return $('.ed-form');
  }
  function error(message,target){
    $('[role=alert]').textContent=message;
    if(target)target.focus();
  }
  function commit(rows,target,message,clear){
    try{
      const valid=normaliseExpenseDesk(rows,target);
      ctx.save(valid.expenses,valid.budget);
      expenses=valid.expenses;budget=valid.budget;
    }catch(err){error(err.message||'Could not save expenses.');return}
    closeEditor();
    if(clear)resetFilters();
    refresh();ctx.toast(message);
  }
  setBudget.onclick=()=>{
    const form=openEditor('Build budget',`<label class="ed-budget">Budget (AUD)<input name="budget" maxlength="20" inputmode="decimal" placeholder="0.00" value="${budget?decimal(budget):''}" required></label>
      <small>Enter 0 to remove the budget. Payments and refunds stay in your history.</small>`,'Save budget');
    const field=form.elements.namedItem('budget');
    field.focus();field.select();
    form.onsubmit=e=>{
      e.preventDefault();
      const n=cents(field.value);
      if(n===null)return error('Enter a budget from $0 to $9,999,999.99, with up to two decimal places.',field);
      commit(expenses,n,n?'Budget updated':'Budget removed');
    };
  };
  function entryForm(existing){
    const field=(key,label,attrs='')=>`<label>${label}<input name="${key}" maxlength="${expenseTextLimits[key]||20}" ${attrs}></label>`;
    const suggestions=new Set([...categories(),...ctx.lines.map(l=>l.category),'Parts','Labour','Paint','Freight','Other'].filter(Boolean));
    const form=openEditor(existing?'Edit expense':'Add expense',`<div class="ed-grid">
      <label class="ed-wide">Link to an estimate item
        <select name="lineId">${option('','Unlinked expense')}${linkOptions(true)}</select>
        <small class="ed-copy" data-info></small>
      </label>
      <label>Type<select name="kind"><option value="paid">Payment</option><option value="refund">Refund</option></select></label>
      ${field('amount','Amount (AUD)','inputmode="decimal" placeholder="0.00" required')}
      ${field('date','Date','type="date" required')}
      ${field('label','Description','required placeholder="Part, repair or service"')}
      ${field('category','Category','required list="f32-ed-categories" placeholder="Choose or type"')}
      ${field('vendor','Vendor','placeholder="Optional"')}
      <datalist id="f32-ed-categories">${[...suggestions].map(s=>option(s,s)).join('')}</datalist>
      ${field('ref','Invoice or receipt reference','placeholder="Optional"')}
      <label class="ed-pair">Notes<textarea name="note" maxlength="${expenseTextLimits.note}" rows="2" placeholder="Optional"></textarea></label>
    </div>`,existing?'Save changes':'Save expense',!!existing);
    const get=key=>form.elements.namedItem(key);
    for(const k of ['kind','date','lineId','label','category','vendor','amount','ref','note']){
      get(k).value=existing?(k==='amount'?decimal(existing.amount):existing[k]):({date:today(),kind:'paid',lineId:line.value}[k]||'');
    }
    // Only replace defaults from the last selection. Never overwrite a manual edit.
    const defaults={};
    function prefill(){
      const id=get('lineId').value,l=lines.get(id);
      $('[data-info]').textContent=id?'Saved history · '+linkStatus(id):'Optional. Select an item to fill its details or enter your own below.';
      if(existing)return;
      const remaining=l?.total!=null?l.total-net(expenses.filter(r=>r.lineId===id)):0;
      const values={label:l?.label,category:l?.category,vendor:l?.vendor,amount:get('kind').value==='paid'&&remaining>0&&remaining<=expenseMaxCents?decimal(remaining):''};
      for(const [k,v] of Object.entries(values)){
        const input=get(k);
        if(!input.value||input.value===defaults[k])input.value=defaults[k]=v||'';
      }
    }
    prefill();get('lineId').onchange=prefill;get('kind').onchange=prefill;
    form.onsubmit=e=>{
      e.preventDefault();
      if(!$('.ed-confirm').hidden)return;
      const amount=cents(get('amount').value);
      if(!amount)return error('Enter a positive amount up to $9,999,999.99, with up to two decimal places.',get('amount'));
      for(const key of ['label','category'])if(!get(key).value.trim())return error('Enter a description and category.',get(key));
      const id=existing?.id||globalThis.crypto?.randomUUID?.()||'e-'+Date.now()+'-'+Math.random().toString(36).slice(2);
      const row={id,amount};
      for(const key of ['date','kind','category','label','vendor','ref','note','lineId']){
        row[key]=key==='lineId'?get(key).value:get(key).value.trim();
      }
      commit(existing?expenses.map(r=>r.id===id?row:r):[row,...expenses],budget,existing?'Expense updated':row.kind==='paid'?'Payment added':'Refund added',true);
    };
    if(existing)$('[data-delete]').onclick=()=>{
      const confirm=$('.ed-confirm');
      confirm.hidden=false;
      confirm.innerHTML=`<div class="ed-message">Delete the ${aud(existing.amount)} ${existing.kind==='paid'?'payment':'refund'} for <b>${esc(existing.label)}</b>?</div>
        <div class="ed-bar"><button type="button" class="ed-end" data-keep>Keep entry</button><button type="button" class="ed-danger" data-remove>Confirm delete</button></div>`;
      const bar=form.querySelector('.ed-bar');bar.hidden=true;
      $('[data-keep]').onclick=()=>{bar.hidden=false;confirm.hidden=true;$('[data-delete]').focus()};
      $('[data-remove]').onclick=()=>commit(expenses.filter(r=>r.id!==existing.id),budget,'Expense deleted');
      $('[data-keep]').focus();
    };
  }
  add.onclick=()=>entryForm(null);
  refresh();
}
