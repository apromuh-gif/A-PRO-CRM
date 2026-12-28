// TARAYICI DÜZENEĞİ — yıl kapanışı ve arşiv görünümü, GERÇEK fonksiyonlar + bellek içi sahte veritabanı ile. HİÇBİR KAYIT YAZILMAZ.
// Yalnız localhost. index.html açılır (giriş yapılmaz), konsola: await eval(await (await fetch('/tests/yil-kapanis-harness.js')).text())
// Sahte veritabanı db.collection/db.batch yerine geçer; arşiv yazma engelinin kendisi canlı SDK prototipleri üzerinde ayrıca sınanır.
(async function(){
if(typeof window==='undefined' || typeof state==='undefined'){ console.log('Bu düzenek tarayıcıda, yerel CRM sayfasında çalışır (dosyanın başındaki nota bakın).'); return; }
if(!['localhost','127.0.0.1'].includes(location.hostname)) return JSON.stringify({durdu:'Güvenlik: yalnız localhost.'});
const RD=Date, real={ coll:db.collection, batch:db.batch, fetch:window.fetch, toast:window.showToast, confirm:window.confirm, live:window.taskLiveStart, stop:window.taskLiveStop, render:window.render, sync:window.syncAllCustomersToTeklif, pa:window.loadProfitActuals, kpi:window.loadPerfKpi, prim:window.personelPrim };
const eski=Object.assign({}, state);
let pass=0, fail=0; const res=[], toasts=[];
const eq=(ad,b,v)=>{ if(JSON.stringify(b)===JSON.stringify(v)) pass++; else { fail++; res.push(ad+' — beklenen '+JSON.stringify(b)+', bulunan '+JSON.stringify(v)); } };
const gun=iso=>{ const t=new RD(iso+'T12:00:00').getTime(); window.Date=class extends RD{ constructor(...a){ if(!a.length) super(t); else super(...a); } static now(){ return t; } }; };
const M=new Map();   // yol → veri
const clone=x=>JSON.parse(JSON.stringify(x));
const docRef=path=>({ path, id:path.split('/').pop(), set:async d=>{ M.set(path,clone(d)); }, get:async()=>({ exists:M.has(path), data:()=>M.has(path)?clone(M.get(path)):undefined }), collection:n=>colRef(path+'/'+n) });
const colRef=path=>{ const q={ doc:id=>docRef(path+'/'+id), where:()=>q, orderBy:()=>q, limit:()=>q, onSnapshot:()=>()=>{},
  get:async()=>{ const docs=[...M.keys()].filter(k=>k.startsWith(path+'/') && k.slice(path.length+1).indexOf('/')<0).map(k=>({ id:k.split('/').pop(), data:()=>clone(M.get(k)) })); return { docs, empty:!docs.length, forEach:f=>docs.forEach(f) }; } }; return q; };
const ADMIN={ email:'zt@t.local', displayName:'ZT Yönetici', isAdmin:true, department:'satis', active:true };
const SATIS={ email:'zs@t.local', displayName:'ZT Satış', isAdmin:false, department:'satis', active:true };
const seed=(c,list)=>list.forEach(r=>M.set(c+'/'+r.id, clone(r)));
const F=(id,x)=>Object.assign({ id, title:'ZT '+id, customerId:'c1', value:1000, stage:'SICAK-1', assignedTo:SATIS.displayName, fiscalYear:2026, createdAt:'2026-03-01', probability:50 }, x||{});
const ozet=()=>JSON.stringify([oppsForFY(2026).map(o=>[o.id,o.stage,o.value]).sort(), tasksForFY(2026).map(t=>[t.id,t.status]).sort(), proposalsForFY(2026).map(p=>[p.id,p.status]).sort(), servicesForFY(2026).map(s=>[s.id,s.status]).sort()]);
const dash=()=>{ state.tab='dashboard'; const el=renderDashboardAdmin(); el.querySelectorAll('select,option,datalist').forEach(n=>n.remove()); return el.textContent; };
try{
  seed('customers',[{id:'c1',firmName:'ZT Firma'}]);
  seed('users',[ADMIN,SATIS]);
  seed('evaluations',[{id:'e1',personName:ADMIN.displayName,personEmail:ADMIN.email,period:'2026-12',managerScore:4,criteria:{}},{id:'e2',personName:SATIS.displayName,personEmail:SATIS.email,period:'2026-06',managerScore:4,criteria:{}}]);
  M.set('settings/primLedger',{2026:{[SATIS.email]:{paid:300,quarters:{1:{amount:300,date:'2026-04-02'}}}}});
  seed('opportunities',[F('acik'),F('kayip'),F('ert'),F('kazan',{quotationId:'q1',value:5000}),F('silinecek',{value:777}),F('eskiKazanim',{stage:'KAZANILDI',wonAt:'2026-05-01',value:2000})]);
  seed('tasks',[{id:'t1',title:'ZT görev',assignedTo:SATIS.displayName,status:'yapilacak',dueDate:'2026-12-20',fiscalYear:2026,createdAt:'2026-12-01'}]);
  db.collection=n=>colRef(n);
  db.batch=()=>{ const ops=[]; return { set:(r,d)=>ops.push([r,d]), commit:async()=>{ for(const [r,d] of ops) await r.set(d); } }; };
  window.fetch=async()=>({ ok:true, json:async()=>({success:true,data:[]}), text:async()=>'' });
  window.showToast=m=>toasts.push(String(m)); window.confirm=()=>true;
  window.taskLiveStart=()=>{}; window.taskLiveStop=()=>{}; window.syncAllCustomersToTeklif=()=>{};
  window.loadProfitActuals=async()=>{ state.profitStatus='ok'; state.profitByRep={}; state.revenueByRep={}; state.svcProfit={}; return {}; };
  window.loadPerfKpi=async y=>{ state.perfKpi=state.perfKpi||{}; state.perfKpiStatus=state.perfKpiStatus||{}; state.perfKpi[y]={projects:[]}; state.perfKpiStatus[y]='ok'; return state.perfKpi[y]; };
  gun('2026-12-31');
  Object.assign(state,{ currentUser:ADMIN, users:[ADMIN,SATIS], view:'app', loading:false, activeFiscalYear:2026, fiscalYear:2026, viewYear:null, testMode:false, sandbox:false, modal:null, primLedger:{}, evaluations:[], trash:{}, yearCloses:[], targetsByYear:{2026:{company:100000,serviceCompany:0,reps:{},serviceReps:{},profitReps:{},activityReps:{}}}, targets:{company:100000,reps:{}} });
  await loadAllData();
  const onceOzet=ozet(), onceDash=dash();
  // Prim hesabının kendisi perf-prim-ui-harness'ta sınanır; burada kapanışın hesabı deftere AYNEN yazdığı sınanır.
  const gercekPrim=window.personelPrim;
  window.personelPrim=(u)=>({ base:u.email===SATIS.email?5000:0, pass:true, thisQuarterPayable:900, earnedToDate:1200, skor:0.82, coverage:0.9, profitMissing:false, kpiMissing:false, failReason:'' });
  // 1) Eksik varken kapanmaz
  let rep=await yearCloseReport(2026);
  eq('1 haziran puanı Q4 sayılmaz', true, rep.problems.some(p=>p.startsWith('ZT Satış: 4. çeyrek')));
  eq('1 deneme yılında Tam Prim uyarısı çıkmaz', [], rep.noBase);
  eq('1 yönetici puanı eksikken engellenir', [true,false], [rep.problems.some(p=>p.includes('yönetici puanı')), await closeYear(rep)]);
  eq('1 hiçbir kopya yazılmadı', 0, [...M.keys()].filter(k=>k.startsWith('yearCloses')).length);
  M.set('evaluations/e3',{id:'e3',personName:SATIS.displayName,personEmail:SATIS.email,period:'2026-11',managerScore:4,criteria:{}});
  rep=await yearCloseReport(2026);
  eq('1 puan girilince eksik kalmaz', [], rep.problems);
  // pencere açıkken veri değişirse tutar yeniden onaylatılır
  const eskiRep=JSON.parse(JSON.stringify(rep)); eskiRep.rows.forEach(r=>r.amount=1);
  eq('1 bayat tutarla kapanmaz', false, await closeYear(eskiRep));
  // 2) Kapanış
  eq('2 yıl kapandı', true, await closeYear(rep));
  const man=yearCloseOf(2026);
  eq('2 kopya sayıları', [6,1,'2026-12-31'], [man.counts.opportunities, man.counts.tasks, man.closedAt]);
  const kayit=(M.get('settings/primLedger')[2026]||{})[SATIS.email]||{quarters:{}};
  eq('2 2026 deneme yılı: Q4 yazılmaz, Q1 korunur', [undefined,300], [kayit.quarters[4], kayit.quarters[1].amount]);
  eq('2 2026 deneme yılı: kapanış tutarları 0', true, rep.rows.every(r=>r.amount===0));
  eq('2 Tam Primi olmayana kayıt yok', undefined, (M.get('settings/primLedger')[2026]||{})[ADMIN.email]);
  eq('2 müşteri kopyada', 1, man.counts.customers);
  // 3) 2027'de canlı kayıtlar değişir
  gun('2027-02-10'); state.activeFiscalYear=2027; state.fiscalYear=2027;
  const patch=(id,x)=>M.set('opportunities/'+id, Object.assign(M.get('opportunities/'+id), x));
  patch('kayip',{stage:'KAÇTI',closedAt:'2027-02-01'}); patch('ert',{stage:'ERTELENDİ',stageAt:'2027-02-01T00:00:00Z'}); patch('kazan',{stage:'KAZANILDI',wonAt:'2027-02-01'}); patch('acik',{value:99999}); M.delete('opportunities/silinecek');
  M.set('tasks/t1', Object.assign(M.get('tasks/t1'),{status:'tamamlandi',completedAt:'2027-02-02'}));
  await loadAllData(); state.targetsByYear[2026]={company:1,reps:{},serviceReps:{}};
  eq('3 kapanış olmasaydı 2026 görünümü değişirdi', false, ozet()===onceOzet);
  // 4) Arşiv görünümü
  await setViewYear(2026);
  eq('4 arşivde', [true,2026,'2026-12-31'], [!!state.archive, activeFiscalYear(), today()]);
  eq('4 2026 listeleri kapanıştakiyle aynı', onceOzet, ozet());
  eq('4 2026 gösterge paneli aynı', onceDash, dash());
  eq('4 salt okunur şeridi', true, (()=>{ render(); const b=document.getElementById('apro-past-view'); return !!b && b.textContent.includes('salt okunur'); })());
  // 5) Kapatılmış yılda yazma engeli (gerçek SDK prototipleri: istek ağa çıkmadan reddedilir)
  const sahte=db.collection; db.collection=real.coll; const sb=db.batch; db.batch=real.batch;
  const dene=async f=>{ try{ await f(); return 'YAZILDI'; }catch(e){ return /salt okunur/.test(e.message)?'engellendi':e.message; } };
  eq('5 set/update/delete/add/batch/transaction', ['engellendi','engellendi','engellendi','engellendi','engellendi','engellendi'], [
    await dene(()=>db.collection('zt').doc('x').set({a:1})), await dene(()=>db.collection('zt').doc('x').update({a:1})), await dene(()=>db.collection('zt').doc('x').delete()),
    await dene(()=>db.collection('zt').add({a:1})), await dene(()=>{ const b=db.batch(); b.set(db.collection('zt').doc('x'),{a:1}); return b.commit(); }), await dene(()=>db.runTransaction(async()=>{})) ]);
  eq('5 form kaydı reddedilir', 'engellendi', await dene(()=>saveOpp(Object.assign({}, state.opportunities.find(o=>o.id==='acik'), {value:1}), true)));
  eq('5 kullanıcı uyarılır', true, toasts.some(t=>t.includes('salt okunur')));
  db.collection=sahte; db.batch=sb;
  eq('5 arşivde başlayan arka plan işi yazmaz', ['bitti',false], await (async()=>{ const n=M.size; await planSync(); await maintSyncTask({},{}); await shipReqTaskSync(true); return ['bitti', M.size!==n]; })());
  M.delete('customers/c1');
  // 6) Güncel yıla dönüş: canlı veriler geri gelir
  await setViewYear(0);
  eq('6 güncel yıl canlı', [false,2027,'KAÇTI',false], [!!state.archive, activeFiscalYear(), state.opportunities.find(o=>o.id==='kayip').stage, !!window._archiveLock]);
  eq('6 silinen canlıda yok, hedefler geri', [false,1], [state.opportunities.some(o=>o.id==='silinecek'), state.targetsByYear[2026].company]);
  // 7) Ertelenen, kapanıştan sonra elle 2027'ye taşınabilir; arşiv değişmez
  patch('ert',{fiscalYear:2027}); await loadAllData(); await setViewYear(2026);
  eq('7 taşıma arşivi değiştirmez', onceOzet, ozet());
  await setViewYear(0);
  eq('7 taşınan 2027 listesinde', true, oppsForFY(2027).some(o=>o.id==='ert'));
  await setViewYear(2026);
  eq('7 silinen firma kapatılan yılda adıyla durur', true, state.customers.some(c=>c.id==='c1'));
  await setViewYear(0);
  // kapatılmış yılın puanı onaysız değişmez
  let soruldu=0; window.confirm=()=>{ soruldu++; return false; };
  await personelSaveDoc('evaluations',{id:'e9',period:'2026-12',managerScore:1,criteria:{}});
  eq('7 kapatılan yılın puanı onay ister ve vazgeçilince yazılmaz', [1,false], [soruldu, M.has('evaluations/e9')]);
  window.confirm=()=>true;
  // 8) Çıkışta arşiv kapanır
  await setViewYear(2026); clearViewYear();
  eq('8 çıkışta kilit açılır', [false,false,2027], [!!state.archive, !!window._archiveLock, activeFiscalYear()]);
  // ── 28 Aralık düzeltmeleri ──
  window.confirm=()=>true;
  // 9) "Hedefsiz" işaretli personel kapanışta atlanmaz
  M.set('users/'+SATIS.email, Object.assign(clone(SATIS),{id:SATIS.email, hasTarget:false}));
  M.forEach((v,k)=>{ if(k.indexOf('users/')===0 && v.email===SATIS.email) v.hasTarget=false; });
  state.users=state.users.map(u=>u.email===SATIS.email?Object.assign({},u,{hasTarget:false}):u);
  const rh=await yearCloseReport(2026);
  eq('9 hedefsiz personel kapanış listesinde', true, rh.rows.some(r=>r.u.email===SATIS.email));
  M.forEach((v,k)=>{ if(k.indexOf('users/')===0 && v.email===SATIS.email) v.hasTarget=true; });
  state.users=state.users.map(u=>u.email===SATIS.email?Object.assign({},u,{hasTarget:true}):u);
  // 10) 2027: kaydedilmemiş çeyrekler varken Q4 yazılmaz
  gun('2027-12-31');
  M.set('settings/primLedger',{});
  let r27=await yearCloseReport(2027);
  eq('10 2027: Tam Primi olmayan bildirilir', ['ZT Yönetici'], r27.noBase);
  eq('10 eksik çeyrek kapanışı durdurur', true, r27.problems.some(x=>x.indexOf('ZT Satış: 1., 2., 3. çeyrek')===0));
  M.set('settings/primLedger',{2027:{[SATIS.email]:{quarters:{1:{amount:0},2:{amount:100},3:{amount:0}}}}});
  r27=await yearCloseReport(2027);
  eq('10 çeyrekler tamamsa engel kalkar', false, r27.problems.some(x=>x.indexOf('çeyrek primi kaydedilmemiş')>=0));
  await saveYearEndPrim(r27);
  eq('10 2027 Q4 yazılır', 900, ((M.get('settings/primLedger')[2027][SATIS.email].quarters||{})[4]||{}).amount);
  // 11) Çeyrek kayıt sırası
  const sira=(y,q)=>typeof primSiraEngeli==='function' ? !!primSiraEngeli(y,SATIS,q) : 'fonksiyon yok';
  state.primLedger={};
  eq('11 Q1 kayıtsızken Q2 engellenir', true, sira(2027,2));
  eq('11 Q1 kaydedilebilir', false, sira(2027,1));
  state.primLedger={2027:{[SATIS.email]:{quarters:{1:{amount:10},2:{amount:20}}}}};
  eq('11 sıradaki Q3 kaydedilebilir', false, sira(2027,3));
  eq('11 sonrası kayıtlıyken Q1 yeniden yazılamaz', true, sira(2027,1));
  eq('11 2026 deneme yılında kayıt yok', true, sira(2026,1));
  // 12) Kapatılmış yılda "Vazgeç" → ekrandan hiçbir puan yazılmaz
  window.personelPrim=gercekPrim;
  const MUH={ email:'zm@t.local', displayName:'ZT Muhasebe', isAdmin:false, department:'muhasebe', active:true };
  gun('2027-01-15');
  Object.assign(state,{ users:[ADMIN,MUH], evaluations:[], primLedger:{}, currentUser:ADMIN, testMode:false, yearCloses:[{id:'k',year:2026,complete:true,closedTs:'2026-12-31T10'}] });
  PMOD.perfOpen[MUH.email]=true;
  const kutu=document.createElement('div'); document.body.appendChild(kutu);
  const bekle=()=>new Promise(r=>setTimeout(r,60));
  const yazilan=()=>[...M.values()].filter(v=>v&&v.personEmail===MUH.email).length;
  const ac=()=>{ kutu.innerHTML=''; kutu.appendChild(renderPersonelPerformans('2026-12',true)); toasts.length=0; };
  window.confirm=()=>false; ac();
  let inp=kutu.querySelector('input[type=number]'); inp.value='80'; inp.dispatchEvent(new Event('change')); await bekle();
  eq('12 manuel kriter yazılmaz', [0,false], [yazilan(), toasts.some(t=>t.indexOf('kaydedildi.')>=0)]);
  ac(); const se=kutu.querySelector('select'); se.value='4'; se.dispatchEvent(new Event('change')); await bekle();
  eq('12 yönetici puanı yazılmaz, "kaydedildi" denmez', [0,false], [yazilan(), toasts.some(t=>t.indexOf('kaydedildi.')>=0)]);
  window.confirm=()=>true; ac();
  inp=kutu.querySelector('input[type=number]'); inp.value='80'; inp.dispatchEvent(new Event('change')); await bekle();
  eq('12 onaylanınca yazılır', 1, yazilan());
  kutu.remove(); delete PMOD.perfOpen[MUH.email];
  // 13) Deneme yılı notu çeyrek kapanmadan da görünür
  gun('2026-12-28'); state.yearCloses=[]; state.primLedger={}; state.users=[ADMIN,MUH];
  const pk=renderPersonelPrim('2026-12');
  eq('13 kapanmamış 2026 çeyreğinde deneme yılı notu', true, pk.textContent.indexOf('2026 deneme yılıdır')>=0);
}catch(e){ fail++; res.push('ÇALIŞMA HATASI: '+e.message+' '+String(e.stack||'').split('\n').slice(1,3).join(' | ')); }
finally{
  window.Date=RD; window._archiveLock=false;
  db.collection=real.coll; db.batch=real.batch; window.fetch=real.fetch; window.showToast=real.toast; window.confirm=real.confirm; window.taskLiveStart=real.live; window.taskLiveStop=real.stop; window.syncAllCustomersToTeklif=real.sync; window.loadProfitActuals=real.pa; window.loadPerfKpi=real.kpi; window.personelPrim=real.prim;
  Object.keys(state).forEach(k=>{ if(!(k in eski)) delete state[k]; }); Object.assign(state, eski);
}
return JSON.stringify({pass, fail, failures:res}, null, 1);
})();
