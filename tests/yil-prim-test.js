// Prim her yıl sıfırlanır: satış kazanıldığı yıla, görev vadesinin yılına, teklif süresi gönderildiği yıla,
// saha raporu yalnız o yılın günlerine yazılır. Gerçek fonksiyonlar index.html'den alınır.
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=n=>{ const m=html.match(new RegExp('^(async )?function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
const line=n=>html.match(new RegExp('^const '+n+' *=.*$','m'))[0];
const RD=Date; let NOW=new RD(2027,2,31,12).getTime();
class FD extends RD{ constructor(...a){ if(!a.length) super(NOW); else super(...a); } static now(){ return NOW; } }
const ctx={state:{}, Date:FD, PUAN_DUZELTME_YIL:2027, _PAY:null, _QW:null}; vm.createContext(ctx);
vm.runInContext([line('_LOST_STAGES'), line('_CARRY_OPEN_STAGES'),
  'function _yazildi(){return false;} function activeFiscalYear(){return 2027;} function today(){return new Date().toISOString().slice(0,10);}',
  'function normTask(t){return t;} function projStage(o){return o.execStage||"teknik";}',
  'function taskIsClosed(t){return t.status==="onaylandi"||(t.status==="tamamlandi"&&!t.needsApproval);}',
  line('TR_SABIT_TATIL'), html.match(/^const TR_DINI_TATIL = \{[\s\S]*?\n\};/m)[0],
  ...['_ymd','_isWorkDay','_toISO','_toDate','winYear','recFY','filterFY','_svcIsWon','_periodYear','_monthNum','_pOppDate','_pOppFY','_pOppFYMonth','_pInPeriod','_pYtdInPeriod','_pWonYtd',
      '_erkenBitti','taskDueLimit','taskPerfDate','taskPerfYear','taskVisibleInFY','_perfTasks','_closedForPerf','_takenAwayCount','_selfDroppedCount','taskDueLimit','personelTaskStats','personelTaskPunctual','_pTaskOnTimeBy','_pPropOnTime','projSiteWorkdays','_postponedIn','oppsForFY'].map(fn)].join('\n'), ctx);
let pass=0, fail=0;
const eq=(ad,b,v)=>{ if(JSON.stringify(b)===JSON.stringify(v)) pass++; else { fail++; console.log('✗',ad,'beklenen',JSON.stringify(b),'bulunan',JSON.stringify(v)); } };
const N='ZT', S=ctx.state;
// 1) Kazanım yılı
const won={id:'o',stage:'KAZANILDI',fiscalYear:2026,createdAt:'2026-11-01',wonAt:'2027-02-01'};
eq('2026 açılan 2027 kazanım → 2027', [2027,true,false], [ctx._pOppFY(won), ctx._pWonYtd(won,'2027-03'), ctx._pWonYtd(won,'2026-12')]);
eq('kazanım ayı korunur (Ocak dönemine girmez)', false, ctx._pWonYtd(won,'2027-01'));
eq('2026 kazanımı 2027ye sızmaz', [false,true], (o=>[ctx._pWonYtd(o,'2027-03'),ctx._pWonYtd(o,'2026-12')])({stage:'KAZANILDI',fiscalYear:2026,wonAt:'2026-06-01'}));
eq('elle taşınmış kazanım da kazanıldığı yılda', 2026, ctx._pOppFY({stage:'KAZANILDI',fiscalYear:2027,wonAt:'2026-12-01'}));
eq('servis: kazanıldığı yıl', 2027, ctx.recFY({status:'Kazanıldı',fiscalYear:2026,wonAt:'2027-02-01'}));
eq('tarihsiz eski servis damgasında kalır', 2026, ctx.recFY({status:'Kazanıldı',fiscalYear:2026}));
// 2) Görev
const T=(id,due,done,fy,x)=>Object.assign({id,assignedTo:N,title:'x',fiscalYear:fy,createdAt:fy+'-12-01',dueDate:due,completedAt:done,status:done?'tamamlandi':'yapilacak'},x||{});
S.tasks=[T('a','2027-02-01','2027-02-01',2026)];
eq('2026 açılan 2027 vadeli görev 2027de', [1,0], [ctx.personelTaskStats(N,'2027-03',true).done, ctx.personelTaskStats(N,'2026-12',true).done]);
eq('zamanında teslim de 2027de', 1, ctx.personelTaskPunctual(N,'2027-03',true));
eq('tip görev ölçümü de 2027de', 1, ctx._pTaskOnTimeBy(N,'2027-03',()=>true));
eq('kapanmış olsa da 2027 listesinde', true, ctx.taskVisibleInFY(S.tasks[0],2027));
// 1.1.2027 kullanıcı kuralı: vade yılından ÖNCE bitirilen iş, bitirildiği yılın
const yil=(period)=>[ctx.personelTaskStats(N,period,true).done, ctx._pTaskOnTimeBy(N,period,()=>true)];
for(const onay of [false,true]){
  S.tasks=[T('e','2027-01-15','2026-12-17',2026,{needsApproval:onay})];
  eq('erken biten 2027 vadeli görev 2026da (onay '+onay+')', [2026,[1,1],[0,null]], [ctx.taskPerfYear(S.tasks[0]), yil('2026-12'), yil('2027-03')]);
  eq('erken biten 2026 listesinde, 2027de değil (onay '+onay+')', [true,onay], [ctx.taskVisibleInFY(S.tasks[0],2026), ctx.taskVisibleInFY(S.tasks[0],2027)]);
}
S.tasks=[T('f','2027-01-15',null,2026,{status:'yapilacak',completedAt:'2026-12-17'})];
eq('yeniden açılan görevin eski bitiş tarihi sayılmaz', 2027, ctx.taskPerfYear(S.tasks[0]));
ctx._QW={from:'2026-10'}; S.tasks=[T('g','2027-01-15','2026-12-17',2026)];
eq('çeyrek hesabında da 2026', 1, ctx.personelTaskStats(N,'2026-12',true).done); ctx._QW=null;
S.tasks=[T('b','2026-12-20','2027-01-10',2026)];
eq('vadesi 2026, 2027de biten: 2026da geç, 2027de yok', [0,null], [ctx._pTaskOnTimeBy(N,'2026-12',()=>true), ctx._pTaskOnTimeBy(N,'2027-03',()=>true)]);
S.tasks=[T('c','2026-06-01',null,2026)];
eq('2026 açık gecikmiş görev 2027 primine girmez', null, ctx.personelTaskStats(N,'2027-03',true).ratio);
S.tasks=[T('d','',null,2026)];
eq('vadesiz açık görev açıldığı yılda', 2026, ctx.taskPerfYear(S.tasks[0]));
// 3) Teklif süresi
const P=(x)=>Object.assign({preparedBy:N,fiscalYear:2026,createdAt:'2026-12-20',status:'Gönderildi'},x);
S.proposals=[P({sentDate:'2027-01-05',validUntil:'2027-01-10'})];
eq('2027de gönderilen 2027de, zamanında', 1, ctx._pPropOnTime(N,'2027-03'));
S.proposals=[P({status:'Hazırlanıyor',validUntil:'2027-02-01'})];
eq('gönderilmemiş, vadesi 2027: 2027de geç', 0, ctx._pPropOnTime(N,'2027-03'));
S.proposals=[P({status:'Hazırlanıyor',validUntil:'2026-12-25'})];
eq('gönderilmemiş, vadesi 2026: 2027ye girmez', null, ctx._pPropOnTime(N,'2027-03'));
// 4) Saha günleri
const pr={execStage:'montaj',execStartedAt:'2026-10-01',execStageHistory:[{stage:'saha',at:'2026-10-01'}]};
eq('yalnız 2027 iş günleri; yılbaşı ve Ramazan sayılmaz (Ocak–Mart = 59)', 59, ctx.projSiteWorkdays(pr,'2027-01-01','2027-03-31'));
eq('1 Ocak tatilinde rapor beklenmez', 0, ctx.projSiteWorkdays(pr,'2027-01-01','2027-01-01'));
eq('2026 sayımı değişmez (29 Ekim dahil hafta içi)', 1, ctx.projSiteWorkdays(pr,'2026-10-29','2026-10-29'));
eq('sınır verilmezse eskisi gibi birikimli', true, ctx.projSiteWorkdays(pr)>64);
// 5) Açık fırsatlar
S.opportunities=[{id:'acik',stage:'SICAK-1',fiscalYear:2026},{id:'ert',stage:'ERTELENDİ',fiscalYear:2026},{id:'eskiKaz',stage:'KAZANILDI',fiscalYear:2026,wonAt:'2026-05-01'},
  {id:'eskiKayip',stage:'KAÇTI',fiscalYear:2026,closedAt:'2026-05-01'},{id:'yeniKayip',stage:'KAÇTI',fiscalYear:2026,closedAt:'2027-02-01'},{id:'yeniKaz',stage:'KAZANILDI',fiscalYear:2026,wonAt:'2027-02-01'}];
eq('2027 fırsat listesi (ertelenen gelmez)', ['acik','yeniKayip','yeniKaz'], ctx.oppsForFY(2027).map(o=>o.id));
S.opportunities[1].stageAt='2027-03-01T10:00:00Z';
eq('2027de ertelenen 2027 listesinde kalır', true, ctx.oppsForFY(2027).some(o=>o.id==='ert'));
S.opportunities[1].stageAt='2026-03-01T10:00:00Z';
eq('2026da ertelenen gelmez', false, ctx.oppsForFY(2027).some(o=>o.id==='ert'));
S.opportunities[1].fiscalYear=2027;
eq('elle taşınan ertelenen 2027de görünür', true, ctx.oppsForFY(2027).some(o=>o.id==='ert'));
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);
