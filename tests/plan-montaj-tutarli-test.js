// 23.12.2026: saha işleri %100 değilken kapanmış görünen montaj yeniden açılır, erken açılan testin vadesi montajı izler;
// geçiş ekranının varsayılan vadesinde kalan İSG / saha teslimi plandaki vadeye taşınır.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  return html.slice(i, html.indexOf('\n}\n',i)+3);
}
function one(re){ const m=re.exec(html); assert(m,String(re)); return m[0]; }
function block(start){ const i=html.indexOf(start); assert(i>=0,start); return html.slice(i, html.indexOf('\n];\n',i)+4); }
const src=[
  block('const PLAN_ITEMS = ['), one(/^const TR_SABIT_TATIL.*$/m), (()=>{ const i=html.indexOf('const TR_DINI_TATIL = {'); return html.slice(i, html.indexOf('\n};\n',i)+4); })(),
  one(/^const PLAN_TEST_GUN.*$/m),
  ...['_isWorkDay','bizAdd','_toDate','_toISO','planTaskId','planTask','taskIsClosed','_planIbDue','planGecDueFix','planMontajTutarla'].map(fn),
  one(/^function _ymd\(.*$/m), fn('_isSaneISODate'),
].join('\n');

function mk(now, opp, tasks, kalan, end){
  const saved=[];
  const ctx={ state:{ opportunities:[Object.assign({id:'p',planV:2},opp)], tasks:tasks.map(t=>Object.assign({linkType:'opportunity',linkId:'p',comments:[]},t)) },
    normTask:t=>t, today:()=>now, stamp:()=>({}), _toTR:d=>d, ipZorunlu:()=>true,
    ipSahaKalan:()=>kalan, ipMontajEnd:()=>end,
    personelSaveDoc:async(c,rec)=>{ saved.push(rec); const i=ctx.state.tasks.findIndex(x=>x.id===rec.id); ctx.state.tasks[i]=rec; } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  ctx.saved=saved; ctx.t=k=>ctx.state.tasks.find(x=>x.planKey===k);
  return ctx;
}
const T=(k,st,extra)=>Object.assign({ id:'p2_p_'+k, dedupeKey:'p2_p_'+k, planKey:k, status:st }, extra||{});

(async()=>{
  // --- Rivulis: montaj 14.12'de elle kapatılmış, KEPÇE KAZMA %15, test 21.12 vadeli ---
  let c=mk('2026-12-23', {planIB:'2026-12-01', planMovedAt:'2026-12-14'},
    [T('montaj','tamamlandi',{completedAt:'2026-12-14', dueDate:'2026-12-14'}), T('test','yapilacak',{dueDate:'2026-12-21', planDue:'2026-12-21'})],
    [{row:{name:'KEPÇE KAZMA'},pct:15},{row:{name:'HDPE'},pct:0}], '2027-02-26');
  await c.planMontajTutarla(c.state.opportunities[0]);
  assert.strictEqual(c.t('montaj').status,'devam'); assert.strictEqual(c.t('montaj').completedAt,'');
  assert.strictEqual(c.t('montaj').dueDate,'2027-02-26'); assert.strictEqual(c.t('montaj').planDue,'2027-02-26');
  assert(/yeniden açıldı/.test(c.t('montaj').comments[0].text));
  assert.strictEqual(c.t('test').dueDate,'2027-03-05','montaj bitişi + 5 iş günü'); assert.strictEqual(c.t('test').status,'yapilacak');
  const n=c.saved.length; await c.planMontajTutarla(c.state.opportunities[0]); assert.strictEqual(c.saved.length,n,'ikinci tur yazmaz');

  // --- Limak: hiç ilerleme yok → yapılacak; vade geçmişte kalırsa en az bugün+2 iş günü ---
  c=mk('2026-12-23', {}, [T('montaj','tamamlandi',{dueDate:'2026-12-16'}), T('test','beklemede',{dueDate:'2026-12-21', planDue:'2026-12-21'})],
    [{row:{name:'Saha Montaj'},pct:0}], '');
  await c.planMontajTutarla(c.state.opportunities[0]);
  assert.strictEqual(c.t('montaj').status,'yapilacak'); assert.strictEqual(c.t('montaj').dueDate,'2026-12-25');
  assert.strictEqual(c.t('test').dueDate,'2027-01-04','program bitişi yoksa montaj vadesi + 5 iş günü');

  // --- dokunulmayanlar ---
  c=mk('2026-12-23', {}, [T('montaj','onaylandi'), T('test','yapilacak',{dueDate:'2026-12-21', planDue:'2026-12-21'})], [{row:{name:'a'},pct:10}], '2027-02-26');
  await c.planMontajTutarla(c.state.opportunities[0]); assert.strictEqual(c.saved.length,0,'yönetici onaylı montaj açılmaz, test de değişmez');
  c=mk('2026-12-23', {}, [T('montaj','tamamlandi'), T('test','yapilacak',{dueDate:'2026-12-21', planDue:'2026-12-21'})], [], '2027-02-26');
  await c.planMontajTutarla(c.state.opportunities[0]); assert.strictEqual(c.saved.length,0,'saha işleri %100 ise dokunulmaz');
  c=mk('2026-12-23', {}, [T('montaj','devam',{dueDate:'2027-02-26'}), T('test','yapilacak',{dueDate:'2026-12-30', planDue:'2026-12-21'})], [{row:{name:'a'},pct:10}], '2027-02-26');
  await c.planMontajTutarla(c.state.opportunities[0]); assert.strictEqual(c.t('test').dueDate,'2026-12-30','elle değiştirilen vade korunur');
  c=mk('2026-12-23', {planV:1}, [T('montaj','tamamlandi')], [{row:{name:'a'},pct:10}], '2027-02-26');
  await c.planMontajTutarla(c.state.opportunities[0]); assert.strictEqual(c.saved.length,0,'eski plan');

  // --- İSG vadesi: geçiş varsayılanı (14.12 + 5 iş günü = 21.12) → İB−2 iş günü ---
  c=mk('2026-12-23', {planIB:'2027-01-15', planMovedAt:'2026-12-14'}, [T('isg','devam',{dueDate:'2026-12-21', planDue:''})], [], '');
  assert.strictEqual(await c.planGecDueFix('p'),1);
  assert.strictEqual(c.t('isg').dueDate,'2027-01-13'); assert.strictEqual(c.t('isg').planDue,'2027-01-13');
  assert.strictEqual(await c.planGecDueFix('p'),0,'bir kez');
  c=mk('2026-12-23', {planIB:'2027-01-15', planMovedAt:'2026-12-14'}, [T('isg','devam',{dueDate:'2026-12-28', planDue:''})], [], '');
  assert.strictEqual(await c.planGecDueFix('p'),0,'elle girilmiş vade korunur');
  c=mk('2026-12-23', {planIB:'2027-01-15', planMovedAt:'2026-12-14'}, [T('isg','onaylandi',{dueDate:'2026-12-21', planDue:''})], [], '');
  assert.strictEqual(await c.planGecDueFix('p'),0,'kapalı görev');

  // --- geçiş ekranı: elle vade girilmediyse İB'ye bağlı görev plandaki vadeyi alır ---
  assert(/if\(!x\.dueSet\)\{ const pd=_planIbDue\(it, d\.ib\)/.test(fn('planGecApply')));
  assert(/x\.dueSet=true/.test(fn('buildPlanGecModal')));
  assert(/await planGecDueFix\(o\.id\); await ipRowSync/.test(fn('planSync')));
  assert(/await planMontajTutarla\(o\);/.test(fn('ipRowSync')));
  // montaj bitişi hafta sonu / tatile düşerse sonraki iş günü
  { const x=vm.createContext({}); vm.runInContext([fn('ipMontajEnd'),fn('bizAdd'),fn('_isWorkDay'),fn('_toDate'),fn('_toISO'),one(/^function _ymd\(.*$/m),one(/^const TR_SABIT_TATIL.*$/m),(()=>{ const i=html.indexOf('const TR_DINI_TATIL = {'); return html.slice(i, html.indexOf('\n};\n',i)+4); })()].join('\n'), x);
    x.ipSahaRows=()=>[{end:'2027-01-10'},{end:'2027-01-17'}]; assert.strictEqual(x.ipMontajEnd({}),'2027-01-18','pazar → pazartesi');
    x.ipSahaRows=()=>[{end:'2026-12-31'},{end:'2027-01-01'}]; assert.strictEqual(x.ipMontajEnd({}),'2027-01-04','yılbaşı + hafta sonu → pazartesi');
    x.ipSahaRows=()=>[{end:'2027-02-10'}]; assert.strictEqual(x.ipMontajEnd({}),'2027-02-10','iş günü aynı kalır');
    x.ipSahaRows=()=>[]; assert.strictEqual(x.ipMontajEnd({}),''); }
  console.log('✅ montaj / test / İSG vade tutarlılık testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
