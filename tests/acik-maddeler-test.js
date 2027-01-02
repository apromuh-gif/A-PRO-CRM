// Açık kalan maddeler (28.12.2026): gizli prim bilgileri, devirle puandan kaçma, teklif katkısı, servis/bakım cirosu,
// otomatik görevler ve 2027'den geçerli puan hataları. 2026 puanları DEĞİŞMEZ.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,'işlev yok: '+name); const nl=html.indexOf('\n',i); const one=html.slice(i,nl);
  if(one.trim().endsWith('}') && one.split('{').length===one.split('}').length) return one+'\n';
  return html.slice(i, html.indexOf('\n}\n',i)+3); };
let fail=0; const test=async(ad,f)=>{ try{ await f(); console.log('  ✓ '+ad); }catch(e){ fail++; console.log('  ✗ '+ad+' — '+String(e.message).split('\n')[0]+(e.actual!==undefined?' ['+e.actual+' != '+e.expected+']':'')); } };
const ctxOf=(names,extra)=>{ const c=Object.assign({_PAY:null, _QW:null, PUAN_DUZELTME_YIL:2027, _fsGet:ref=>ref.get()},extra||{}); vm.createContext(c); vm.runInContext(names.map(fn).join('\n'),c); return c; };
const J=x=>JSON.parse(JSON.stringify(x));
(async()=>{
// ── Gizli prim bilgileri ──
const depo=(hata)=>{ const M={}; const db={collection:c=>({doc:id=>({set:async v=>{ if(hata&&hata(c)) throw new Error('permission-denied'); M[c+'/'+id]=J(v); }, get:async()=>{ if(hata&&hata(c)) throw new Error('permission-denied'); return {exists:!!M[c+'/'+id], data:()=>M[c+'/'+id]}; }, delete:async()=>{ delete M[c+'/'+id]; }}),
  get:async()=>{ if(hata&&hata(c)) throw new Error('permission-denied'); return {docs:Object.keys(M).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1), data:()=>M[k]}))}; }})}; return {M,db}; };
