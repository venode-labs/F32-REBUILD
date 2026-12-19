"""Run offline in a fresh Chromium context. No supplier requests or real transactions."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json, csv, io
from runner import launch

pg,br=launch(393,851,True)
errors=[]
pg.on('pageerror',lambda e:errors.append(str(e)))
pg.set_default_timeout(120000)
ev=pg.evaluate
click=lambda x:pg.locator(x).click()
click('[data-tab=Costs]')
def check(selector):
    assert ev("s=>{const x=document.querySelector(s);return x.scrollWidth<=x.clientWidth+2}",selector),selector
def img(name):
    path=Path('tmp')
    path.mkdir(exist_ok=True)
    pg.screenshot(path=str(path/(name+'.png')))
def wait_value(expression):
    # The studio CSP disallows eval. Poll from Playwright without in-page eval.
    for _ in range(1200):
        if ev(expression): return
        pg.wait_for_timeout(100)
    raise TimeoutError(expression)
def quote_total():
    return ev("Project.quote().total")
def get_download(selector,target):
    with pg.expect_download(timeout=120000) as d: click(selector)
    d.value.save_as(str(target))
try:
    assert quote_total()==271428
    assert ev("Project.quote().unpriced")==3
    assert ev("Costs.plans.map(a=>Costs.sum(a[2].map(Costs.standard)))")==[271428,230810,316172,449293,477925,824300,794134,960478,0]
    assert ev('''()=>{
     for(const item of partsCatalogue)Project.line(Costs.standard(item.id))
     for(const [i,plan] of Costs.plans.entries()){
       const rows=plan[2].map(Costs.standard)
       const data=Project.backup();data.build=Costs.planDesign(i,rows,c);data.estimate={rows,plan:i}
       Project.validate(data)
     }
     return partsCatalogue.length
    }''')==130
    for selector in ['body','#edit','aside']:check(selector)
    img('qa-phone')
    print('PASS prices, catalogue, plans, mobile sizing')
    click('#rdBrowse');pg.fill('#rdSearch','1601469231410')
    assert pg.locator('[data-part]').count()==1
    check('#rebuildDesk')
    click('[data-part="58"]')
    assert 'replaces' in pg.inner_text('#rdRoot')
    pg.fill('[name=unit]','43.128');click('#rdItem [type=submit]')
    assert pg.inner_text('#rdStatus') and quote_total()==271428
    pg.fill('[name=unit]','43.12');click('#rdItem [type=submit]')
    assert quote_total()==271428-29950+4312
    assert ev("c.splitter===4 && !Project.p.estimate.rows.some(x=>x.id==='34')")
    click('#undo');assert quote_total()==271428
    print('PASS search, bundle exclusion, rounding prevention and undo')
    pg.select_option('#rdPlan','2')
    assert ev('c.nose===3 && c.splitter===4') and quote_total()==316172
    img('qa-mtech')
    pg.select_option('#rdPlan','5')
    assert ev('c.fw===60 && c.rw===70 && c.flare===1') and quote_total()==824300
    img('qa-wide')
    pg.select_option('#rdPlan','0')
    assert quote_total()==271428
    click('[data-line="job-panel"]');pg.fill('[name=unit]','A$1,000.00');pg.select_option('[name=status]','Quoted')
    click('#rdItem [type=submit]');assert quote_total()==371428
    click('#rdAdd');pg.fill('[name=label]','=Workshop <test>');pg.fill('[name=unit]','50.55');pg.fill('[name=qty]','2')
    click('#rdItem [type=submit]');assert quote_total()==381538
    print('PASS live model changes, custom item and price edit')
    click('[data-line="0"]');click('#rdPay')
    assert pg.input_value('[name=lineId]')=='0'
    assert pg.input_value('[name=amount]')=='700.39'
    pg.fill('[name=amount]','125.50');pg.fill('[name=ref]','PRIVATEXA7');click('.ed-form [type=submit]')
    click('[data-add]');pg.select_option('[name=lineId]','0');pg.select_option('[name=kind]','refund')
    pg.fill('[name=amount]','25.00');click('.ed-form [type=submit]')
    click('[data-budget]');pg.fill('[name=budget]','7200');click('.ed-form [type=submit]')
    check('#rebuildDesk');img('qa-ledger')
    click('#rdClose')
    assert '100.50' in pg.inner_text('[data-line="0"]') and quote_total()==381538
    print('PASS line payment, refund, budget and estimate separation')
    pg.set_viewport_size({'width':1040,'height':740})
    pg.evaluate("()=>{window.printMock=false;window.print=()=>window.printMock=true}")
    click('#rdPack');check('#rebuildDesk')
    pg.fill('[name=shop]','Workshop <test>');click('#rdArchive')
    assert ev("Project.p.snapshots.length===1 && Project.p.meta.id.endsWith('-02')")
    with TemporaryDirectory() as td:
        out=Path(td)
        get_download('#rdZIP',out/'quote.zip')
        with ZipFile(out/'quote.zip') as z:
            assert z.testzip() is None and len(z.namelist())==5
            assert all(b'PRIVATEXA7' not in z.read(k) for k in z.namelist())
            data=list(csv.reader(io.StringIO(z.read('F32-parts.csv').decode('utf-8-sig'))))
            assert data[-1][8]=='3815.38' and data[-2][2].startswith("'=")
            assert 'Workshop &lt;test&gt;' in z.read('F32-request.html').decode()
        click('#rdPDF');wait_value("window.printMock===true")
        assert ev("!el('f32-rfq').textContent.includes('PRIVATEXA7') && el('f32-rfq').querySelectorAll('img').length===2")
        pg.pdf(path='tmp/qa-print.pdf',prefer_css_page_size=True,print_background=True)
        pg.evaluate("window.dispatchEvent(new Event('afterprint'))")
        assert ev("!el('f32-rfq')")
        print('PASS real ZIP, CSV protection, HTML escape, PDF content and privacy')
        get_download('#rdBackup',out/'private.json')
        private=json.loads((out/'private.json').read_text())
        assert private['expenses'][1]['ref']=='PRIVATEXA7'
        pg.reload();wait_value('window.ready||window.failure')
        assert ev('Project.backup()')==private
        pg.select_option('#rdPlan','1')
        assert quote_total()==340920
        click('#rdPack');click('[data-restore="0"]');click('[data-restore="0"]')
        assert quote_total()==381538 and ev("Project.p.expenses.length===2")
        pg.set_input_files('#file',str(out/'private.json'))
        click('#confirmRestore')
        assert ev('Project.backup()')==private
    assert ev("M.renderer.getContext().getError()")==0
    assert not errors,errors
    print('PASS persistence, version history, JSON backup and restore, no WebGL or browser errors')
finally:
    br.close()
