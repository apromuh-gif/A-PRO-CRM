// Teklif talebindeki tutar Teklif Programı'nı izler (2.1.2027): yalnız boşken değil, revizyonda da güncellenir.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  const end=html.indexOf('\n}\n',i); return html.slice(i,end+3);
}
async function esitle(talep, teklif, opps){
  const yazilan=[];
  const ctx={ TEKLIF_APP_URL:'http://t', TEKLIF_API_KEY:'k', console, window:{}, document:{querySelectorAll:()=>[], visibilityState:'visible'},
    requestAnimationFrame:f=>f(), encodeURIComponent, Date, Map, Set,
    cancelObsoleteQuoteTasks:async()=>{},
    state:{ opportunities:opps||[], proposals:[Object.assign({id:'p1',quotationId:'q1',status:'Gönderildi',quotationStatus:'SENT',quotationRef:'N',quotationFormat:'X'},talep)] },
    _sbxQuoteOk:()=>true, resolveEditorName:()=>null, editorStampIfNewer:()=>null, syncStamp:()=>({}), today:()=>'2027-01-02', showToast:()=>{},
    saveDoc:async(c,id,d)=>yazilan.push([c,d]), kopyaYamala:()=>{}, setState:p=>Object.assign(ctx.state,p),
    db:{collection:c=>({doc:()=>({set:async d=>yazilan.push([c,d])})})},
    fetch:async url=>{ const d=Object.assign({exists:true,id:'q1',status:'SENT',number:'N',format:'X'},teklif);
      return {ok:true, json:async()=>({data: url.includes('?ids=') ? {items:[{...d,requestedId:'q1'}]} : d})}; },
  };
  vm.createContext(ctx);
  vm.runInContext(['tpCustomerPatch','tpRefWithRev','tpWonOf','_oppWonFrozen','tpValueEur','syncQuotationRefs','fetchQuotationStatuses'].map(fn).join(''), ctx);
  await ctx.syncQuotationRefs();
  assert(!ctx.window._qrefError, ctx.window._qrefError);
  return { p:ctx.state.proposals[0], tutarYazma:yazilan.filter(x=>x[0]==='proposals' && 'amount' in x[1]) };
}
(async()=>{
  let r=await esitle({amount:15081}, {grandTotalEur:356656});
  assert.strictEqual(r.p.amount,356656,'revize edilen teklifin tutarı talebe yansır');
  assert.strictEqual(r.tutarYazma.length,1);

  r=await esitle({amount:''}, {grandTotalEur:500});
  assert.strictEqual(r.p.amount,500,'boş tutar dolar');

  r=await esitle({amount:'356656'}, {grandTotalEur:356656.004});
  assert.strictEqual(r.tutarYazma.length,0,'aynı tutar (metin / kuruş altı fark) yeniden yazılmaz');

  r=await esitle({amount:601173,status:'Onaylandı'}, {grandTotalEur:601173, wonGrandTotalEur:600000, status:'APPROVED'});
  assert.strictEqual(r.p.amount,600000,'onaylanmış talep sözleşme revizyonunu gösterir');

  r=await esitle({amount:90, opportunityId:'o1'}, {grandTotalEur:120, wonGrandTotalEur:100},
    [{id:'o1',quotationId:'q1',stage:'KAZANILDI',value:100,tenderRef:'N',title:'t'}]);
  assert.strictEqual(r.p.amount,100,'fırsatı kazanılmış talep de sözleşme tutarını gösterir');

  r=await esitle({amount:90}, {grandTotalEur:120, wonGrandTotalEur:100});
  assert.strictEqual(r.p.amount,120,'kazanılmamış talep aktif revizyonu gösterir');

  r=await esitle({amount:90}, {grandTotalEur:null, grandTotal:null});
  assert.strictEqual(r.p.amount,90,'teklif tutarı yoksa eldeki korunur');

  r=await esitle({amount:90, deletedAt:'2026-12-01'}, {grandTotalEur:120});
  assert.strictEqual(r.tutarYazma.length,0,'silinmiş talep yazılmaz (kural reddeder)');
  console.log('✅ talep tutarı testleri geçti');
})().catch(e=>{ console.error(e.message||e); process.exit(1); });
