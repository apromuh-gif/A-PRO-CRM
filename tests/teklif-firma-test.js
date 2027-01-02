// Teklif Programı'nda müşteri değişince CRM fırsat ve talebinin firması da değişir.
// Kazanılmış iş, CRM'de bulunmayan firma ve sonradan CRM'de elle seçilen firma korunur.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  return html.slice(i, html.indexOf('\n}\n',i)+3);
}
(async()=>{
  const saved=[]; const remote={ q1:'gk', q2:'akcadag', q3:'gk', q4:null };
  const ctx={ TEKLIF_APP_URL:'http://t', TEKLIF_API_KEY:'k', console, window:{}, document:{querySelectorAll:()=>[]},
    requestAnimationFrame:f=>f(), encodeURIComponent, Date, Map, Set, cancelObsoleteQuoteTasks:async()=>{},
    state:{ customers:[{id:'payet'},{id:'gk'},{id:'botas'},{id:'akcadag'}],
      opportunities:[{id:'o1',quotationId:'q1',customerId:'payet',contractorId:'kuzu',stage:'TEKLİF'},{id:'o2',quotationId:'q2',customerId:'botas',stage:'TEKLİF'},
        {id:'o3',quotationId:'q3',customerId:'payet',stage:'KAZANILDI'},{id:'o4',quotationId:'q4',customerId:'payet',stage:'TEKLİF'}],
      proposals:[{id:'p1',quotationId:'q1',opportunityId:'o1',customerId:'payet',status:'Gönderildi'},{id:'p3',quotationId:'q3',opportunityId:'o3',customerId:'payet',status:'Onaylandı'}] },
    _sbxQuoteOk:()=>true, _oppWonFrozen:()=>false, tpRefWithRev:()=>null, tpValueEur:()=>null, tpWonOf:()=>({}), resolveEditorName:()=>null,
    editorStampIfNewer:()=>null, syncStamp:()=>({}), today:()=>'2026-12-31', showToast:()=>{},
    saveDoc:async(c,id,d)=>saved.push([c,id,d]), kopyaYamala:()=>{},
    db:{ collection:c=>({ doc:id=>({ set:async(d,o)=>{ assert(o&&o.merge,'yalnız değişen alan yazılır'); assert.deepStrictEqual(Object.keys(d).sort(),['customerId','tpCustomerId']); saved.push([c,id,d]); } }) }) }, setState:p=>Object.assign(ctx.state,p),
    fetch:async()=>({ok:true, json:async()=>({data:{items:Object.keys(remote).map(q=>({requestedId:q,id:q,exists:true,status:null,customerCrmId:remote[q]}))}})}) };
  vm.createContext(ctx);
  vm.runInContext(fn('tpCustomerPatch')+fn('syncQuotationRefs')+fn('fetchQuotationStatuses'), ctx);
  const opp=id=>ctx.state.opportunities.find(o=>o.id===id), prop=id=>ctx.state.proposals.find(p=>p.id===id);
  const run=async()=>{ saved.length=0; await ctx.syncQuotationRefs(); assert.strictEqual(ctx.window._qrefError,undefined); };

  await run();
  assert.strictEqual(opp('o1').customerId,'gk','fırsat firması güncellenir');
  assert.strictEqual(opp('o1').contractorId,'kuzu','yüklenici alanına dokunulmaz');
  assert.strictEqual(prop('p1').customerId,'gk','talep firması güncellenir');
  assert.strictEqual(opp('o2').customerId,'akcadag');
  assert.strictEqual(opp('o3').customerId,'payet','kazanılmış iş değişmez');
  assert.strictEqual(prop('p3').customerId,'payet','kazanılmış işin talebi değişmez');
  assert.strictEqual(opp('o4').customerId,'payet','CRM karşılığı olmayan müşteri atlanır');
  await run(); assert.strictEqual(saved.length,0,'gereksiz yazma yok');

  opp('o2').customerId='botas';
  await run(); assert.strictEqual(opp('o2').customerId,'botas','CRM\'de sonradan seçilen firma geri alınmaz');
  remote.q2='gk'; await run(); assert.strictEqual(opp('o2').customerId,'gk','teklifte yeniden değişince uygulanır');
  remote.q1='yok'; await run(); assert.strictEqual(opp('o1').customerId,'gk','CRM\'de olmayan firma yazılmaz');
  console.log('✅ teklif firma eşitleme testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
