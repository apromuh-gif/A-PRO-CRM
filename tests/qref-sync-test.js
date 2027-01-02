// Teklif eşitleme: tek toplu istek, ayrıntı yalnız durumu değişen teklifte; dönüşte hızlı, açık formda çalışmaz.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  const end=html.indexOf('\n}\n',i); return html.slice(i,end+3);
}
(async()=>{
  const calls=[], saved=[];
  const ctx={ TEKLIF_APP_URL:'http://t', TEKLIF_API_KEY:'k', console, window:{}, document:{querySelectorAll:()=>[], visibilityState:'visible'},
    requestAnimationFrame:f=>f(), encodeURIComponent, Date, Map, Set,
    cancelObsoleteQuoteTasks:async()=>{},
    state:{ opportunities:[], proposals:[{id:'p1',quotationId:'q1',status:'Gönderildi',quotationStatus:'DRAFT',quotationRef:'N',amount:1,salesType:'bakim'}] },
    _sbxQuoteOk:()=>true, _oppWonFrozen:()=>false, tpRefWithRev:()=>'N', tpValueEur:()=>1, tpWonOf:()=>({}), resolveEditorName:()=>null,
    editorStampIfNewer:()=>null, syncStamp:()=>({}), today:()=>'2026-12-13', showToast:()=>{},
    saveDoc:async(c,id,d)=>saved.push(d), kopyaYamala:()=>{}, db:{collection:()=>({doc:()=>({set:async d=>saved.push(d)})})}, setState:p=>Object.assign(ctx.state,p),
    fetch:async url=>{ calls.push(url); const d={exists:true,id:'q1',status:'SENT',format:ctx.fmt};
      return {ok:true, json:async()=>({data: url.includes('?ids=') ? {items:[{...d,requestedId:'q1'}]} : d})}; },
  };
  vm.createContext(ctx);
  vm.runInContext(fn('tpCustomerPatch')+fn('syncQuotationRefs')+fn('fetchQuotationStatuses'), ctx);
  await ctx.syncQuotationRefs();
  assert.strictEqual(calls.length,2,'toplu + değişen teklifin ayrıntısı');
  assert(calls[1].includes('fresh=1'));
  assert.strictEqual(ctx.state.proposals[0].quotationStatus,'SENT','Revize görünümü kalkar');
  calls.length=0; saved.length=0;
  await ctx.syncQuotationRefs();
  assert.strictEqual(calls.length,1,'değişiklik yoksa tek istek');
  assert.strictEqual(saved.length,0,'gereksiz yazma yok');

  ctx.fmt='SYSTEM_ROLLUP';
  await ctx.syncQuotationRefs();
  assert.strictEqual(ctx.state.proposals[0].quotationFormat,'SYSTEM_ROLLUP','format değişikliği talebe de yansır');

  let runs=0; const store={};
  ctx.syncQuotationRefs=()=>runs++;
  ctx.localStorage={getItem:k=>store[k], setItem:(k,v)=>{store[k]=v;}};
  vm.runInContext('var QREF_MIN_GAP_MS=15*60*1000;'+fn('maybeSyncQuotationRefs'), ctx);
  store._qrefLastSync=String(Date.now()-60000);
  ctx.maybeSyncQuotationRefs(); assert.strictEqual(runs,0,'periyodik tur 15 dk bekler');
  ctx.state.modal={}; ctx.maybeSyncQuotationRefs(30000); assert.strictEqual(runs,0,'form açıkken çalışmaz');
  ctx.state.modal=null; ctx.maybeSyncQuotationRefs(30000); assert.strictEqual(runs,1,'dönüşte hemen');
  ctx.maybeSyncQuotationRefs(30000); assert.strictEqual(runs,1);
  console.log('✅ eşitleme testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