const U={email:'a@t', displayName:'Ali', primBaseByYear:{2027:3000}, evalNA:{2027:{x:{reason:'r'}}}};
await test('kural açıksa Tam Prim ve N/A kullanıcı belgesine yazılmaz', async()=>{
  const {M,db}=depo(); const c=ctxOf(['saveUserRecord'],{db, state:{userPrivateReady:true}});
  await c.saveUserRecord(J(U));
  assert(M['users/a@t'] && !M['users/a@t'].primBaseByYear && !M['users/a@t'].evalNA, 'kullanıcı belgesinde kaldı');
  assert.strictEqual(M['primUser/a@t'].primBaseByYear[2027], 3000); assert(M['evalUser/a@t'].evalNA[2027].x);
});
await test('kural henüz yayınlanmadıysa eski yere yazılır (veri kaybolmaz)', async()=>{
  const {M,db}=depo(); const c=ctxOf(['saveUserRecord'],{db, state:{userPrivateReady:false}});
  await c.saveUserRecord(J(U)); assert.strictEqual(M['users/a@t'].primBaseByYear[2027], 3000); assert(!M['primUser/a@t']);
});
await test('yönetici iki bilgiyi, çalışan yalnız kendi N/A kaydını okur', async()=>{
  const {M,db}=depo(); M['primUser/a@t']={primBaseByYear:{2027:9}}; M['evalUser/a@t']={evalNA:{}};
  const list=[{email:'y@t',isAdmin:true},J(U)];
  const c=ctxOf(['mergeUserPrivate'],{db, state:{}, auth:{currentUser:{email:'y@t'}}});
  const r=await c.mergeUserPrivate(J(list)); assert.strictEqual(r[1].primBaseByYear[2027],9); assert.strictEqual(JSON.stringify(r[1].evalNA),'{}','silinen N/A geri gelmemeli'); assert.strictEqual(c.state.userPrivateReady,true);
  const e=ctxOf(['mergeUserPrivate'],{db, state:{}, auth:{currentUser:{email:'a@t'}}});
  const r2=await e.mergeUserPrivate([{email:'a@t'}]); assert(r2[0].evalNA && !r2[0].primBaseByYear);
  const d=depo(x=>x!=='users'); const k=ctxOf(['mergeUserPrivate'],{db:d.db, state:{}, auth:{currentUser:{email:'y@t'}}});
  const r3=await k.mergeUserPrivate(J(list)); assert.strictEqual(r3[1].primBaseByYear[2027],3000); assert.strictEqual(k.state.userPrivateReady,false);
});
await test('kullanıcı yazan her yol aynı işlevden geçer', async()=>{
  assert(/saveUserRecord\(/.test(fn('setEvalNA')),'N/A'); assert(/await saveUserRecord\(rest\)/.test(html),'kullanıcı penceresi'); assert(/mergeUserPrivate\(/.test(fn('loadUsers')),'yükleme');
});

// ── Devirle puandan kaçma ──
await test('2027: vadesi geçmiş görevi kendisi devreden, devri puanında taşır', async()=>{
  const t={assignedTo:'Veli',status:'devam',perfDisi:true,talep:true,assignmentHistory:[{from:'Ali',to:'Veli',by:'Ali',at:'2027-02-10',overdue:true,dueYear:2027}]};
  const c=ctxOf(['_selfDroppedCount'],{state:{tasks:[t]}, normTask:x=>x, _periodYear:p=>Number(p.slice(0,4))});
  assert.strictEqual(c._selfDroppedCount('Ali','2027-03',()=>true), 1);
  assert.strictEqual(c._selfDroppedCount('Ali','2026-03',()=>true), 0, '2026 değişmez');
  t.assignmentHistory[0].dueYear=2026; assert.strictEqual(c._selfDroppedCount('Ali','2027-03',()=>true), 0,'vadesi 2026 olan görev 2027ye yazılmaz');
  t.assignmentHistory[0].dueYear=2027; t.assignmentHistory[0].overdue=false; assert.strictEqual(c._selfDroppedCount('Ali','2027-03',()=>true), 0);
  assert(/dueYear:/.test(fn('devirKaydi')));
  assert(/overdue, dueYear:/.test(fn('devirKaydi')), 'devirde işaretlenmiyor'); assert(/devirKaydi/.test(fn('taskReassign')));
});

// ── Onay bekleyen, teklif katkısı, kârlılık ──
await test('2027: onay bekleyen iş kapanmış sayılır, 2026 eskisi gibi', async()=>{
  const c=ctxOf(['_erkenBitti','_closedForPerf'],{taskIsClosed:t=>t.status==='onaylandi'});
  const t={status:'tamamlandi',completedAt:'2027-01-05'};
  assert.strictEqual(c._closedForPerf(t,2027),true); assert.strictEqual(c._closedForPerf(t,2026),false); assert.strictEqual(c._closedForPerf({status:'devam'},2027),false);
  for(const f of ['personelTaskStats','personelTaskPunctual','_pTaskOnTimeBy']) assert(/_closedForPerf\(/.test(fn(f)), f);
});
await test('2027: teklif katkısı yalnız kazanan teklifi hazırlayana yazılır', async()=>{
  const state={ proposals:[ {opportunityId:'o',preparedBy:'Ali',createdAt:'2027-01-01',quotationId:'q0'}, {opportunityId:'o',preparedBy:'Veli',createdAt:'2027-02-01',quotationId:'q1'}, {opportunityId:'o',preparedBy:'Can',createdAt:'2027-05-01',quotationId:'q1'} ],
    opportunities:[{id:'o',stage:'KAZANILDI',value:100,quotationId:'q1',wonAt:'2027-03-01'}] };
  const c=ctxOf(['_winningPreparer','_teklifKatkiWonYtd'],{state,_isSalesOpp:()=>true,_pWonYtd:()=>true,_periodYear:p=>Number(p.slice(0,4))});
  assert.strictEqual(c._teklifKatkiWonYtd('Veli','2027-06'),100); assert.strictEqual(c._teklifKatkiWonYtd('Ali','2027-06'),0);
  assert.strictEqual(c._teklifKatkiWonYtd('Can','2027-06'),0,'kazanıldıktan sonra açılan talep sayılmaz');
  assert.strictEqual(c._teklifKatkiWonYtd('Ali','2026-06'),100,'2026 eski kural');
  assert.strictEqual(c._winningPreparer({id:'o',wonAt:'2026-12-01'}),'','kazanmadan sonra açılan ilk talep katkı alamaz');
});
await test('2027: eksi marj puan düşürmez; iptal randevu sayılmaz; geçen yılın açık arızası kalır; kaçan bakım sayılır', async()=>{
  const src=fn('personelAutoMetric');
  assert(/_floor2027\(/.test(src) && /_floor2027\(/.test(fn('personelAnnualRatio')), 'kârlılık tabanı');
  const c=ctxOf(['_floor2027'],{_periodYear:p=>Number(p.slice(0,4))}); assert.strictEqual(c._floor2027(-3,'2027-01'),0); assert.strictEqual(c._floor2027(-3,'2026-01'),-3);
  const d=ctxOf(['_apptCounts'],{_periodYear:p=>Number(p.slice(0,4))});
  assert.strictEqual(d._apptCounts({status:'İptal'},'2027-01'),false); assert.strictEqual(d._apptCounts({status:'Ertelendi'},'2027-01'),false); assert.strictEqual(d._apptCounts({status:'İptal'},'2026-01'),true);
  assert(/_apptCounts\(/.test(src),'aktivite'); assert(/_openFaultCarried\(/.test(src),'arıza'); assert(/_missedMaint\(/.test(src),'bakım');
  const m=ctxOf(['_missedMaint'],{MAINT_WINDOW_DAYS:15, _periodYear:p=>Number(p.slice(0,4)), _pEndISO:()=>'2027-06-30', today:()=>'2027-06-15', _maintWonEntries:x=>x.amount?[x]:[], _toDate:s=>new Date(s)});
  const L=[{amount:1,serviceContact:'Ali',mtNextDue:'2027-03-01'},{amount:1,serviceContact:'Ali',mtNextDue:'2027-06-14'},{amount:1,serviceContact:'Veli',mtNextDue:'2027-03-01'},{serviceContact:'Ali',mtNextDue:'2027-03-01'}];
  assert.strictEqual(m._missedMaint(L,'Ali','2027-06'),1); assert.strictEqual(m._missedMaint(L,'Ali','2026-06'),0);
  const s=ctxOf(['_openFaultCarried'],{_periodYear:p=>Number(p.slice(0,4)), servIsOverdue:x=>x.over});
  assert.strictEqual(s._openFaultCarried({over:true},'2027-01'),true); assert.strictEqual(s._openFaultCarried({over:true,execClosedAt:'x'},'2027-01'),false); assert.strictEqual(s._openFaultCarried({over:true},'2026-01'),false);
});

await test('2027: yıl içinde kapanan projenin eksik saha raporu puanda kalır; düzeltme yılı 2027', async()=>{
  const c=ctxOf(['_sahaProjesi','projIsActive'],{_periodYear:p=>Number(p.slice(0,4))});
  const kapali={execActive:true,execClosedAt:'2027-02-01'}; assert.strictEqual(c._sahaProjesi(kapali,'2027-03'),true); assert.strictEqual(c._sahaProjesi(kapali,'2026-03'),false); assert.strictEqual(c._sahaProjesi({execActive:false},'2027-03'),false);
  assert(/_sahaProjesi\(/.test(fn('personelAutoMetric'))); assert(/const PUAN_DUZELTME_YIL = 2027;/.test(html),'2026 puanları değişmemeli');
});
await test('yönetici açılışında eski yerdeki özel alanlar bir kez taşınır; çalışan/deneme modunda taşınmaz', async()=>{
  const {M,db}=depo(); const st={currentUser:{isAdmin:false}, userPrivateReady:true, userPrivateLegacy:true, users:[J(U)]};
  const c=ctxOf(['saveUserRecord','migrateUserPrivate'],{db,state:st});
  await c.migrateUserPrivate(); assert(!M['primUser/a@t']); st.currentUser.isAdmin=true; st.sandbox=true; await c.migrateUserPrivate(); assert(!M['primUser/a@t']);
  st.sandbox=false; await c.migrateUserPrivate(); assert(M['primUser/a@t'] && !M['users/a@t'].primBaseByYear); assert.strictEqual(st.userPrivateLegacy,false);
  const k=depo(x=>x==='primUser'); const d=ctxOf(['saveUserRecord'],{db:k.db,state:{userPrivateReady:true}});
  await assert.rejects(()=>d.saveUserRecord(J(U))); assert(!k.M['users/a@t'],'özel yazılamazsa kullanıcı belgesi değişmez');
});

await test('çevrimdışı okumada özel kayıt silinmez: hata sayılır, yazma durur', async()=>{
  const d=depo(x=>x!=='users'); const off={_fsGet:()=>Promise.reject(Object.assign(new Error('offline'),{code:'unavailable'}))};
  const c=ctxOf(['mergeUserPrivate','saveUserRecord'],Object.assign({db:d.db, state:{}, auth:{currentUser:{email:'y@t'}}},off));
  await c.mergeUserPrivate([{email:'y@t',isAdmin:true}]); assert.strictEqual(c.state.userPrivateReady,'error');
  await assert.rejects(()=>c.saveUserRecord(J(U))); assert.strictEqual(Object.keys(d.M).length,0);
  assert(/_fsGet\(db\.collection\('primUser'\)/.test(fn('mergeUserPrivate')),'sunucudan okunmalı');
});
await test('prim var/yok bilgisi (tutarsız) kişiye açık kayıtta', async()=>{
  const {M,db}=depo(); const c=ctxOf(['saveUserRecord'],{db, state:{userPrivateReady:true}}); await c.saveUserRecord(J(U));
  assert.strictEqual(M['evalUser/a@t'].primVar[2027],true); assert(!JSON.stringify(M['evalUser/a@t']).includes('3000'));
  // 2 Ocak 2027: personel ekranında prim ifadesi yok (ekrana basılan metinlerde).
  assert(!/'[^'\n]*[Pp]rim[ıiİ ][^'\n]*'/.test(fn('renderPerfMe').replace(/\/\/.*$/gm,'')), 'Performansım’da prim metni');
  const k=ctxOf(['_primKutusu']); assert.strictEqual(k._primKutusu({base:0,year:2027},{primVar:{2027:true}}),true); assert.strictEqual(k._primKutusu({base:500,year:2027},{}),true);
  assert.strictEqual(k._primKutusu({base:500,year:2027},{primVar:{2027:false}}),false,'kişiye 0 tanımlı'); assert.strictEqual(k._primKutusu({base:0,year:2027},{}),false);
  const d=depo(); const w=ctxOf(['saveUserRecord'],{db:d.db,state:{userPrivateReady:true}}); await w.saveUserRecord({email:'z@t',primBaseByYear:{2027:0}}); assert.strictEqual(d.M['evalUser/z@t'].primVar[2027],false);
});
await test('yıl kopyasında özel alan üyeye açık listeye girmez', async()=>{
  const c=ctxOf(['_ycSplitUsers']); const r=c._ycSplitUsers([Object.assign({password:'x'},J(U)),{email:'b@t'}]);
  assert(!JSON.stringify(r.users).includes('3000') && !r.users[0].evalNA && !r.users[0].password); assert.strictEqual(r.userPrivate['a@t'].primBaseByYear[2027],3000); assert(!r.userPrivate['b@t']);
  assert(/_ycSplitUsers\(/.test(fn('writeYearClose')));
  const a=ctxOf(['_ycMergeUsers']); const snap=[{email:'a@t'},{email:'b@t'}], live=[{email:'a@t',evalNA:{x:1},primVar:{2027:true}},{email:'b@t'}];
  assert.strictEqual(a._ycMergeUsers(snap,{},live)[0].evalNA.x,1,'çalışan kendi N/A kaydını arşivde görür');
  assert.strictEqual(a._ycMergeUsers(snap,{userPrivate:{'a@t':{evalNA:{x:2}}}},live)[0].evalNA.x,2,'yönetici kopyadakini görür');
  assert(/_ycMergeUsers\(/.test(html.slice(html.indexOf('window._archiveLock=true'), html.indexOf('window._archiveLock=true')+2000)));
  assert(/userPrivateReady==='error'/.test(fn('yearCloseReport')),'okunamazsa yıl kapatılmaz');
  assert(/allow update: if isAdmin\(\)\s*&& request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\['users'\]\)/.test(rules));
});

// ── Servis / bakım cirosu ──
await test('ekran: kazanılmış servis ve bakım tutarı/temsilcisi yönetici dışında değişmez', async()=>{
  const c=ctxOf(['_svcIsWon','svcWonLockError','maintLockError']);
  const s={status:'Kazanıldı',amount:100,assignedTo:'Ali',wonAt:'2027-01-01'};
  assert(c.svcWonLockError(s,Object.assign({},s,{amount:200}),false)); assert(c.svcWonLockError(s,Object.assign({},s,{assignedTo:'V'}),false)); assert(c.svcWonLockError(s,Object.assign({},s,{status:'Gönderildi'}),false));
  assert.strictEqual(c.svcWonLockError(s,Object.assign({},s,{notes:'n',amount:'100'}),false),''); assert.strictEqual(c.svcWonLockError(s,{},true),'');
  const m={amount:100,assignedTo:'Ali',mtTerms:[]};
  const k=ctxOf(['_svcIsWon','svcKeepWon','maintKeep']); assert.strictEqual(k.svcKeepWon({status:'Onaylandı',amount:'100',assignedTo:'Ali'},{amount:100,assignedTo:'Ali'},false).amount,'100','tür korunur'); assert.strictEqual(k.svcKeepWon({status:'Onaylandı',amount:''},{amount:5},false).amount,5,'boş doldurulur'); assert.strictEqual(k.maintKeep({amount:'9',mtTerms:[]},{amount:9,mtTerms:[]},false).amount,'9');
  assert.strictEqual(c.maintLockError({amount:0,assignedTo:''},{amount:5,assignedTo:'V'},false),'','boş alan doldurulur');
  assert(c.maintLockError(m,{amount:200,assignedTo:'Ali',mtTerms:[]},false)); assert(c.maintLockError(m,{amount:100,assignedTo:'V',mtTerms:[]},false));
  assert.strictEqual(c.maintLockError(m,{amount:200,assignedTo:'Ali',mtTerms:[{amount:100}]},false),'','yeni dönem serbest');
  assert(/svcWonLockError\(/.test(fn('saveServ')),'servis formu'); assert(/maintLockError\(/.test(fn('saveMaint')),'bakım formu');
});

// ── Kurallar ──
const D=x=>{ const o=Object.assign({},x); Object.defineProperty(o,'get',{value:(k,d)=>(k in o?o[k]:d)}); return o; };
const liste=a=>{ const r=a.slice(); r.hasAll=b=>b.every(x=>r.some(y=>JSON.stringify(x)===JSON.stringify(y))); r.size=()=>r.length; return r; };
const kati=t=>t.replace(/\/\/[^\n]*/g,'').replace(/get\(\/databases\/\$\(database\)\/documents\/opportunities\/\$\(y\.oppId\)\)/g,'opp(y.oppId)')
  .replace(/(\w)\.get\('status', ''\) in \[([^\]]*)\]/g,"[$2].includes($1.get('status', ''))").replace(/([=!])=(?!=)/g,'$1==');
const blok=ad=>{ const i=rules.indexOf('    function '+ad+'('); assert(i>=0,'kural yok: '+ad); return rules.slice(i, rules.indexOf('\n    }\n',i)+7); };
const kural=(adlar,ctx)=>{ const R=Object.assign({request:{resource:{}},resource:{},float:v=>{ if(v===''||v==null) throw new Error('float hatası'); return Number(v); }},ctx||{}); vm.createContext(R); vm.runInContext(adlar.map(a=>kati(blok(a))).join('\n'),R);
  return (o,ch)=>{ R.resource.data=D(o); R.request.resource.data=D(Object.assign({},o,ch)); return R[adlar[adlar.length-1]](); }; };
await test('kural: kazanılmış servis kilitli', async()=>{
  const g=kural(['svcWonLock']); const s={status:'Kazanıldı',amount:100,assignedTo:'Ali',wonAt:'w',fiscalYear:2026};
  for(const n of [{amount:2},{assignedTo:'V'},{status:'Gönderildi'},{wonAt:'z'},{fiscalYear:2027}]) assert.strictEqual(g(s,n),false,JSON.stringify(n));
  assert.strictEqual(g(s,{status:'Onaylandı',notes:'x'}),true); assert.strictEqual(g({status:'Gönderildi',amount:1},{amount:5}),true); assert.strictEqual(g({status:'Onaylandı',amount:0},{amount:5}),true);
  assert(/match \/services\/\{id\}[\s\S]{0,300}svcWonLock\(\)/.test(rules));
});
await test('kural: bakım tutarı/temsilcisi/yılı ve geçmiş dönemler korunur; yeni dönem yalnız yenilemeden', async()=>{
  const g=kural(['maintNewTerm','maintRenewalOk','maintLock'],{opp:id=>({data:{stage:id==='w'?'KAZANILDI':'TEKLİF',value:500}})});
  const m={amount:100,assignedTo:'Ali',mtTerms:liste([{amount:50}]),mtTermYear:2026};
  assert.strictEqual(g(Object.assign({},m,{assignedTo:null}),{assignedTo:'V'}),true,'boş temsilci doldurulur');
  for(const n of [{amount:2},{assignedTo:'V'},{mtTermYear:2027},{mtTerms:liste([{amount:999}])},{mtTerms:liste([])},{mtTerms:liste([{amount:50},{amount:100}])}]) assert.strictEqual(g(m,n),false,JSON.stringify(n));
  assert.strictEqual(g(m,{notes:'x'}),true);
  assert.strictEqual(g(m,{mtRenewal:{oppId:'w',amount:400,assignedTo:'Ali'}}),true,'kazanım akışı');
  assert.strictEqual(g(m,{mtRenewal:{oppId:'w',amount:900,assignedTo:'Ali'}}),false,'fazla tutar'); assert.strictEqual(g(m,{mtRenewal:{oppId:'x',amount:10,assignedTo:'Ali'}}),false,'kazanılmamış');
  const p=Object.assign({},m,{mtRenewal:{oppId:'w',amount:400,assignedTo:'Veli',year:2027,wonAt:'2027-02-01'}});
  const T={amount:100,assignedTo:'Ali',year:2026}, yeni={amount:400,assignedTo:'Veli',mtTermYear:2027,mtTermDate:'2027-02-01',mtRenewal:null,mtTerms:liste([{amount:50},T])};
  assert.strictEqual(g(p,yeni),true,'yenileme');
  for(const bos of ['',null]) assert.strictEqual(g(Object.assign({},p,{amount:bos}),Object.assign({},yeni,{mtTerms:liste([{amount:50},Object.assign({},T,{amount:0})])})),true,'boş tutarlı sözleşme yenilenir');
  assert.strictEqual(g(p,Object.assign({},yeni,{mtTerms:liste([{amount:50},Object.assign({},T,{assignedTo:'Veli'})])})),false,'dondurulan dönemin temsilcisi');
  assert.strictEqual(g(p,Object.assign({},yeni,{mtTermYear:2030})),false,'yıl'); assert.strictEqual(g(Object.assign({},p,{amount:'100'}),yeni),true,'metin tutar');
  assert.strictEqual(g(p,{amount:999,mtRenewal:null,mtTerms:liste([{amount:50},{amount:100}])}),false); assert.strictEqual(g(p,{mtRenewal:null}),false,'yenilemeyi silme');
  const s=kural(['maintNoRevenue']); assert.strictEqual(s({amount:5},{}),false); assert.strictEqual(s({amount:0,mtTerms:liste([])},{}),true);
  assert(/match \/maintenances\/\{id\}[\s\S]{0,400}maintLock\(\)[\s\S]{0,200}maintNoRevenue\(\)/.test(rules));
});
await test('kural: kazanılmış fırsatta kazanan teklif değiştirilemez (silinmişse yenisi bağlanır)', async()=>{
  const g=kural(['oppWonLock']); const o={stage:'KAZANILDI',quotationId:'q1'};
  assert.strictEqual(g(o,{quotationId:'q2'}),false); assert.strictEqual(g(Object.assign({},o,{quotationDeleted:true}),{quotationId:'q2'}),true);
  assert(/quotationId/.test(fn('oppKeepWonFields')));
});
await test('kural: otomatik görev devretmeden performans dışı yapılamaz', async()=>{
  const i=rules.indexOf('    function taskParty('), j=rules.indexOf('    match /tasks/{id}');
  const R={}; vm.createContext(R); vm.runInContext(`var __me='Ali',request={resource:{}},resource={}; function myName(){return __me;} function isAdmin(){return false;}
${kati(rules.slice(i,j))}
function g(o,n){ resource.data=o; request.resource.data=n; return taskApproveOk(); }`,R);
  const o={autoGenerated:true,assignedTo:'Ali',assignedBy:'sistem',status:'devam',dueDate:'d'}; const g=ch=>R.g(D(o),D(Object.assign({},o,ch)));
  assert.strictEqual(g({perfDisi:true}),false); assert.strictEqual(g({talep:true,perfDisi:true}),false);
  assert.strictEqual(g({status:'tamamlandi',dueDate:'e'}),true,'senkron'); assert.strictEqual(g({assignedTo:'V',talep:true,perfDisi:true}),true,'devir');
});
await test('kural: gizli belgeler', async()=>{
  assert(/match \/primUser\/\{email\}\s*\{\s*allow read, write: if isAdmin\(\);/.test(rules));
  assert(/match \/evalUser\/\{email\}\s*\{\s*allow read: if isAdmin\(\) \|\| \(isMember\(\) && request\.auth\.token\.email == email\);\s*allow write: if isAdmin\(\);/.test(rules));
});
const yukle=()=>{ const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
  const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
  class FD extends Date{ constructor(...a){ if(a.length) super(...a); else super('2027-06-15T12:00:00'); } static now(){ return new Date('2027-06-15T12:00:00').getTime(); } }
  const c={Date:FD,console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},location:{search:'',hash:'',href:'',hostname:''},firebase:el(),Image:el(),fetch:()=>Promise.resolve(el()),URLSearchParams,URL,history:el(),alert(){},matchMedia:()=>({matches:false,addEventListener(){}}),emailjs:el(),addEventListener(){},Notification:el(),Audio:el()};
  vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;',c); c.window={}; return c; };
await test('gerçek ölçümle 2027: yapılmayan bakım, geçen yılın arızası, kendi devri dakikliğe yazılır', async()=>{
  const c=yukle(); const S=c.__S; const m=(id,o)=>Object.assign({id,serviceContact:'Ali',amount:1,fiscalYear:2027,mtHistory:[]},o);
  S.maintenances=[m('1',{mtHistory:[{by:'Ali',completedOn:'2027-02-01',dueAt:'2027-02-01'}]}), m('2',{mtNextDue:'2027-03-01'})];
  assert.strictEqual(c.personelAutoMetric('periyodik_bakim','Ali','2027-06','teknik'),0.5,'bakim');
  S.maintenances=[m('2',{mtNextDue:'2027-03-01'})]; assert.strictEqual(c.personelAutoMetric('periyodik_bakim','Ali','2027-06','teknik'),0);
  S.services=[{id:'s',serviceContact:'Ali',execActive:true,execStartedAt:'2026-11-01',execTargetDate:'2026-11-05',createdAt:'2026-11-01'}];
  assert.strictEqual(c.personelAutoMetric('acik_servis','Ali','2027-06','teknik'),0);
  S.tasks=[{id:'a',title:'x',assignedTo:'Ali',status:'onaylandi',dueDate:'2027-02-01',completedAt:'2027-02-01',fiscalYear:2027},
    {id:'b',title:'y',assignedTo:'Veli',status:'yapilacak',talep:true,perfDisi:true,dueDate:'2027-02-01',fiscalYear:2027,assignmentHistory:[{from:'Ali',to:'Veli',by:'Ali',at:'2027-03-01',overdue:true,dueYear:2027}]}];
  assert.strictEqual(c.personelTaskPunctual('Ali','2027-06',true),0.5,'punct'); assert.strictEqual(c._pTaskOnTimeBy('Ali','2027-06',()=>true),0.5,'tip');
  assert.strictEqual(c.personelTaskStats('Ali','2027-06',true).ratio,0.5,'stats'); assert.strictEqual(c.personelTaskDogruluk('Ali','2027-06'),null,'doğruluğa yazılmaz');
});
console.log(fail?'❌ '+fail+' test düştü':'✅ açık madde testleri geçti'); process.exit(fail?1:0);
})();
