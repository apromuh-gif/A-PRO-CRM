// CRM Hakediş ↔ Teklif Programı bağlantısı (28.12.2026): dönem eşleme, döviz, eksi tutar, sabitleme.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const a=html.indexOf('// ═══ AYLIK HAKEDİŞ KAYITLARI'), b=html.indexOf('// ═══ PROJE İŞ PROGRAMI', a);
assert(a>0 && b>a,'hakediş bloğu bulunamadı');
const code=html.slice(a,b);

const P=(id,no,end,x)=>Object.assign({ id, no, periodStart:end.slice(0,8)+'01', periodEnd:end, status:'DRAFT', currency:'EUR', amount:'1000.50', netPayable:'1200.60' }, x||{});
const R=(period,x)=>Object.assign({ id:'hk_'+period, period, no:1, amount:0, status:'hazirlaniyor' }, x||{});

function mk({ recs=[], periods=[], ok=true, status=200, sandbox=false, q='q1', deleted=false, sbxIds=[] }={}){
  const log={ tasks:[], toasts:[], urls:[], writes:0, renders:0 };
  const ctx={ console, URL, encodeURIComponent, setTimeout, clearTimeout, log,
    state:{ sandbox, _sbxQuoteIds:new Set(sbxIds), currentUser:{ displayName:'Test', isAdmin:true }, opportunities:[{ id:'o1', title:'Proje', quotationId:q, quotationDeleted:deleted, hakedisler:recs }], modal:{ type:'proje', oppId:'o1', tab:'hakedis' } },
    PMOD:{}, TEKLIF_APP_URL:'https://tp', CRM_BUILD:'t', window:{}, document:{ activeElement:null },
    _TR_AYLAR:['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],
    today:()=>'2026-12-28', stamp:()=>({}), _custName:()=>'Müşteri', render:()=>{ log.renders++; },
    tl:v=>'₺'+Math.round(Number(v)||0),
    _sbxQuoteOk:id=>!ctx.state.sandbox || ctx.state._sbxQuoteIds.has(id),
    showToast:m=>log.toasts.push(m), confirm:()=>true, prompt:()=>null,
    _oppPatch:async(o,patch)=>{ log.writes++; ctx.state.opportunities=ctx.state.opportunities.map(x=>x.id===o.id?Object.assign({},x,patch):x); },
    autoCreateTask:async t=>{ log.tasks.push(t); return t; },
    openLoadingTab:()=>({ close(){} }), getCrmSessionToken:async()=>'tok/1', _openTeklifUrl:(w,u)=>log.urls.push(u),
    fetch:async u=>{ log.urls.push(u); return { ok, status, json:async()=>({ success:ok, data:{ url:'https://baska.example/hakedis/p9', periods } }) }; } };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  ctx.o=()=>ctx.state.opportunities[0];
  ctx.load=()=>ctx.hkTpLoad(ctx.o(), true);
  return ctx;
}

(async()=>{
  // Teklif bağlı değil / silinmiş / deneme modunda gerçek teklif → uç çağrılmaz
  for(const opt of [{q:''},{deleted:true},{sandbox:true}]){
    const c=mk(opt); assert.strictEqual(c.hkTpQid(c.o()),''); await c.load(); assert.strictEqual(c.log.urls.length,0);
  }
  assert.strictEqual(mk({sandbox:true, sbxIds:['q1']}).hkTpQid({quotationId:'q1'}),'q1');

  // Eşleme dönem kimliğiyle; yeni ay kaydı açılır, tutar/döviz/no yazılır
  let c=mk({ periods:[P('p1',1,'2026-10-31')] }); await c.load();
  assert.strictEqual(c.log.writes,0,'okuma yazmaz');
  await c.hkLink('o1','p1','2026-10');
  let r=c.o().hakedisler[0];
  assert.deepStrictEqual([r.period,r.tpId,r.tpNo,r.amount,r.currency,r.netPayable,r.status],['2026-10','p1',1,1000.5,'EUR',1200.6,'hazirlaniyor']);
  // Aynı dönem ikinci kez, ya da dolu aya ikinci dönem bağlanamaz
  c=mk({ recs:[R('2026-10',{tpId:'p1',amount:5,currency:'EUR'})], periods:[P('p1',1,'2026-10-31'),P('p2',2,'2026-10-31')] }); await c.load();
  await c.hkLink('o1','p1','2026-11'); await c.hkLink('o1','p2','2026-10');
  assert.strictEqual(c.o().hakedisler.length,1); assert.strictEqual(c.log.writes,0);

  // Hazırlanıyor: canlı tutar görünür; gönderilince sabitlenir
  c=mk({ recs:[R('2026-10',{tpId:'p1',amount:5,currency:'EUR'})], periods:[P('p1',1,'2026-10-31')] }); await c.load();
  assert.strictEqual(c.hkView(c.o(), c.o().hakedisler[0]).amount,1000.5);
  await c.hkAdvance('o1','hk_2026-10'); r=c.o().hakedisler[0];
  assert.deepStrictEqual([r.status,r.amount,r.sentAt],['gonderildi',1000.5,'2026-12-28']);
  c=mk({ recs:[R('2026-10',{tpId:'p1',amount:5,currency:'EUR',status:'gonderildi'})], periods:[P('p1',1,'2026-10-31')] }); await c.load();
  assert.strictEqual(c.hkView(c.o(), c.o().hakedisler[0]).amount,5,'gönderilmiş tutar değişmez');
  assert.strictEqual(c.hkView(c.o(), c.o().hakedisler[0]).farkli.amount,1000.5,'fark bildirilir');

  // Bağlı ama güncel tutar alınamadı → gönderilmiş sayılmaz
  c=mk({ recs:[R('2026-10',{tpId:'p1',amount:5,currency:'EUR'})], ok:false, status:500 }); await c.load();
  await c.hkAdvance('o1','hk_2026-10');
  assert.strictEqual(c.o().hakedisler[0].status,'hazirlaniyor'); assert.strictEqual(c.log.writes,0);

  // Eksi tutar gönderilir; onayda fatura görevi açılmaz
  c=mk({ recs:[R('2026-10',{tpId:'p1',currency:'EUR'})], periods:[P('p1',1,'2026-10-31',{amount:'-105.00'})] }); await c.load();
  await c.hkAdvance('o1','hk_2026-10'); await c.hkAdvance('o1','hk_2026-10');
  assert.strictEqual(c.o().hakedisler[0].status,'onaylandi'); assert.strictEqual(c.log.tasks.length,0);
  // Artı tutarda görev açılır, açıklamada döviz var
  c=mk({ recs:[R('2026-10',{tpId:'p1',currency:'EUR',amount:1000.5,status:'gonderildi'})] });
  await c.hkAdvance('o1','hk_2026-10');
  assert.strictEqual(c.log.tasks.length,1); assert(/€/.test(c.log.tasks[0].desc) && /1\.000,50/.test(c.log.tasks[0].desc));

  // Elle (₺) akış aynen: tutarsız gönderilmez, eksi girilemez
  c=mk({ q:'', recs:[R('2026-10')] });
  await c.hkAdvance('o1','hk_2026-10'); assert.strictEqual(c.o().hakedisler[0].status,'hazirlaniyor');
  await c.hkSetAmount('o1','hk_2026-10','-5'); assert.strictEqual(c.o().hakedisler[0].amount,0);
  await c.hkSetAmount('o1','hk_2026-10','750'); await c.hkAdvance('o1','hk_2026-10');
  assert.strictEqual(c.o().hakedisler[0].status,'gonderildi');
  // Bağlı kayda elle tutar yazılamaz
  c=mk({ recs:[R('2026-10',{tpId:'p1',amount:5,currency:'EUR'})] });
  await c.hkSetAmount('o1','hk_2026-10','999'); assert.strictEqual(c.o().hakedisler[0].amount,5);

  // Bağlantıyı kaldır → elle kayda döner
  await c.hkUnlink('o1','hk_2026-10'); r=c.o().hakedisler[0];
  assert(!r.tpId && !r.currency && r.amount===0);

  // Gönderilmiş / tahsil edilmiş ₺ kaydın ayına bağlanamaz; o ay varsayılan da olmaz
  for(const st of ['gonderildi','tahsil']){
    c=mk({ recs:[R('2026-10',{amount:50000,status:st})], periods:[P('p1',1,'2026-10-31')] }); await c.load();
    const m=c.hkMonthOptions(c.o(), P('p1',1,'2026-10-31'));
    assert.strictEqual(m.def,'2026-11'); assert(!m.opts.some(x=>x.v==='2026-10'));
    await c.hkLink('o1','p1','2026-10'); r=c.o().hakedisler[0];
    assert.deepStrictEqual([r.amount,r.currency,r.tpId,c.log.writes],[50000,undefined,undefined,0]);
  }
  // Bağlantısı kaldırılıp geri alınan döviz kaydına elle yazılan tutar ₺ olur
  c=mk({ recs:[R('2026-10',{amount:5,currency:'EUR'})] });
  await c.hkSetAmount('o1','hk_2026-10','900'); assert.strictEqual(c.o().hakedisler[0].currency,undefined);

  // Toplamlar döviz bazında ayrı, ₺ önce
  const s=c.hkSummary([ {amount:500,status:'tahsil'}, {amount:1000.5,currency:'EUR',status:'gonderildi'}, {amount:-100,currency:'EUR',status:'tahsil'} ]);
  assert.strictEqual(s.count,3);
  assert(/^₺500 · €\s?900,50$/.test(s.total), s.total);
  assert(/^₺500 · -€\s?100,00$/.test(s.paid), s.paid);
  assert(/^₺0 · €\s?1\.000,50$/.test(s.pending), s.pending);
  assert.strictEqual(c.hkSummary([]).total,'₺0');

  // Ay seçenekleri: bitiş ayı varsayılan; doluysa sonraki boş ay
  c=mk({ recs:[R('2026-10',{tpId:'x'})] });
  assert.strictEqual(c.hkMonthOptions(c.o(), P('p2',2,'2026-10-31')).def,'2026-11');
  assert.strictEqual(c.hkMonthOptions(mk().o(), P('p2',2,'2026-10-31')).def,'2026-10');

  // Hakedişi aç: SSO, yalnız yol kısmı yönlendirilir (uç başka alan adı döndürse de)
  c=mk(); await c.openHakedisWithSSO('o1');
  assert.strictEqual(c.log.urls.at(-1),'https://tp/crm-login?token=tok%2F1&redirect=%2Fhakedis%2Fp9');
  c=mk({ ok:false, status:500 }); await c.openHakedisWithSSO('o1');
  assert.strictEqual(c.log.urls.at(-1),'https://tp/crm-login?token=tok%2F1&redirect=%2Fhakedis%3FquotationId%3Dq1');
  c=mk({ ok:false, status:404 }); await c.load(); assert(/bulunamadı/.test(c.hkTpState(c.o()).error));

  console.log('✅ hakedis-tp-test geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
