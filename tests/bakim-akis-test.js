// Bakım planı: sabit plan (ziyaret atlanmaz), ±15 gün penceresi, icra zorunlu, gerçek ziyaret tarihi
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=n=>{ const m=html.match(new RegExp('^(async )?function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
const line=n=>html.match(new RegExp('^const '+n+' *=.*$','m'))[0];
const ctx={state:{currentUser:{isAdmin:false,displayName:'ZT'}}, PUAN_DUZELTME_YIL:2027}; vm.createContext(ctx);
let toasts=[], saved=null, cevap=[];
Object.assign(ctx,{ today:()=>'2027-04-20', showToast:m=>toasts.push(m), prompt:()=>cevap.shift(), confirm:()=>true, setState:()=>{}, stamp:()=>({}),
  persistMaint:async d=>{saved=d;}, autoCreateTask:()=>{}, _custName:()=>'', maintOccurrenceLabel:()=>'', maintInvoiceDesc:()=>'', clHasFreshCompleted:(a,b,since)=>{ctx._since=since; return true;},
  SYS_META:{gazli:{l:'Gazlı'}} });
vm.runInContext([line('MAINT_TASK_LEAD_DAYS'),line('MAINT_WINDOW_DAYS'),
  ...['_ymd','_toDate','_toISO','_toTR','_addDay','_addMonth','_diffDays','_isSaneISODate','mtFreqMonths','mtRecordNextDue','mtSystemsDueOn','mtGenerateSchedule','mtAdvanceSystem','mtCompleteVisit','mtRemainingDates',
      'maintHasSystems','maintHistory','maintNextDue','maintIcraActive','maintTooEarly','maintEarlyMsg','maintAskVisitDate','maintReportSince','clLatestCompletedAt','maintStartIcra','maintOpenVisitReport','maintIsTracked','taskDueLimit','maintVisitDone','maintAddManualHistory'].map(fn)].join('\n'), ctx);
ctx._diffDays=d=>Math.round((Date.parse(d)-Date.parse(ctx.today()))/864e5);
let pass=0, fail=0;
const eq=(ad,b,v)=>{ if(JSON.stringify(b)===JSON.stringify(v)) pass++; else { fail++; console.log('✗',ad,'beklenen',JSON.stringify(b),'bulunan',JSON.stringify(v)); } };
const S=(due,n,freq)=>({sysKey:'gazli',freq:freq||'6aylik',due,doneCount:n||0,lastDone:''});
const adv=(s,base,end)=>{const r=ctx.mtAdvanceSystem(s,base,end); return [r.due,r.doneCount];};
(async()=>{
eq('sözleşme başında yapılan ilk bakımdan sonra sıradaki Nisan', ['2027-04-15',1], adv(S('2026-10-15'),'2026-10-15','2027-10-15'));
eq('Nisan yapılınca yıllık 2 bakım tamam', ['',2], adv(S('2027-04-15',1),'2026-10-15','2027-10-15'));
eq('olağan 3 aylık ilerleme aynı', ['2026-08-28',1], adv(S('2026-05-28',0,'3aylik'),'2026-02-28','2027-02-28'));
eq('elle 5 gün öne alınan vade aynı ziyareti tekrarlamaz', ['2026-08-28',1], adv(S('2026-05-23',0,'3aylik'),'2026-02-28','2027-02-28'));
eq('kalan tarihler güncel vadeden başlar', ['2027-04-15'], ctx.mtRemainingDates(S('2027-04-15',1),'2026-10-15','2027-10-15'));
eq('±15: 15 gün önce açık, 16 gün önce yönetici', [false,true], [ctx.maintTooEarly('2027-05-05'), ctx.maintTooEarly('2027-05-06')]);
const M={id:'m',mtBaseDate:'2026-10-15',mtEndDate:'2027-10-15',mtSystems:[S('2027-04-15',0)],mtNextDue:'2027-04-15',mtHistory:[]};
saved=null; cevap=['not']; await ctx.maintVisitDone(M);
eq('icra başlatılmadan tamamlanmaz', [null,true], [saved, /İcra/.test(toasts.pop())]);
const I={...M, mtIcra:{due:'2027-04-15',at:'2027-04-18'}};
saved=null; cevap=['25.04.2027','x']; await ctx.maintVisitDone(I);
eq('ileri tarih kabul edilmez', null, saved);
saved=null; cevap=['18.04.2027','x']; await ctx.maintVisitDone(I);
eq('geçmişe gerçek tarih ve plan tarihi yazılır', ['2027-04-18','2027-04-15','2027-04-18','2027-04-18'], [saved.mtHistory[0].at, saved.mtHistory[0].dueAt, saved.mtHistory[0].completedOn, saved.mtLastDone]);
eq('rapor bu icradan sonra imzalanmış olmalı', '2027-04-18', ctx._since);
saved=null; cevap=['1','18.04.2027','']; await ctx.maintAddManualHistory(M,M);
eq('geçmiş kaydı yalnız yönetici ekler', null, saved);
ctx.state.currentUser.isAdmin=true; saved=null; cevap=['1','28.08.2027','']; await ctx.maintAddManualHistory(M,M);
eq('geçmiş kaydı ileri tarih almaz', null, saved);
saved=null; cevap=['1','10.04.2027','']; await ctx.maintAddManualHistory(M,M);
eq('geçmiş kaydı raporsuz işaretlenir', [true,'2027-04-10'], [saved.mtHistory[0].manual, saved.mtHistory[0].completedOn]);
eq('bakım görevinin son günü vade+15 (2027)', ['2027-04-30','2026-04-15','2027-04-15'], [ctx.taskDueLimit({id:'auto_maint_m_x',dueDate:'2027-04-15'}), ctx.taskDueLimit({id:'auto_maint_m_x',dueDate:'2026-04-15'}), ctx.taskDueLimit({id:'t1',dueDate:'2027-04-15'})]);
// Rönesans biçimli kayıt: önceki ziyaret 15.10 girilmiş, raporu 15.12'de imzalanmış → yeni icra ESKİ raporu açmamalı
{ let acilan=null;
  Object.assign(ctx,{ setState:v=>{ if(v.modal) acilan=v.modal.item; }, normChecklist:c=>c, genId:()=>'yeni', clLoadItems:()=>{}, maintOccurrenceLabel:()=>'' });
  vm.runInContext(fn('clHasFreshCompleted'), ctx);
  ctx.state.checklists=[{id:'eski',linkType:'maintenance',linkId:'r',formType:'bakim',status:'tamam',createdAt:'2026-12-15',completedAt:'2026-12-15'}];
  const R={...M, id:'r', mtLastDone:'2026-10-15'};
  await ctx.maintStartIcra(R);
  eq('yeni icrada eski imzalı rapor açılmaz', 'yeni', acilan&&acilan.id);
  const R2={...R, mtIcra:{due:'2027-04-15',at:'2027-04-20'}};
  ctx.state.checklists.push({id:'bu',linkType:'maintenance',linkId:'r',formType:'bakim',status:'tamam',createdAt:'2027-04-20',completedAt:'2027-04-20'});
  await ctx.maintStartIcra(R2);
  eq('bu icranın imzalı raporu yeniden açılır', 'bu', acilan.id);
  saved=null; cevap=['18.04.2027','x']; await ctx.maintVisitDone(R2);
  eq('ziyaret rapor imzasından önceki güne girilebilir', '2027-04-18', saved&&saved.mtLastDone);
}
// Geçmiş kaydı da plan tarihini güncel vadeden alır (Nisan atlanmaz)
saved=null; cevap=['2','20.04.2027','']; await ctx.maintAddManualHistory({...M,mtSystems:[S('2027-04-15',1)]},{...M,mtSystems:[S('2027-04-15',1)]});
eq('elle 2. bakımın planlanan tarihi Nisan', ['2027-04-15',''], [saved&&saved.mtHistory[0].dueAt, saved&&saved.mtSystems[0].due]);
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);
})();
