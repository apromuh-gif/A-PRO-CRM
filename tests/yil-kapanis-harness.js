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
  const gercekTx=db.runTransaction, sahteTx=async f=>f({ get:r=>r.get(), set:(r,d)=>r.set(d) }); db.runTransaction=sahteTx;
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
  const sahte=db.collection; db.collection=real.coll; const sb=db.batch; db.batch=real.batch; db.runTransaction=gercekTx;
  const dene=async f=>{ try{ await f(); return 'YAZILDI'; }catch(e){ return /salt okunur/.test(e.message)?'engellendi':e.message; } };
  eq('5 set/update/delete/add/batch/transaction', ['engellendi','engellendi','engellendi','engellendi','engellendi','engellendi'], [
    await dene(()=>db.collection('zt').doc('x').set({a:1})), await dene(()=>db.collection('zt').doc('x').update({a:1})), await dene(()=>db.collection('zt').doc('x').delete()),
    await dene(()=>db.collection('zt').add({a:1})), await dene(()=>{ const b=db.batch(); b.set(db.collection('zt').doc('x'),{a:1}); return b.commit(); }), await dene(()=>db.runTransaction(async()=>{})) ]);
  eq('5 form kaydı reddedilir', 'engellendi', await dene(()=>saveOpp(Object.assign({}, state.opportunities.find(o=>o.id==='acik'), {value:1}), true)));
  eq('5 kullanıcı uyarılır', true, toasts.some(t=>t.includes('salt okunur')));
  db.collection=sahte; db.batch=sb; db.runTransaction=sahteTx;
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
  // 14–17) Bordro/rapor deneme yılı ve test modu çıkışı
  {
    const S={email:'s@t.local',displayName:'S',department:'satis',active:true};
    const kur=y=>{ state.users=[ADMIN,S]; state.yearCloses=[]; state.primLedger={}; state.testMode=false; state.sandbox=false;
      state.evalConfig=JSON.parse(JSON.stringify(DEFAULT_EVAL_CONFIG)); state.evalConfig.satis.primBase=2000;
      state.strategy=JSON.parse(JSON.stringify(DEFAULT_STRATEGY));
      state.targetsByYear={[y]:{company:1000,serviceCompany:0,reps:{S:1000},serviceReps:{},profitReps:{S:20},activityReps:{}}};
      state.profitByRep={S:{[y+'-02']:200}}; state.revenueByRep={S:{[y+'-02']:1000}}; state.profitStatus='ok'; state.perfKpiStatus={[y]:'ok'};
      state.sirketKar={[y]:{oran:20}}; state.sirketKarDurum='ok'; state.profitStatus='ok'; state.svcProfit={revenueByRep:{Z:{[y+'-01']:100}},profitByRep:{Z:{[y+'-01']:40}}}; state.opportunities=[{id:'o1',tahsilat:{odemeler:[{tarih:y+'-02-15',tutar:1000}]},assignedTo:'S',stage:'KAZANILDI',value:1000,wonAt:y+'-02-10',createdAt:y+'-01-10',sector:DEFAULT_STRATEGY.targetSectors[0]}];
      state.proposals=[]; state.tasks=[]; state.appointments=[];
      state.visits=Array.from({length:240},(_,i)=>({id:'v'+i,assignedTo:'S',date:y+'-01-15'}));
      state.evaluations=[{id:'e1',personName:'S',personEmail:S.email,period:y+'-02',managerScore:5,criteria:{}},{id:'e2',personName:'S',personEmail:S.email,period:y+'-03',qScore:5,criteria:{}}]; };   // 2027+: çeyrek puanı
    const bas=(fn,period)=>{ const p=docPaginate, o=docShowOverlay; let cap=[];
      window.docPaginate=b=>{cap=b;return [];}; window.docShowOverlay=()=>{};
      try{ fn(S,period,true); } finally { window.docPaginate=p; window.docShowOverlay=o; }
      const d=document.createElement('div');
      d.innerHTML=cap.map(b=>(b.title||'')+' '+(b.html||'')+' <table>'+(b.rows||[]).join('')+'</table>').join(' | ');
      return {txt:d.textContent, rows:[...d.querySelectorAll('tr')].map(r=>r.textContent)}; };

    kur(2026); gun('2026-12-28');
    let pr=personelPrim(S,'2026-12'), tutar=eur(pr.thisQuarterPayable);
    eq('14 örnek veri kapıyı geçiyor', true, pr.pass && pr.thisQuarterPayable>0);
    let b=bas(printPrimBordro,'2026-12');
    eq('14 2026 bordroda deneme yılı yazar', true, b.txt.indexOf('deneme yılı')>=0);
    eq('14 2026 bordroda ödenecek tutar yok', false, b.rows.some(r=>r.indexOf('ödenecek')>=0 && r.indexOf(tutar)>=0));
    eq('14 2026 bordroda "prim hak edildi" yok', false, b.txt.indexOf('prim hak edildi')>=0);
    let r=bas(printPersonelReport,'2026-12');
    eq('15 2026 raporda deneme yılı yazar', true, r.txt.indexOf('deneme yılı')>=0);
    eq('15 2026 raporda ödenecek tutar yok', false, r.txt.indexOf('ödenecek prim')>=0 || r.txt.indexOf('Yıl başından hak edilen '+eur(pr.earnedToDate))>=0);

    kur(2027); gun('2027-03-10'); b=bas(printPrimBordro,'2027-03'); r=bas(printPersonelReport,'2027-03');
    eq('16 kapanmamış çeyrek bordroda tahmin', true, b.rows.some(x=>x.indexOf('Bu çeyrek tahmini')>=0) && !b.rows.some(x=>x.indexOf('ödenecek')>=0));
    eq('16 kapanmamış çeyrek raporda tahmin', true, r.txt.indexOf('tahmini prim')>=0 && r.txt.indexOf('ödenecek prim')<0);
    kur(2027); gun('2027-04-02'); pr=personelPrim(S,'2027-03'); b=bas(printPrimBordro,'2027-03'); r=bas(printPersonelReport,'2027-03');
    eq('17 kapanmış 2027 çeyreğinde ödenecek tutar basılır', true, b.rows.some(x=>x.indexOf('Bu çeyrek ödenecek')>=0 && x.indexOf(primFmt(pr.thisQuarterPayable,2027))>=0) && pr.thisQuarterPayable>0);
    eq('17 kapanmış 2027 çeyreğinde raporda ödenecek', true, r.txt.indexOf('ödenecek prim')>=0);

    kur(2027); gun('2027-04-02'); state.personelPeriod='2027-03';
    state.primLedger={2027:{'s@t.local':{quarters:{},paid:0}}};
    window.__yukle=window.loadAllData; window.loadAllData=async()=>{};
    personelTestModeToggle('2027-03');
    await savePrimLedger({2027:{'s@t.local':{quarters:{1:{amount:999,date:'2027-04-02'}},paid:999}}});
    await setEvalNA(S,'2027-03','aktivite','deneme');
    await personelTestModeExit(); window.loadAllData=window.__yukle;
    eq('18 test modundan çıkınca sahte prim kaydı kalmaz', 0, state.primLedger[2027]['s@t.local'].paid);
    eq('18 test modundan çıkınca N/A işareti kalmaz', false, !!((state.users.find(u=>u.email===S.email).evalNA||{})[2027]||{}).aktivite);
  }
  // 19–22) Test modunda hiçbir şey yazılmaz (ağ kapalıyken: engellenen yazma hemen döner, engellenmeyen bekler)
  {
    const gercekYukle=window.loadAllData; let yuklendi=0; window.loadAllData=async()=>{ yuklendi++; };
    await db.disableNetwork();
    const hemen=pr=>Promise.race([Promise.resolve(pr).then(()=>'engellendi',()=>'hata'), new Promise(r=>setTimeout(()=>r('yazmaya gitti'),600))]);
    try{
      state.users=[ADMIN,MUH]; state.sandbox=false; state.testMode=false; state.yearCloses=[];
      state.evalConfig=JSON.parse(JSON.stringify(DEFAULT_EVAL_CONFIG)); state.evalConfig.satis.primBase=2000;
      state.strategy=JSON.parse(JSON.stringify(DEFAULT_STRATEGY)); const hedefBoy=state.strategy.minProjectSize;
      personelTestModeToggle('2027-03');
      const ref=Object.getPrototypeOf(db).collection.call(db,'zz_test').doc('t');   // test dosyası db.collection'ı taklit eder; gerçek nesne gerekli
      eq('19 test modunda set engellenir','engellendi', await hemen(ref.set({a:1})));
      eq('19 test modunda update engellenir','engellendi', await hemen(ref.update({a:1})));
      eq('19 test modunda delete engellenir','engellendi', await hemen(ref.delete()));
      const b=db.batch(); b.set(ref,{a:1});
      eq('19 test modunda toplu yazma engellenir','engellendi', await hemen(b.commit()));
      const yanit=await real.fetch.call(window,TEKLIF_APP_URL+'/api/v1/crm/zz-test',{method:'POST'}).then(r=>r.status,()=>0);
      eq('20 test modunda Teklif Programı yazması engellenir', 503, yanit);
      const cfg=JSON.parse(JSON.stringify(state.evalConfig)); cfg.satis.primBase=9999;
      eq('21 ayar kaydı bellekte uygulanır', true, (await Promise.race([saveEvalConfig(cfg), new Promise(r=>setTimeout(()=>r(false),600))])) && state.evalConfig.satis.primBase===9999);
      await Promise.race([saveStrategy(Object.assign({},state.strategy,{minProjectSize:777})), new Promise(r=>setTimeout(r,600))]);
      eq('21 strateji kaydı bellekte uygulanır', 777, state.strategy.minProjectSize);
      state.users=state.users.map(u=>Object.assign({},u,{displayName:'DEGISTI'}));
      await personelTestModeExit();
      eq('22 çıkışta Tam Prim geri döner', 2000, state.evalConfig.satis.primBase);
      eq('22 çıkışta strateji geri döner', hedefBoy, state.strategy.minProjectSize);
      eq('22 çıkışta kullanıcılar geri döner', ADMIN.displayName, state.users[0].displayName);
      eq('22 çıkışta veriler sunucudan yeniden yüklenir', 1, yuklendi);
    } finally { window.loadAllData=gercekYukle; if(state.testMode) await personelTestModeExit(); }
  }
  // 23) Deneme modundan çıkınca ayar, prim defteri, N/A, strateji ve kullanıcılar geri döner
  {
    const gercekYukle=window.loadAllData; window.loadAllData=async()=>{};
    try{
      state.users=[ADMIN,MUH]; state.currentUser=ADMIN; state.sandbox=false; state.testMode=false; state.yearCloses=[]; state.primLedger={};
      state.evalConfig=JSON.parse(JSON.stringify(DEFAULT_EVAL_CONFIG)); state.evalConfig.satis.primBase=2000;
      state.strategy=JSON.parse(JSON.stringify(DEFAULT_STRATEGY)); const boy=state.strategy.minProjectSize;
      sandboxEnter();
      const cfg=JSON.parse(JSON.stringify(state.evalConfig)); cfg.satis.primBase=9999; await saveEvalConfig(cfg);
      await saveStrategy(Object.assign({},state.strategy,{minProjectSize:777}));
      await savePrimLedger({2027:{'x@t.local':{quarters:{1:{amount:5,date:'2027-04-02'}},paid:5}}});
      await setEvalNA(MUH,'2027-03','aktivite','deneme');
      await sandboxExit();
      eq('23 deneme çıkışında Tam Prim', 2000, state.evalConfig.satis.primBase);
      eq('23 deneme çıkışında strateji', boy, state.strategy.minProjectSize);
      eq('23 deneme çıkışında prim defteri', '{}', JSON.stringify(state.primLedger));
      eq('23 deneme çıkışında N/A', false, !!((state.users.find(u=>u.email===MUH.email).evalNA||{})[2027]||{}).aktivite);
    } finally { window.loadAllData=gercekYukle; state.sandbox=false; state.testMode=false; }
  }
  // 24) Kullanıcılar penceresi: test modunda değişiklik yazılmaz, şifre e-postası gitmez, çıkışta geri döner
  {
    const gercekYukle=window.loadAllData; window.loadAllData=async()=>{};
    const yazilan=[]; const oncekiColl=db.collection, oncekiReset=auth.sendPasswordResetEmail; let posta=0;
    db.collection=n=>({doc:id=>({set:async()=>{yazilan.push(n);},delete:async()=>{yazilan.push(n);},get:async()=>({exists:false,data:()=>null})})});
    auth.sendPasswordResetEmail=async()=>{ posta++; };
    try{
      state.users=[ADMIN,MUH]; state.currentUser=ADMIN; state.sandbox=false; state.testMode=false; state.yearCloses=[];
      personelTestModeToggle('2027-03');
      const pencere=buildAdminModal(); const dugmeler=()=>[...pencere.querySelectorAll('button')];
      dugmeler().filter(b=>b.textContent==='Pasif').pop().click();   // ilk satır yöneticinin kendisi await new Promise(r=>setTimeout(r,100));
      eq('24 test modunda kullanıcı bellekte değişir', true, state.users.some(u=>u.active===false));
      eq('24 test modunda kullanıcı yazılmaz', 0, yazilan.length);
      const anahtar=dugmeler().filter(b=>b.textContent==='🔑').pop(); anahtar.click();
      const gonder=dugmeler().find(b=>/Sıfırlama|sıfırlama|Gönder/.test(b.textContent));
      if(gonder){ gonder.click(); await new Promise(r=>setTimeout(r,100)); }
      eq('24 şifre sıfırlama düğmesi bulundu', true, !!gonder);
      eq('24 test modunda şifre e-postası gitmez', 0, posta);
      await personelTestModeExit();
      eq('24 çıkışta kullanıcı geri döner', false, state.users.some(u=>u.active===false));
    } finally { db.collection=oncekiColl; auth.sendPasswordResetEmail=oncekiReset; window.loadAllData=gercekYukle; if(state.testMode) await personelTestModeExit(); }
  }
}catch(e){ fail++; res.push('ÇALIŞMA HATASI: '+e.message+' '+String(e.stack||'').split('\n').slice(1,3).join(' | ')); }
finally{
  window.Date=RD; window._archiveLock=false;
  db.collection=real.coll; db.batch=real.batch; window.fetch=real.fetch; window.showToast=real.toast; window.confirm=real.confirm; window.taskLiveStart=real.live; window.taskLiveStop=real.stop; window.syncAllCustomersToTeklif=real.sync; window.loadProfitActuals=real.pa; window.loadPerfKpi=real.kpi; window.personelPrim=real.prim;
  Object.keys(state).forEach(k=>{ if(!(k in eski)) delete state[k]; }); Object.assign(state, eski);
}
return JSON.stringify({pass, fail, failures:res}, null, 1);
})();
