// Performansım → "Puanını yükselten işler": kişiye atanmış her açık görev (saha raporu görevi dahil) önerilir.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const T=(id,x)=>Object.assign({id, assignedTo:'Servet', fiscalYear:2026, status:'yapilacak', title:id, dueDate:'2026-12-23'}, x||{});
const ctx={ SAHA_RAPOR_KEY:'saha_rapor_', normTask:t=>t, recFY:t=>t.fiscalYear, taskPerfYear:t=>t.fiscalYear,
  state:{ tasks:[
    T('rapor',{dedupeKey:'saha_rapor_p_2026-12-22', perfDisi:true, title:'📋 Saha raporu gir — Rivulis', priority:'yuksek'}),
    T('kepce',{ipRowId:'r1', title:'🔧 KEPÇE KAZMA'}),
    T('montaj',{planKey:'montaj', dueDate:'2027-02-10'}),
    T('vadesiz',{dueDate:''}),
    T('yeniTur',{dedupeKey:'gelecekte_eklenecek_x'}),          // sonradan eklenen görev türü de gelir
    T('onayBekler',{status:'tamamlandi', needsApproval:true}),
    T('kapali',{status:'onaylandi'}), T('iptal',{status:'iptal'}), T('silinen',{deletedAt:'2026-12-20'}), T('tasinan',{planMoved:true}),
    T('baskasi',{assignedTo:'Mehmet'}), T('eskiYil',{fiscalYear:2025}),
  ]}};
ctx.taskIsClosed=t=>t.status==='onaylandi'||t.status==='iptal'||(t.status==='tamamlandi'&&!t.needsApproval);
vm.createContext(ctx);
vm.runInContext(fn('perfMeOpenTasks')+fn('perfTaskEtki')+fn('perfTaskNasil'), ctx);
const me={displayName:'Servet', department:'saha'};
const ids=ctx.perfMeOpenTasks(me,2026).map(t=>t.id).sort();
assert.deepStrictEqual(ids, ['kepce','montaj','rapor','vadesiz','yeniTur']);
const byId=id=>ctx.state.tasks.find(t=>t.id===id);
assert.strictEqual(ctx.perfTaskEtki(byId('rapor'),me),'Saha raporu');
assert.strictEqual(ctx.perfTaskEtki(byId('kepce'),me),'Termin uyumu');
assert.strictEqual(ctx.perfTaskEtki(byId('montaj'),me),'Görev disiplini');
assert.strictEqual(ctx.perfTaskEtki({title:'Tahsilat — X'},{department:'muhasebe'}),'Tahsilat');
assert.strictEqual(ctx.perfTaskEtki({dedupeKey:'sevk_talebi_1'},{department:'stok'}),'Sevk süresi');
assert.strictEqual(ctx.perfTaskEtki({dedupeKey:'teklif_takip_1'},{department:'satis'}),'Teklif takip');
assert(/Saha raporunu/.test(ctx.perfTaskNasil(byId('rapor'),me,false)));
assert(/% bitti/.test(ctx.perfTaskNasil(byId('kepce'),me,false)));
// Bant: tüm gecikmiş/bu hafta/sıradaki görevler (5 sınırı yok), etiketinde kriter
const r=fn('renderPerfMe');
assert(/const openT = perfMeOpenTasks\(me, fy\)/.test(r));
assert(/overdue\.forEach\(/.test(r) && /soon\.forEach\(/.test(r) && /later\.forEach\(/.test(r));
assert(!/overdue\.slice\(0,5\)|soon\.slice\(0,5\)/.test(r));
assert(/perfTaskEtki\(t,me\)/.test(r));
console.log('✅ Performansım görev önerisi testleri geçti');
